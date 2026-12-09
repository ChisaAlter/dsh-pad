/**
 * The per-panel model picker's Host side: project the live LLM registry into a
 * small catalog, and check a chosen provider/model before it is stored.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { PanelModelCatalog, PanelModelProvider, PanelModelSelection } from '../shared/types.ts'

interface LlmService {
  listProviders(): readonly { readonly id: string, readonly name: string }[]
  listModels(provider: string): Promise<readonly { readonly id: string, readonly name: string, readonly description?: string }[]>
  resolveModelInfo(provider: string, model: string): Promise<{
    readonly reasoning?: {
      readonly efforts: readonly { readonly id: string, readonly name: string }[]
      readonly defaultEffort?: string
    }
  }>
}

interface DefaultModelService {
  currentSelection(): { readonly provider: string, readonly model: string, readonly reasoningEffort?: string } | undefined
}

function llmOf(ctx: Context): LlmService | undefined {
  return ctx.get('llm') as LlmService | undefined
}

function defaultOf(ctx: Context): PanelModelSelection | null {
  const selection = (ctx.get('agentDefaultModel') as DefaultModelService | undefined)?.currentSelection()
  if (selection === undefined) return null
  return {
    provider: selection.provider,
    model: selection.model,
    ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort }),
  }
}

const CATALOG_TTL_MS = 30_000
const MODEL_INFO_CONCURRENCY = 8

interface CatalogCacheEntry {
  readonly llm: LlmService
  providers?: readonly PanelModelProvider[]
  expiresAt: number
  inFlight?: Promise<readonly PanelModelProvider[]>
}

const catalogCache = new WeakMap<Context, CatalogCacheEntry>()

function createLimiter(limit: number): <T>(fn: () => Promise<T>) => Promise<T> {
  let active = 0
  const queue: (() => void)[] = []
  let head = 0
  const next = (): void => {
    if (active >= limit || head >= queue.length) return
    const run = queue[head]
    head += 1
    if (head === queue.length) {
      queue.length = 0
      head = 0
    }
    if (run === undefined) return
    active += 1
    run()
  }
  return <T>(fn: () => Promise<T>): Promise<T> => new Promise<T>((resolve, reject) => {
    queue.push(() => {
      let promise: Promise<T>
      try {
        promise = fn()
      } catch (error) {
        active -= 1
        next()
        reject(error)
        return
      }
      promise.then(
        value => {
          active -= 1
          next()
          resolve(value)
        },
        error => {
          active -= 1
          next()
          reject(error)
        },
      )
    })
    next()
  })
}

async function loadProviders(llm: LlmService): Promise<readonly PanelModelProvider[]> {
  const limit = createLimiter(MODEL_INFO_CONCURRENCY)
  const providers = await Promise.all(llm.listProviders().map(async (provider): Promise<PanelModelProvider | undefined> => {
    try {
      const models = await llm.listModels(provider.id)
      const options = await Promise.all(models.map(async model => {
        let reasoning: { readonly efforts: readonly { readonly id: string, readonly name: string }[], readonly defaultEffort?: string } | undefined
        try {
          reasoning = (await limit(() => llm.resolveModelInfo(provider.id, model.id))).reasoning
        } catch {
          // Reasoning metadata is optional; the model itself is still selectable.
        }
        return {
          id: model.id,
          name: model.name,
          ...(model.description === undefined ? {} : { description: model.description }),
          ...(reasoning === undefined || reasoning.efforts.length === 0
            ? {}
            : {
                reasoningEfforts: reasoning.efforts.map(effort => ({ id: effort.id, name: effort.name })),
                ...(reasoning.defaultEffort === undefined ? {} : { defaultReasoningEffort: reasoning.defaultEffort }),
              }),
        }
      }))
      return options.length === 0 ? undefined : { id: provider.id, name: provider.name, models: options }
    } catch {
      return undefined
    }
  }))
  return providers.filter((provider): provider is PanelModelProvider => provider !== undefined)
}

/**
 * Build the model picker catalog from the running LLM registry.
 * @param ctx - Host context.
 * @returns the deployment default plus non-empty provider groups.
 */
export async function modelCatalog(ctx: Context): Promise<PanelModelCatalog> {
  const fallback = defaultOf(ctx)
  const llm = llmOf(ctx)
  if (llm === undefined) {
    catalogCache.delete(ctx)
    return { default: fallback, providers: [] }
  }
  const existing = catalogCache.get(ctx)
  if (existing !== undefined && existing.llm === llm) {
    if (existing.providers !== undefined && Date.now() < existing.expiresAt) {
      return { default: fallback, providers: existing.providers }
    }
    if (existing.inFlight !== undefined) {
      const providers = await existing.inFlight
      return { default: fallback, providers }
    }
  }
  const entry: CatalogCacheEntry = { llm, expiresAt: 0 }
  catalogCache.set(ctx, entry)
  const load = loadProviders(llm)
  entry.inFlight = load
  try {
    const providers = await load
    if (catalogCache.get(ctx) === entry) {
      entry.providers = providers
      entry.expiresAt = Date.now() + CATALOG_TTL_MS
    }
    return { default: fallback, providers }
  } finally {
    if (entry.inFlight === load) {
      entry.inFlight = undefined
    }
  }
}

/**
 * Fail with a model list when a panel's explicit refresh model is not routable.
 * @param ctx - Host context.
 * @param selection - the chosen provider/model.
 */
export async function assertModel(ctx: Context, selection: PanelModelSelection): Promise<void> {
  const llm = llmOf(ctx)
  if (llm === undefined) throw new Error('这个 dsh 组合没有 llm 服务，不能指定面板模型')
  const providers = llm.listProviders()
  if (!providers.some(provider => provider.id === selection.provider)) {
    throw new Error(`没有 provider「${selection.provider}」。可用：${providers.map(provider => provider.id).join(', ') || '无'}`)
  }
  let models: readonly { readonly id: string }[]
  try {
    models = await llm.listModels(selection.provider)
  } catch (error) {
    throw new Error(`读取 provider「${selection.provider}」的模型失败：${error instanceof Error ? error.message : String(error)}`)
  }
  if (!models.some(model => model.id === selection.model)) {
    throw new Error(`provider「${selection.provider}」下没有模型「${selection.model}」。可用：${models.map(model => model.id).join(', ') || '无'}`)
  }
  if (selection.reasoningEffort !== undefined) {
    let reasoning: { readonly efforts: readonly { readonly id: string }[] } | undefined
    try {
      reasoning = (await llm.resolveModelInfo(selection.provider, selection.model)).reasoning
    } catch (error) {
      throw new Error(`读取模型「${selection.model}」的推理强度失败：${error instanceof Error ? error.message : String(error)}`)
    }
    const efforts = reasoning?.efforts ?? []
    if (!efforts.some(effort => effort.id === selection.reasoningEffort)) {
      throw new Error(`模型「${selection.model}」不支持推理强度「${selection.reasoningEffort}」。可用：${efforts.map(effort => effort.id).join(', ') || '无'}`)
    }
  }
}
