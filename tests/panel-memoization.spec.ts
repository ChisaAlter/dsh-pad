import { setMaxListeners } from 'node:events'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { PadClient } from '../src/client/pad-client.ts'
import type { PanelView, StreamEvent } from '../src/shared/types.ts'

// Deterministic offline React reconciler implementing real React.memo shallow
// prop bailout, per-instance hook state, class components, and render counting.
const FRAGMENT = Symbol('Fragment')
const MEMO = Symbol('react.memo')

type VNode = { type: unknown, props: Record<string, any>, key?: unknown }
type MemoType = { $$typeof: typeof MEMO, type: (props: any) => any, compare: ((prev: any, next: any) => boolean) | null }
type Effect = { deps: unknown[] | undefined, cleanup?: () => void }

function isMemoType(type: unknown): type is MemoType {
  return typeof type === 'object' && type !== null && (type as any).$$typeof === MEMO
}

function shallowEqual(a: Record<string, any>, b: Record<string, any>): boolean {
  if (Object.is(a, b)) return true
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !Object.is(a[key], b[key])) return false
  }
  return true
}

const depsEqual = (a?: unknown[], b?: unknown[]) =>
  a !== undefined && b !== undefined && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))

const createVNode = (type: unknown, props: any, key?: unknown): VNode => ({
  type,
  props: props ?? {},
  key: key ?? props?.key,
})

interface Fiber {
  type: unknown
  key: unknown
  props: Record<string, any>
  values: any[]
  setters: any[]
  effects: (Effect | undefined)[]
  pending: Map<number, { callback: () => (() => void) | void, deps?: unknown[] }>
  nextHook: number
  instance?: any
  children: Fiber[]
  tree?: any
}

class Reconciler {
  rootFiber: Fiber | null = null
  dirty = false
  activeFiber: Fiber | null = null
  readonly renders = new Map<string, number>()
  readonly panelRenders = new Map<string, Map<string, number>>()
  private readonly pendingFibers = new Set<Fiber>()

  readonly react = {
    Fragment: FRAGMENT,
    Component: class Component {
      props: any
      state: any = {}
      constructor(props: any) { this.props = props }
      setState(update: any) {
        this.state = { ...this.state, ...(typeof update === 'function' ? update(this.state) : update) }
      }
    },
    memo: <T extends (props: any) => any>(type: T, compare?: (prev: any, next: any) => boolean): MemoType => ({
      $$typeof: MEMO,
      type,
      compare: compare ?? null,
    }),
    useState: (initial: any) => {
      const fiber = this.activeFiber!
      const index = fiber.nextHook++
      if (!(index in fiber.values)) {
        fiber.values[index] = typeof initial === 'function' ? initial() : initial
      }
      const setter = fiber.setters[index] ?? (fiber.setters[index] = (value: any) => {
        const next = typeof value === 'function' ? value(fiber.values[index]) : value
        if (!Object.is(next, fiber.values[index])) {
          fiber.values[index] = next
          this.dirty = true
        }
      })
      return [fiber.values[index], setter]
    },
    useRef: (initial: any) => {
      const fiber = this.activeFiber!
      const index = fiber.nextHook++
      return fiber.values[index] ?? (fiber.values[index] = { current: initial })
    },
    useMemo: (callback: () => unknown, deps?: unknown[]) => {
      const fiber = this.activeFiber!
      const index = fiber.nextHook++
      const prev = fiber.values[index]
      if (prev === undefined || !depsEqual(prev.deps, deps)) {
        fiber.values[index] = { deps, value: callback() }
      }
      return fiber.values[index].value
    },
    useCallback: <T>(callback: T, deps?: unknown[]): T => {
      return this.react.useMemo(() => callback, deps) as T
    },
    useEffect: (callback: () => (() => void) | void, deps?: unknown[]) => {
      const fiber = this.activeFiber!
      const index = fiber.nextHook++
      const prev = fiber.effects[index]
      if (prev === undefined || !depsEqual(prev.deps, deps)) {
        fiber.pending.set(index, { callback, deps })
        this.pendingFibers.add(fiber)
      }
    },
    useLayoutEffect: (callback: () => (() => void) | void, deps?: unknown[]) => {
      this.react.useEffect(callback, deps)
    },
    useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
  }

  resetCounts(): void {
    this.renders.clear()
    this.panelRenders.clear()
  }

  countOf(componentName: string): number {
    return this.renders.get(componentName) ?? 0
  }

  panelCountsOf(componentName: string): Record<string, number> {
    const map = this.panelRenders.get(componentName)
    return map === undefined ? {} : Object.fromEntries(map.entries())
  }

  private recordRender(rawName: string, props: Record<string, any>): void {
    const name = rawName.replace(/\d+$/, '')
    if (!name) return
    this.renders.set(name, (this.renders.get(name) ?? 0) + 1)
    const panelId = props?.view?.id
    if (typeof panelId === 'string') {
      let byPanel = this.panelRenders.get(name)
      if (byPanel === undefined) {
        byPanel = new Map()
        this.panelRenders.set(name, byPanel)
      }
      byPanel.set(panelId, (byPanel.get(panelId) ?? 0) + 1)
    }
  }

  render(element: VNode): void {
    for (let attempt = 0; attempt < 16; attempt++) {
      this.dirty = false
      this.rootFiber = this.reconcileNode(this.rootFiber, element)
      this.flushEffects()
      if (!this.dirty) return
    }
    throw new Error('Reconciler did not settle')
  }

  unmount(): void {
    if (this.rootFiber !== null) {
      this.unmountFiber(this.rootFiber)
      this.rootFiber = null
    }
  }

  private flushEffects(): void {
    const fibers = Array.from(this.pendingFibers)
    this.pendingFibers.clear()
    for (const fiber of fibers) {
      for (const [index, effect] of fiber.pending) {
        fiber.effects[index]?.cleanup?.()
        fiber.effects[index] = { deps: effect.deps, cleanup: effect.callback() || undefined }
      }
      fiber.pending.clear()
    }
  }

  private unmountFiber(fiber: Fiber): void {
    for (const child of fiber.children) this.unmountFiber(child)
    for (const effect of fiber.effects) effect?.cleanup?.()
    fiber.children = []
  }

  private createFiber(vnode: VNode): Fiber {
    return {
      type: vnode.type,
      key: vnode.key,
      props: vnode.props,
      values: [],
      setters: [],
      effects: [],
      pending: new Map(),
      nextHook: 0,
      children: [],
    }
  }

  private reconcileNode(prev: Fiber | null, vnode: any): Fiber | null {
    if (vnode === null || vnode === undefined || typeof vnode === 'boolean' || typeof vnode === 'string' || typeof vnode === 'number') {
      if (prev !== null) this.unmountFiber(prev)
      return null
    }
    if (Array.isArray(vnode)) {
      const wrapped = createVNode(FRAGMENT, { children: vnode })
      return this.reconcileNode(prev, wrapped)
    }
    if (typeof vnode !== 'object' || !('type' in vnode)) {
      if (prev !== null) this.unmountFiber(prev)
      return null
    }

    const canReuse = prev !== null && prev.type === vnode.type && prev.key === vnode.key
    if (prev !== null && !canReuse) this.unmountFiber(prev)

    if (isMemoType(vnode.type)) {
      const compare = vnode.type.compare ?? shallowEqual
      if (canReuse && compare(prev.props, vnode.props)) {
        // React.memo bailout: skip rendering this component and its subtree!
        return prev
      }
      const fiber = canReuse ? prev : this.createFiber(vnode)
      fiber.props = vnode.props
      fiber.nextHook = 0
      const prevActive = this.activeFiber
      this.activeFiber = fiber
      this.recordRender(vnode.type.type.name, vnode.props)
      const rendered = vnode.type.type(vnode.props)
      this.activeFiber = prevActive
      fiber.tree = rendered
      fiber.children = this.reconcileChildren(fiber.children, rendered)
      return fiber
    }

    if (typeof vnode.type === 'function') {
      const fiber = canReuse ? prev : this.createFiber(vnode)
      fiber.props = vnode.props
      if (vnode.type.prototype && typeof vnode.type.prototype.render === 'function') {
        if (fiber.instance === undefined) {
          fiber.instance = new vnode.type(vnode.props)
        } else {
          fiber.instance.props = vnode.props
        }
        const rendered = fiber.instance.render()
        fiber.tree = rendered
        fiber.children = this.reconcileChildren(fiber.children, rendered)
        return fiber
      }
      fiber.nextHook = 0
      const prevActive = this.activeFiber
      this.activeFiber = fiber
      this.recordRender(vnode.type.name, vnode.props)
      const rendered = vnode.type(vnode.props)
      this.activeFiber = prevActive
      fiber.tree = rendered
      fiber.children = this.reconcileChildren(fiber.children, rendered)
      return fiber
    }

    // Host element or Fragment
    const fiber = canReuse ? prev : this.createFiber(vnode)
    fiber.props = vnode.props
    fiber.tree = vnode
    fiber.children = this.reconcileChildren(fiber.children, vnode.props?.children)
    return fiber
  }

  private flatten(children: any): any[] {
    if (children === null || children === undefined || typeof children === 'boolean') return []
    if (Array.isArray(children)) return children.flatMap(c => this.flatten(c))
    return [children]
  }

  private reconcileChildren(prevChildren: Fiber[], nextChildren: any): Fiber[] {
    const items = this.flatten(nextChildren)
    const keyedPrev = new Map<unknown, Fiber>()
    const unkeyedPrev: (Fiber | undefined)[] = []
    for (const child of prevChildren) {
      if (child.key !== undefined) keyedPrev.set(child.key, child)
      else unkeyedPrev.push(child)
    }
    const used = new Set<Fiber>()
    const result: Fiber[] = []
    let unkeyedIdx = 0
    for (const item of items) {
      let match: Fiber | null = null
      if (item && typeof item === 'object' && 'type' in item) {
        if (item.key !== undefined) {
          const candidate = keyedPrev.get(item.key)
          if (candidate && !used.has(candidate)) {
            match = candidate
            used.add(candidate)
          }
        } else {
          const candidate = unkeyedPrev[unkeyedIdx++]
          if (candidate && !used.has(candidate)) {
            match = candidate
            used.add(candidate)
          }
        }
      }
      const nextFiber = this.reconcileNode(match, item)
      if (nextFiber !== null) result.push(nextFiber)
    }
    for (const child of prevChildren) {
      if (!used.has(child)) this.unmountFiber(child)
    }
    return result
  }

  findFibers(predicate: (fiber: Fiber) => boolean, fiber: Fiber | null = this.rootFiber): Fiber[] {
    if (fiber === null) return []
    const hits: Fiber[] = predicate(fiber) ? [fiber] : []
    for (const child of fiber.children) hits.push(...this.findFibers(predicate, child))
    return hits
  }
}

class TrackedTarget extends EventTarget {}
class CaptureTarget extends TrackedTarget {
  ownerDocument: any
  parentElement = { getBoundingClientRect: () => ({ width: 400 }) }
  closest() { return null }
  setPointerCapture() {}
  hasPointerCapture() { return false }
  releasePointerCapture() {}
}
class Observer { observe() {} disconnect() {} }

const makePanel = (id: string, value = 1): PanelView => ({
  id,
  version: 1,
  position: 0,
  collapsed: false,
  span: 1,
  updatedAt: '2026-01-01T00:00:00.000Z',
  definition: {
    title: `Panel ${id}`,
    html: '<div></div>',
    css: '',
    script: '',
    height: 'auto',
    sources: [{ id: 's1', kind: 'command', command: 'echo 1', parse: 'text', intervalSec: 5 }],
  },
  data: { sources: { s1: { ok: true, value, at: '2026-01-01T00:00:00.000Z' } }, agent: null },
  history: {},
  canUndo: false,
  agentRun: null,
})

let dockCode: string
let whaleCode: string

beforeAll(async () => {
  const [dock, whale] = await Promise.all(['src/client/Dock.tsx', 'src/client/WhalePanels.tsx'].map(entry => build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'],
  })))
  dockCode = dock!.outputFiles[0]!.text
  whaleCode = whale!.outputFiles[0]!.text
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function createEnv(panelCount: number) {
  vi.useFakeTimers()
  const win = Object.assign(new TrackedTarget(), { innerWidth: 1440, innerHeight: 900, open: vi.fn() })
  setMaxListeners(0, win)
  let hitCard: { id: string, rect: DOMRect } | null = null
  const doc = Object.assign(new TrackedTarget(), {
    defaultView: win,
    visibilityState: 'visible',
    body: {},
    documentElement: {
      dataset: {},
      classList: { toggle() {}, remove() {} },
      style: { setProperty() {}, removeProperty() {} },
    },
    getElementById: () => null,
    elementFromPoint: () => {
      if (hitCard === null) return null
      const card = hitCard
      return Object.assign(new CaptureTarget(), {
        closest: (selector: string) => selector === '[data-panel-id]'
          ? { getAttribute: () => card.id, getBoundingClientRect: () => card.rect }
          : null,
      })
    },
    querySelectorAll: () => [],
  })
  const streams: any[] = []
  class EventSource {
    readyState = 0
    onmessage?: (event: { data: string }) => void
    constructor(readonly url: string) { streams.push(this) }
    close() { this.readyState = 2 }
    emit(event: StreamEvent) { this.onmessage?.({ data: JSON.stringify(event) }) }
  }
  const storage = new Map<string, string>()
  let tokenSeq = 0
  const globals = {
    window: win,
    document: doc,
    EventSource,
    Element: CaptureTarget,
    ResizeObserver: Observer,
    MutationObserver: Observer,
    crypto: { getRandomValues: (bytes: Uint8Array) => bytes.fill((++tokenSeq) & 255) },
    matchMedia: () => ({ addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '', colorScheme: 'light' }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => { storage.set(k, v) },
      removeItem: (k: string) => { storage.delete(k) },
      key: (i: number) => Array.from(storage.keys())[i] ?? null,
      get length() { return storage.size },
    },
    fetch: async () => ({ ok: true, json: async () => ({ available: false }) }),
  }
  for (const [key, value] of Object.entries(globals)) vi.stubGlobal(key, value)

  const reconciler = new Reconciler()
  const load = (code: string) => {
    const module = { exports: {} as any }
    const primitives = {
      Button: (props: any) => createVNode('button', props),
      Input: (props: any) => createVNode('input', props),
      Modal: (props: any) => createVNode('div', { className: 'mock-modal', ...props }),
    }
    runInNewContext(code, {
      ...globals,
      Date,
      module,
      exports: module.exports,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      queueMicrotask,
      AbortController,
      Event,
      console,
      require: (id: string) => id === 'react'
        ? reconciler.react
        : id === '@deepseek-ai/dsh-client-ui-primitives'
          ? primitives
          : { jsx: createVNode, jsxs: createVNode },
    })
    return module.exports
  }

  const panels = Array.from({ length: panelCount }, (_, i) => makePanel(`p${i}`))
  const client = new PadClient()
  client.setLayout({
    expanded: true,
    ballEdge: null,
    dock: { x: 100, y: 100 },
    tree: {
      kind: 'split',
      dir: 'row',
      children: [
        { kind: 'leaf', id: 'p0' },
        { kind: 'split', dir: 'col', children: panels.slice(1).map(p => ({ kind: 'leaf' as const, id: p.id })), weights: panels.slice(1).map(() => 1) },
      ],
      weights: [1, 1],
    },
  })
  client.start()
  streams.at(-1).emit({ type: 'panels', panels })

  const target = new CaptureTarget()
  target.ownerDocument = doc
  const press = (id = 1, x = 200, y = 110) => ({
    button: 0,
    pointerId: id,
    clientX: x,
    clientY: y,
    currentTarget: target,
    target,
    preventDefault() {},
    stopPropagation() {},
  })
  const dispatch = (type: string, id = 1, x = 350, y = 210) =>
    doc.dispatchEvent(Object.assign(new Event(type), { pointerId: id, clientX: x, clientY: y, preventDefault() {} }))
  const t = (key: string) => (key === 'dock.title' ? '面板' : key)

  return {
    reconciler,
    client,
    streams,
    panels,
    t,
    load,
    press,
    dispatch,
    setHitCard(card: { id: string, rect: DOMRect } | null) { hitCard = card },
    stop() { reconciler.unmount(); client.stop() },
  }
}

describe('Panel memoization and render-count benchmark', () => {
  it('Dock: single-panel SSE data tick with 32 open panels re-renders only the 1 updated PanelCard and PanelFrame', () => {
    const env = createEnv(32)
    const { createDock } = env.load(dockCode)
    const Dock = createDock(env.client)
    const renderDock = () => env.reconciler.render(createVNode(Dock, { t: env.t }))

    renderDock()
    expect(env.reconciler.countOf('PanelCard')).toBe(32)
    expect(env.reconciler.countOf('PanelFrame')).toBe(32)

    env.reconciler.resetCounts()
    env.streams.at(-1).emit({
      type: 'data',
      panelId: 'p7',
      data: { sources: { s1: { ok: true, value: 42, at: '2026-01-01T00:00:05.000Z' } }, agent: null },
    })
    renderDock()

    expect(env.reconciler.countOf('PanelCard')).toBe(1)
    expect(env.reconciler.countOf('PanelFrame')).toBe(1)
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p7: 1 })
    expect(env.reconciler.panelCountsOf('PanelFrame')).toEqual({ p7: 1 })
    env.stop()
  })

  it('Dock: dock move, edge resize, and splitter pointermove frames trigger 0 PanelCard and PanelFrame re-renders', () => {
    const env = createEnv(32)
    const { createDock } = env.load(dockCode)
    const Dock = createDock(env.client)
    const renderDock = () => env.reconciler.render(createVNode(Dock, { t: env.t }))
    const byClass = (name: string) =>
      env.reconciler.findFibers(f => typeof f.props?.className === 'string' && f.props.className.split(' ').includes(name))[0]!

    renderDock()

    for (const handle of ['dshpad-dock-head', 'dshpad-resize', 'dshpad-dock-edge', 'dshpad-dock-foot', 'dshpad-splitter']) {
      env.reconciler.resetCounts()
      byClass(handle).props.onPointerDown(env.press(1, 200, 110))
      env.dispatch('pointermove', 1, 260, 160)
      renderDock()
      env.dispatch('pointermove', 1, 300, 190)
      renderDock()
      env.dispatch('pointerup', 1, 300, 190)
      renderDock()

      expect(env.reconciler.countOf('PanelCard'), `${handle} should not re-render PanelCard`).toBe(0)
      expect(env.reconciler.countOf('PanelFrame'), `${handle} should not re-render PanelFrame`).toBe(0)
    }
    env.stop()
  })

  it('Dock: card drag pointermove frames re-render only the dragged card and current drop target', () => {
    const env = createEnv(32)
    const { createDock } = env.load(dockCode)
    const Dock = createDock(env.client)
    const renderDock = () => env.reconciler.render(createVNode(Dock, { t: env.t }))

    renderDock()
    const card0 = env.reconciler.findFibers(f => f.props?.view?.id === 'p0' && typeof f.props.onDragStart === 'function')[0]!

    // Start dragging p0 over blank space: only p0 changes (dragging: false -> true).
    env.reconciler.resetCounts()
    card0.props.onDragStart(env.press(1, 200, 110))
    env.dispatch('pointermove', 1, 220, 130)
    renderDock()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p0: 1 })
    expect(env.reconciler.countOf('PanelFrame')).toBe(0)

    // Move pointer while still over blank space: 0 cards re-render.
    env.reconciler.resetCounts()
    env.dispatch('pointermove', 1, 240, 150)
    renderDock()
    expect(env.reconciler.countOf('PanelCard')).toBe(0)
    expect(env.reconciler.countOf('PanelFrame')).toBe(0)

    // Move pointer over p5: only p5 changes (dropTarget/dropZone).
    env.reconciler.resetCounts()
    env.setHitCard({ id: 'p5', rect: { left: 100, top: 100, width: 200, height: 100, right: 300, bottom: 200 } as DOMRect })
    env.dispatch('pointermove', 1, 110, 150)
    renderDock()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p5: 1 })
    expect(env.reconciler.countOf('PanelFrame')).toBe(0)

    // Move pointer from p5 to p9: only p5 and p9 re-render.
    env.reconciler.resetCounts()
    env.setHitCard({ id: 'p9', rect: { left: 100, top: 200, width: 200, height: 100, right: 300, bottom: 300 } as DOMRect })
    env.dispatch('pointermove', 1, 200, 250)
    renderDock()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p5: 1, p9: 1 })
    expect(env.reconciler.countOf('PanelFrame')).toBe(0)

    env.dispatch('pointercancel', 1, 200, 250)
    renderDock()
    env.stop()
  })

  it('Dock: resizing and double-clicking a panel bottom handle updates only that card and frame', () => {
    const env = createEnv(8)
    const { createDock } = env.load(dockCode)
    const Dock = createDock(env.client)
    const renderDock = () => env.reconciler.render(createVNode(Dock, { t: env.t }))

    renderDock()
    const frame3 = env.reconciler.findFibers(f => f.props?.view?.id === 'p3' && typeof f.props.onHeightChange === 'function')[0]!

    env.reconciler.resetCounts()
    frame3.props.onHeightChange(280)
    renderDock()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p3: 1 })
    expect(env.reconciler.panelCountsOf('PanelFrame')).toEqual({ p3: 1 })
    const updatedFrame3 = env.reconciler.findFibers(f => f.props?.view?.id === 'p3' && typeof f.props.onHeightChange === 'function')[0]!
    expect(updatedFrame3.props.height).toBe(280)

    // Double-click resets height to undefined and re-renders only p3.
    env.reconciler.resetCounts()
    updatedFrame3.props.onHeightChange(undefined)
    renderDock()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p3: 1 })
    expect(env.reconciler.panelCountsOf('PanelFrame')).toEqual({ p3: 1 })
    const resetFrame3 = env.reconciler.findFibers(f => f.props?.view?.id === 'p3' && typeof f.props.onHeightChange === 'function')[0]!
    expect(resetFrame3.props.height).toBeUndefined()
    env.stop()
  })

  it('Dock: focus overlay PanelFrame bails out on SSE data ticks for unrelated panels', () => {
    const env = createEnv(8)
    const { createDock } = env.load(dockCode)
    const Dock = createDock(env.client)
    const renderDock = () => env.reconciler.render(createVNode(Dock, { t: env.t }))

    renderDock()
    const card0 = env.reconciler.findFibers(f => f.props?.view?.id === 'p0' && typeof f.props.onExpand === 'function')[0]!
    card0.props.onExpand()
    renderDock()

    // Unrelated panel p4 updates -> only p4's card and frame render, NOT the focused p0 frame.
    env.reconciler.resetCounts()
    env.streams.at(-1).emit({
      type: 'data',
      panelId: 'p4',
      data: { sources: { s1: { ok: true, value: 99, at: '2026-01-01T00:00:09.000Z' } }, agent: null },
    })
    renderDock()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p4: 1 })
    expect(env.reconciler.panelCountsOf('PanelFrame')).toEqual({ p4: 1 })
    env.stop()
  })

  it('WhalePanels: single-panel SSE data tick with 32 panels re-renders only 1 SidebarCard, PanelCard, and PanelFrame', () => {
    const env = createEnv(32)
    const { createWhalePanels } = env.load(whaleCode)
    const WhalePanels = createWhalePanels(env.client)
    const renderWhale = () => env.reconciler.render(createVNode(WhalePanels, { t: env.t, active: true }))

    renderWhale()
    expect(env.reconciler.countOf('SidebarCard')).toBe(32)
    expect(env.reconciler.countOf('PanelCard')).toBe(32)
    expect(env.reconciler.countOf('PanelFrame')).toBe(32)

    env.reconciler.resetCounts()
    env.streams.at(-1).emit({
      type: 'data',
      panelId: 'p12',
      data: { sources: { s1: { ok: true, value: 77, at: '2026-01-01T00:00:07.000Z' } }, agent: null },
    })
    renderWhale()

    expect(env.reconciler.countOf('SidebarCard')).toBe(1)
    expect(env.reconciler.countOf('PanelCard')).toBe(1)
    expect(env.reconciler.countOf('PanelFrame')).toBe(1)
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p12: 1 })
    expect(env.reconciler.panelCountsOf('PanelFrame')).toEqual({ p12: 1 })
    env.stop()
  })

  it('WhalePanels: resizing, reordering, and hiding keep disabled states accurate without stale closures', () => {
    const env = createEnv(4)
    const { createWhalePanels } = env.load(whaleCode)
    const WhalePanels = createWhalePanels(env.client)
    const renderWhale = () => env.reconciler.render(createVNode(WhalePanels, { t: env.t, active: true }))
    const cards = () => env.reconciler.findFibers(f => typeof f.props?.view?.id === 'string' && Array.isArray(f.props.sidebarActions) && isMemoType(f.type) && f.type.type.name.replace(/\d+$/, '') === 'SidebarCard')
    const cardIds = () => cards().map(c => c.props.view.id)

    renderWhale()
    expect(cardIds()).toEqual(['p0', 'p1', 'p2', 'p3'])

    // Resize p1 -> only p1 re-renders; double-click reset -> only p1 re-renders.
    env.reconciler.resetCounts()
    cards()[1]!.props.onHeightChange(320)
    renderWhale()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p1: 1 })
    expect(env.reconciler.panelCountsOf('PanelFrame')).toEqual({ p1: 1 })
    expect(cards()[1]!.props.height).toBe(320)

    env.reconciler.resetCounts()
    cards()[1]!.props.onHeightChange(undefined)
    renderWhale()
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p1: 1 })
    expect(env.reconciler.panelCountsOf('PanelFrame')).toEqual({ p1: 1 })
    expect(cards()[1]!.props.height).toBeUndefined()

    // Hide p0 -> p1 becomes first (moveUp disabled), p2 & p3 keep cached actions without stale closures.
    env.reconciler.resetCounts()
    cards()[0]!.props.sidebarActions[2].run()
    renderWhale()
    expect(cardIds()).toEqual(['p1', 'p2', 'p3'])
    expect(cards()[0]!.props.sidebarActions[0].disabled).toBe(true) // p1 is now first
    expect(cards()[0]!.props.sidebarActions[1].disabled).toBe(false)
    expect(cards()[1]!.props.sidebarActions[0].disabled).toBe(false)
    expect(cards()[2]!.props.sidebarActions[1].disabled).toBe(true) // p3 is still last
    // p2 and p3 did not change boundary status, so they bailed out!
    expect(env.reconciler.panelCountsOf('PanelCard')).toEqual({ p1: 1 })

    // Move p3 up using its cached action (must read live visible/prefs, not stale!).
    cards()[2]!.props.sidebarActions[0].run()
    renderWhale()
    expect(cardIds()).toEqual(['p1', 'p3', 'p2'])
    expect(cards()[1]!.props.sidebarActions[1].disabled).toBe(false) // p3 is no longer last
    expect(cards()[2]!.props.sidebarActions[1].disabled).toBe(true) // p2 is now last

    // Move p1 down -> swaps with p3.
    cards()[0]!.props.sidebarActions[1].run()
    renderWhale()
    expect(cardIds()).toEqual(['p3', 'p1', 'p2'])
    env.stop()
  })

  it('prunes per-panel handler caches in Dock and WhalePanels when panels are deleted', () => {
    const env = createEnv(3)
    const { createDock } = env.load(dockCode)
    const Dock = createDock(env.client)
    const renderDock = () => env.reconciler.render(createVNode(Dock, { t: env.t }))

    renderDock()
    const beforeCard = env.reconciler.findFibers(f => f.props?.view?.id === 'p1' && typeof f.props.onExpand === 'function')[0]!
    const prevExpand = beforeCard.props.onExpand

    // Remove p1, then re-add p1: if pruned, a fresh handler instance is created instead of leaking old entry.
    env.streams.at(-1).emit({ type: 'panels', panels: [makePanel('p0'), makePanel('p2')] })
    renderDock()
    env.streams.at(-1).emit({ type: 'panels', panels: [makePanel('p0'), makePanel('p1'), makePanel('p2')] })
    renderDock()
    const afterCard = env.reconciler.findFibers(f => f.props?.view?.id === 'p1' && typeof f.props.onExpand === 'function')[0]!
    expect(afterCard.props.onExpand).not.toBe(prevExpand)
    env.stop()

    // Same check for WhalePanels handler cache pruning.
    const whaleEnv = createEnv(3)
    const { createWhalePanels } = whaleEnv.load(whaleCode)
    const WhalePanels = createWhalePanels(whaleEnv.client)
    const renderWhale = () => whaleEnv.reconciler.render(createVNode(WhalePanels, { t: whaleEnv.t, active: true }))

    renderWhale()
    const beforeWhaleCard = whaleEnv.reconciler.findFibers(f => f.props?.view?.id === 'p1' && Array.isArray(f.props.sidebarActions))[0]!
    const prevWhaleExpand = beforeWhaleCard.props.onExpand
    whaleEnv.streams.at(-1).emit({ type: 'panels', panels: [makePanel('p0'), makePanel('p2')] })
    renderWhale()
    whaleEnv.streams.at(-1).emit({ type: 'panels', panels: [makePanel('p0'), makePanel('p1'), makePanel('p2')] })
    renderWhale()
    const afterWhaleCard = whaleEnv.reconciler.findFibers(f => f.props?.view?.id === 'p1' && Array.isArray(f.props.sidebarActions))[0]!
    expect(afterWhaleCard.props.onExpand).not.toBe(prevWhaleExpand)
    whaleEnv.stop()
  })
})
