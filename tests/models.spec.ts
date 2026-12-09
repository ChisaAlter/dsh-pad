import { describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DataHub } from '../src/host/hub.ts'
import { assertModel, modelCatalog } from '../src/host/models.ts'
import { registerRoutes } from '../src/host/routes.ts'
import { PanelStore } from '../src/host/store.ts'

const llm = {
  listProviders: () => [{ id: 'magpie', name: 'Magpie' }, { id: 'broken', name: 'Broken' }],
  listModels: async (provider: string) => {
    if (provider === 'broken') throw new Error('offline')
    return [
      { id: 'codex/gpt-6.1-sol', name: 'GPT-6.1 Sol', description: 'Strong' },
      { id: 'deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash' },
    ]
  },
  resolveModelInfo: async () => ({
    reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'max', name: 'Max' }], defaultEffort: 'max' as const },
  }),
  stream: async function* () {
    yield { type: 'text-delta', text: 'hello ' }
    yield { type: 'text-delta', text: 'panel' }
    yield { type: 'finish', reason: { kind: 'stop' } }
  },
}

const ctx = {
  get: (name: string) => {
    if (name === 'llm') return llm
    if (name === 'agentDefaultModel') {
      return { currentSelection: () => ({ provider: 'magpie', model: 'deepseek-v4.1-flash-1017', reasoningEffort: 'max' }) }
    }
    return undefined
  },
} as unknown as Context

describe('per-panel model catalog', () => {
  it('projects providers, models and the deployment default', async () => {
    const catalog = await modelCatalog(ctx)
    expect(catalog.default).toEqual({ provider: 'magpie', model: 'deepseek-v4.1-flash-1017', reasoningEffort: 'max' })
    expect(catalog.providers.map(provider => provider.id)).toEqual(['magpie'])
    expect(catalog.providers[0]?.models[0]).toMatchObject({
      id: 'codex/gpt-6.1-sol',
      name: 'GPT-6.1 Sol',
      defaultReasoningEffort: 'max',
    })
  })

  it('accepts a routable model and rejects unknown routes', async () => {
    await expect(assertModel(ctx, { provider: 'magpie', model: 'deepseek-v4.1-flash-1017' })).resolves.toBeUndefined()
    await expect(assertModel(ctx, { provider: 'magpie', model: 'nope' })).rejects.toThrow(/没有模型/)
    await expect(assertModel(ctx, { provider: 'nope', model: 'x' })).rejects.toThrow(/没有 provider/)
    await expect(assertModel(ctx, { provider: 'magpie', model: 'deepseek-v4.1-flash-1017', reasoningEffort: 'nope' }))
      .rejects.toThrow(/不支持推理强度/)
  })

  it('serves the catalog on the models route', async () => {
    const routes = new Map<string, (request: Request) => Promise<Response>>()
    const routeCtx = {
      effect: (fn: () => unknown) => fn(),
      get: ctx.get,
      connection: {
        fetch: {
          register: (entry: { path: string, fetch: (request: Request) => Promise<Response> }) => {
            routes.set(entry.path, entry.fetch)
            return () => {}
          },
        },
      },
    } as unknown as Context
    const store = new PanelStore(join(await mkdtemp(join(tmpdir(), 'dsh-pad-routes-')), 'panels.json'))
    const hub = new DataHub(store, async () => undefined, () => {})
    registerRoutes({ ctx: routeCtx, store, hub, refresher: undefined })
    const handler = routes.get('/api/dsh-pad.models')
    expect(handler).toBeDefined()
    const response = await handler!(new Request('http://local/api/dsh-pad.models'))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ providers: [{ id: 'magpie' }] })
  })

  it('runs one panel prompt over the run route', async () => {
    const routes = new Map<string, (request: Request) => Promise<Response>>()
    const routeCtx = {
      effect: (fn: () => unknown) => fn(),
      get: ctx.get,
      connection: {
        fetch: {
          register: (entry: { path: string, fetch: (request: Request) => Promise<Response> }) => {
            routes.set(entry.path, entry.fetch)
            return () => {}
          },
        },
      },
    } as unknown as Context
    const store = new PanelStore(join(await mkdtemp(join(tmpdir(), 'dsh-pad-run-')), 'panels.json'))
    const panel = await store.create({ title: 'T', html: '', css: '', script: '', height: 'auto', sources: [] })
    const hub = new DataHub(store, async () => undefined, () => {})
    registerRoutes({ ctx: routeCtx, store, hub, refresher: undefined })
    const response = await routes.get('/api/dsh-pad.run')!(new Request('http://local/api/dsh-pad.run', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ panelId: panel.id, prompt: 'hi' }),
    }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, text: 'hello panel' })
  })

  it('bounds concurrent resolveModelInfo calls and preserves provider/model order', async () => {
    let active = 0
    let peak = 0
    const providerList = [
      { id: 'p1', name: 'Provider 1' },
      { id: 'p2', name: 'Provider 2' },
      { id: 'p3', name: 'Provider 3' },
    ]
    const boundedLlm = {
      listProviders: () => providerList,
      listModels: async (provider: string) =>
        Array.from({ length: 10 }, (_, index) => ({
          id: `${provider}/m-${index}`,
          name: `Model ${index}`,
        })),
      resolveModelInfo: async (_provider: string, model: string) => {
        active += 1
        peak = Math.max(peak, active)
        await new Promise(resolve => setTimeout(resolve, 2))
        active -= 1
        return {
          reasoning: { efforts: [{ id: 'high', name: 'High' }], defaultEffort: 'high' },
          model,
        }
      },
    }
    const testCtx = {
      get: (name: string) => (name === 'llm' ? boundedLlm : undefined),
    } as unknown as Context

    const catalog = await modelCatalog(testCtx)
    expect(peak).toBeLessThanOrEqual(8)
    expect(peak).toBe(8)
    expect(catalog.providers.map(provider => provider.id)).toEqual(['p1', 'p2', 'p3'])
    for (const provider of catalog.providers) {
      expect(provider.models.map(model => model.id)).toEqual(
        Array.from({ length: 10 }, (_, index) => `${provider.id}/m-${index}`),
      )
    }
  })

  it('caches providers per context with a 30s TTL and refreshes after expiry', async () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
      let listProvidersCalls = 0
      let listModelsCalls = 0
      let resolveCalls = 0
      const timedLlm = {
        listProviders: () => {
          listProvidersCalls += 1
          return [{ id: 'alpha', name: 'Alpha' }]
        },
        listModels: async () => {
          listModelsCalls += 1
          return [{ id: 'a-1', name: 'A1' }]
        },
        resolveModelInfo: async () => {
          resolveCalls += 1
          return {}
        },
      }
      const testCtx = {
        get: (name: string) => (name === 'llm' ? timedLlm : undefined),
      } as unknown as Context

      await modelCatalog(testCtx)
      expect([listProvidersCalls, listModelsCalls, resolveCalls]).toEqual([1, 1, 1])

      vi.advanceTimersByTime(29_999)
      await modelCatalog(testCtx)
      expect([listProvidersCalls, listModelsCalls, resolveCalls]).toEqual([1, 1, 1])

      vi.advanceTimersByTime(1)
      await modelCatalog(testCtx)
      expect([listProvidersCalls, listModelsCalls, resolveCalls]).toEqual([2, 2, 2])
    } finally {
      vi.useRealTimers()
    }
  })

  it('computes default fresh on every call even on a cache hit', async () => {
    let listModelsCalls = 0
    let currentDefault = { provider: 'magpie', model: 'm-1', reasoningEffort: 'low' }
    const freshDefaultLlm = {
      listProviders: () => [{ id: 'magpie', name: 'Magpie' }],
      listModels: async () => {
        listModelsCalls += 1
        return [{ id: 'm-1', name: 'M1' }, { id: 'm-2', name: 'M2' }]
      },
      resolveModelInfo: async () => ({}),
    }
    const testCtx = {
      get: (name: string) => {
        if (name === 'llm') return freshDefaultLlm
        if (name === 'agentDefaultModel') return { currentSelection: () => currentDefault }
        return undefined
      },
    } as unknown as Context

    const first = await modelCatalog(testCtx)
    expect(first.default).toEqual({ provider: 'magpie', model: 'm-1', reasoningEffort: 'low' })
    expect(listModelsCalls).toBe(1)

    currentDefault = { provider: 'magpie', model: 'm-2', reasoningEffort: 'max' }
    const second = await modelCatalog(testCtx)
    expect(second.default).toEqual({ provider: 'magpie', model: 'm-2', reasoningEffort: 'max' })
    expect(listModelsCalls).toBe(1)
  })

  it('coalesces overlapping in-flight catalog loads on the same context', async () => {
    let listModelsCalls = 0
    let resolveGate!: () => void
    const gate = new Promise<void>(resolve => {
      resolveGate = resolve
    })
    const slowLlm = {
      listProviders: () => [{ id: 'magpie', name: 'Magpie' }],
      listModels: async () => {
        listModelsCalls += 1
        await gate
        return [{ id: 'm-1', name: 'M1' }]
      },
      resolveModelInfo: async () => ({}),
    }
    const testCtx = {
      get: (name: string) => (name === 'llm' ? slowLlm : undefined),
    } as unknown as Context

    const first = modelCatalog(testCtx)
    const second = modelCatalog(testCtx)
    const third = modelCatalog(testCtx)
    resolveGate()

    const results = await Promise.all([first, second, third])
    expect(listModelsCalls).toBe(1)
    expect(results.map(result => result.providers)).toEqual([
      [{ id: 'magpie', name: 'Magpie', models: [{ id: 'm-1', name: 'M1' }] }],
      [{ id: 'magpie', name: 'Magpie', models: [{ id: 'm-1', name: 'M1' }] }],
      [{ id: 'magpie', name: 'Magpie', models: [{ id: 'm-1', name: 'M1' }] }],
    ])
  })

  it('isolates cache entries across distinct contexts and invalidates when llm swaps or disappears', async () => {
    let llm1Calls = 0
    let llm2Calls = 0
    const llm1 = {
      listProviders: () => [{ id: 'p1', name: 'P1' }],
      listModels: async () => {
        llm1Calls += 1
        return [{ id: 'm1', name: 'M1' }]
      },
      resolveModelInfo: async () => ({}),
    }
    const llm2 = {
      listProviders: () => [{ id: 'p2', name: 'P2' }],
      listModels: async () => {
        llm2Calls += 1
        return [{ id: 'm2', name: 'M2' }]
      },
      resolveModelInfo: async () => ({}),
    }

    let activeLlm: typeof llm1 | typeof llm2 | undefined = llm1
    const ctxA = {
      get: (name: string) => (name === 'llm' ? activeLlm : undefined),
    } as unknown as Context
    const ctxB = {
      get: (name: string) => (name === 'llm' ? llm1 : undefined),
    } as unknown as Context

    const catalogA = await modelCatalog(ctxA)
    const catalogB = await modelCatalog(ctxB)
    expect(catalogA.providers.map(provider => provider.id)).toEqual(['p1'])
    expect(catalogB.providers.map(provider => provider.id)).toEqual(['p1'])
    expect(llm1Calls).toBe(2)

    activeLlm = llm2
    const swapped = await modelCatalog(ctxA)
    expect(swapped.providers.map(provider => provider.id)).toEqual(['p2'])
    expect(llm2Calls).toBe(1)

    activeLlm = undefined
    const missing = await modelCatalog(ctxA)
    expect(missing).toEqual({ default: null, providers: [] })

    activeLlm = llm2
    const reloaded = await modelCatalog(ctxA)
    expect(reloaded.providers.map(provider => provider.id)).toEqual(['p2'])
    expect(llm2Calls).toBe(2)
  })

  it('tolerates resolveModelInfo failures and retries after a rejected listProviders call', async () => {
    let shouldFailProviders = true
    const flakyLlm = {
      listProviders: () => {
        if (shouldFailProviders) throw new Error('registry offline')
        return [{ id: 'magpie', name: 'Magpie' }, { id: 'empty', name: 'Empty' }]
      },
      listModels: async (provider: string) => {
        if (provider === 'empty') return []
        return [{ id: 'm-ok', name: 'OK' }, { id: 'm-no-reasoning', name: 'No Reasoning' }]
      },
      resolveModelInfo: async (_provider: string, model: string) => {
        if (model === 'm-no-reasoning') throw new Error('metadata unavailable')
        return { reasoning: { efforts: [{ id: 'high', name: 'High' }], defaultEffort: 'high' } }
      },
    }
    const testCtx = {
      get: (name: string) => (name === 'llm' ? flakyLlm : undefined),
    } as unknown as Context

    await expect(modelCatalog(testCtx)).rejects.toThrow('registry offline')

    shouldFailProviders = false
    const catalog = await modelCatalog(testCtx)
    expect(catalog.providers).toEqual([{
      id: 'magpie',
      name: 'Magpie',
      models: [
        {
          id: 'm-ok',
          name: 'OK',
          reasoningEfforts: [{ id: 'high', name: 'High' }],
          defaultReasoningEffort: 'high',
        },
        {
          id: 'm-no-reasoning',
          name: 'No Reasoning',
        },
      ],
    }])
  })

  it('caps peak concurrency at 8 and cuts 3x5x40 RPC count from 615 to 205', async () => {
    let activeResolve = 0
    let peakResolve = 0
    let asyncRpcCalls = 0
    const providers = Array.from({ length: 5 }, (_, index) => ({
      id: `provider-${index}`,
      name: `Provider ${index}`,
    }))
    const benchLlm = {
      listProviders: () => providers,
      listModels: async (provider: string) => {
        asyncRpcCalls += 1
        return Array.from({ length: 40 }, (_, index) => ({
          id: `${provider}/model-${index}`,
          name: `Model ${index}`,
        }))
      },
      resolveModelInfo: async () => {
        asyncRpcCalls += 1
        activeResolve += 1
        peakResolve = Math.max(peakResolve, activeResolve)
        await new Promise(resolve => setImmediate(resolve))
        activeResolve -= 1
        return {
          reasoning: { efforts: [{ id: 'medium', name: 'Medium' }], defaultEffort: 'medium' },
        }
      },
    }
    const benchCtx = {
      get: (name: string) => (name === 'llm' ? benchLlm : undefined),
    } as unknown as Context

    for (let request = 0; request < 3; request += 1) {
      const catalog = await modelCatalog(benchCtx)
      expect(catalog.providers).toHaveLength(5)
      expect(catalog.providers.every(provider => provider.models.length === 40)).toBe(true)
    }
    expect(peakResolve).toBeLessThanOrEqual(8)
    expect(asyncRpcCalls).toBe(205)
  })
})
