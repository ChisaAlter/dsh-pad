import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { PadClient, DEFAULT_WIDTH, MAX_PANEL_HEIGHT, MIN_DOCK_HEIGHT, MIN_PANEL_HEIGHT, MIN_WIDTH } from '../src/client/pad-client.ts'
import { equalizeSplits, hasRowSplit, leaf, leafIds, makeSplit } from '../src/client/layout.ts'
import { en, zh } from '../src/client/locales.ts'
import { DOCK_CSS } from '../src/client/styles.ts'
import type { PanelView, StreamEvent } from '../src/shared/types.ts'

type VNode = { type: unknown, props: Record<string, any>, key?: unknown }
type Effect = { deps: unknown[] | undefined, cleanup?: () => void }
let owner: HookOwner
const same = (a?: unknown[], b?: unknown[]) => a !== undefined && b !== undefined && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))
const element = (type: unknown, props: any, key?: unknown): VNode => ({ type, props: props ?? {}, key })
const react = {
  Fragment: Symbol('Fragment'),
  Component: class {},
  useState(initial: any) {
    const context = owner, index = context.next++
    if (!(index in context.values)) context.values[index] = typeof initial === 'function' ? initial() : initial
    return [context.values[index], (value: any) => { context.values[index] = typeof value === 'function' ? value(context.values[index]) : value; context.dirty = true }]
  },
  useRef(initial: any) { const index = owner.next++; return owner.values[index] ?? (owner.values[index] = { current: initial }) },
  useMemo(callback: () => unknown, deps?: unknown[]) {
    const index = owner.next++, previous = owner.values[index]
    if (previous === undefined || !same(previous.deps, deps)) owner.values[index] = { deps, value: callback() }
    return owner.values[index].value
  },
  useEffect(callback: () => (() => void) | void, deps?: unknown[]) {
    const index = owner.next++, previous = owner.effects[index]
    if (previous === undefined || !same(previous.deps, deps)) owner.pending.set(index, { callback, deps })
  },
  useLayoutEffect(callback: () => (() => void) | void, deps?: unknown[]) { react.useEffect(callback, deps) },
  useSyncExternalStore(_subscribe: unknown, snapshot: () => unknown) { return snapshot() },
}

class HookOwner {
  next = 0
  values: any[] = []
  effects: (Effect | undefined)[] = []
  pending = new Map<number, { callback: () => (() => void) | void, deps?: unknown[] }>()
  dirty = false
  tree!: VNode
  constructor(readonly component: (props: any) => VNode) {}
  render(extraProps: Record<string, any> = {}) {
    for (let attempt = 0; attempt < 12; attempt++) {
      owner = this; this.next = 0; this.dirty = false
      this.tree = this.component({
        t: (key: string, params?: Record<string, string | number>) => {
          let text = en[key as keyof typeof en] ?? key
          if (params) {
            for (const [k, v] of Object.entries(params)) text = text.replace(`{${k}}`, String(v))
          }
          return text
        },
        ...extraProps,
      })
      for (const [index, effect] of this.pending) {
        this.effects[index]?.cleanup?.()
        this.effects[index] = { deps: effect.deps, cleanup: effect.callback() || undefined }
      }
      this.pending.clear()
      if (!this.dirty) return
    }
    throw new Error('Hooks did not settle')
  }
  unmount() { for (const effect of this.effects) effect?.cleanup?.() }
}

class TrackedTarget extends EventTarget {}
class Observer { observe() {} disconnect() {} }

let dockCode: string
let frameCode: string
let cardCode: string
let sepCode: string

beforeAll(async () => {
  const [dock, frame, card, sep] = await Promise.all(['src/client/Dock.tsx', 'src/client/PanelFrame.tsx', 'src/client/PanelCard.tsx', 'src/client/ResizableSeparator.tsx'].map(entry => build({
    entryPoints: [entry], bundle: true, write: false, format: 'cjs', platform: 'browser', target: 'es2022', jsx: 'automatic',
    external: ['react', 'react/jsx-runtime'],
  })))
  dockCode = dock!.outputFiles[0]!.text
  frameCode = frame!.outputFiles[0]!.text
  cardCode = card!.outputFiles[0]!.text
  sepCode = sep!.outputFiles[0]!.text
})

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

function nodes(node: any, predicate: (node: VNode) => boolean): VNode[] {
  if (Array.isArray(node)) return node.flatMap(item => nodes(item, predicate))
  if (typeof node !== 'object' || node === null) return []
  return [...(predicate(node) ? [node] : []), ...nodes(node.props?.children, predicate)]
}

function byClass(tree: VNode, name: string): VNode {
  const match = nodes(tree, n => typeof n.props?.className === 'string' && n.props.className.split(' ').includes(name))[0]
  if (!match) throw new Error(`Missing .${name}`)
  return match
}

function keyEvent(key: string, shiftKey = false) {
  return { key, shiftKey, preventDefault: vi.fn(), stopPropagation: vi.fn() }
}

const panel = (id: string, collapsed = false): PanelView => ({
  id, version: 1, position: 0, collapsed, span: 1, updatedAt: '',
  definition: { title: `Panel ${id.toUpperCase()}`, html: '', css: '', script: '', height: 'auto', sources: [] },
  data: { sources: {}, agent: null }, history: {}, canUndo: false, agentRun: null,
})

function setup(expanded = true) {
  vi.useFakeTimers()
  const win = Object.assign(new TrackedTarget(), { innerWidth: 1440, innerHeight: 900, open: vi.fn() })
  const doc = Object.assign(new TrackedTarget(), {
    defaultView: win, visibilityState: 'visible', body: {},
    documentElement: { dataset: {}, classList: { toggle() {}, remove() {} }, style: { setProperty() {}, removeProperty() {} } },
    getElementById: () => null, elementFromPoint: () => null, querySelectorAll: () => [],
  })
  const streams: any[] = []
  class EventSource {
    readyState = 0
    onmessage?: (event: { data: string }) => void
    constructor(readonly url: string) { streams.push(this) }
    close() { this.readyState = 2 }
    emit(event: StreamEvent) { this.onmessage?.({ data: JSON.stringify(event) }) }
  }
  let tokenSeq = 0
  const globals = {
    window: win, document: doc, EventSource, Element: TrackedTarget, ResizeObserver: Observer, MutationObserver: Observer,
    crypto: { getRandomValues: (bytes: Uint8Array) => bytes.fill((++tokenSeq) & 255) },
    matchMedia: () => ({ addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '', colorScheme: 'light' }),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    localStorage: { getItem: () => null, setItem: vi.fn() },
    fetch: async () => ({ ok: true, json: async () => ({ available: false }) }),
  }
  for (const [key, value] of Object.entries(globals)) vi.stubGlobal(key, value)
  const load = (code: string) => {
    const module = { exports: {} as any }
    runInNewContext(code, {
      ...globals, Date, module, exports: module.exports, setTimeout, clearTimeout, setInterval, clearInterval,
      queueMicrotask, AbortController, Event, console,
      require: (id: string) => id === 'react' ? react : { jsx: element, jsxs: element },
    })
    return module.exports
  }
  const dockModule = load(dockCode)
  const client = new PadClient()
  client.setLayout({
    expanded,
    ballEdge: 'right',
    ball: { x: 1411, y: 360 },
    dock: { x: 900, y: 120 },
    width: 400,
    dockHeight: 420,
    tree: { kind: 'split', dir: 'row', children: [leaf('a'), leaf('b')], weights: [1, 1] },
  })
  client.start()
  streams.at(-1).emit({ type: 'panels', panels: [panel('a'), panel('b')] })
  const dock = new HookOwner(dockModule.createDock(client))
  dock.render()
  const finish = () => { dock.unmount(); client.stop() }
  return { doc, win, client, dock, streams, finish, load }
}

describe('ResizableSeparator helper', () => {
  it('exposes full ARIA range semantics and handles Arrow, Shift+Arrow, Home, End, Enter/Backspace', () => {
    const env = setup(true)
    const { resizableSeparatorProps } = env.load(sepCode)
    const onChange = vi.fn()
    const onReset = vi.fn()
    const props = resizableSeparatorProps({
      className: 'test-sep',
      orientation: 'vertical',
      label: 'Resize width',
      value: 350,
      min: 288,
      max: 980,
      valueText: '350 px',
      step: 16,
      largeStep: 48,
      onChange,
      onReset,
    })
    expect(props.role).toBe('separator')
    expect(props.tabIndex).toBe(0)
    expect(props['aria-orientation']).toBe('vertical')
    expect(props['aria-label']).toBe('Resize width')
    expect(props['aria-valuenow']).toBe(350)
    expect(props['aria-valuemin']).toBe(288)
    expect(props['aria-valuemax']).toBe(980)
    expect(props['aria-valuetext']).toBe('350 px')

    props.onKeyDown!(keyEvent('ArrowRight') as any)
    expect(onChange).toHaveBeenLastCalledWith(366)
    props.onKeyDown!(keyEvent('ArrowLeft', true) as any)
    expect(onChange).toHaveBeenLastCalledWith(302)
    props.onKeyDown!(keyEvent('Home') as any)
    expect(onChange).toHaveBeenLastCalledWith(288)
    props.onKeyDown!(keyEvent('End') as any)
    expect(onChange).toHaveBeenLastCalledWith(980)
    props.onKeyDown!(keyEvent('Enter') as any)
    props.onKeyDown!(keyEvent('Backspace') as any)
    expect(onReset).toHaveBeenCalledTimes(2)
    env.finish()
  })

  it('supports invertKeys for left-edge and top-edge separators', () => {
    const env = setup(true)
    const { resizableSeparatorProps } = env.load(sepCode)
    const onChange = vi.fn()
    const leftProps = resizableSeparatorProps({
      className: 'left-sep', orientation: 'vertical', label: 'Left edge',
      value: 400, min: 288, max: 980, valueText: '400 px', step: 16, largeStep: 48, invertKeys: true, onChange,
    })
    leftProps.onKeyDown!(keyEvent('ArrowLeft') as any)
    expect(onChange).toHaveBeenLastCalledWith(416)
    leftProps.onKeyDown!(keyEvent('ArrowRight', true) as any)
    expect(onChange).toHaveBeenLastCalledWith(352)

    const topProps = resizableSeparatorProps({
      className: 'top-sep', orientation: 'horizontal', label: 'Top edge',
      value: 400, min: 180, max: 700, valueText: '400 px', step: 16, largeStep: 48, invertKeys: true, onChange,
    })
    topProps.onKeyDown!(keyEvent('ArrowUp') as any)
    expect(onChange).toHaveBeenLastCalledWith(416)
    topProps.onKeyDown!(keyEvent('ArrowDown', true) as any)
    expect(onChange).toHaveBeenLastCalledWith(352)
    env.finish()
  })
})

describe('Dock and PanelFrame keyboard resize handles', () => {
  it('exposes tabIndex=0, role=separator, ARIA range props, and keyboard resizing on all 4 Dock handles', () => {
    const env = setup(true)
    const handles = ['dshpad-dock-edge', 'dshpad-resize', 'dshpad-dock-foot', 'dshpad-splitter']
    for (const cls of handles) {
      const node = byClass(env.dock.tree, cls)
      expect(node.props.role).toBe('separator')
      expect(node.props.tabIndex).toBe(0)
      expect(typeof node.props['aria-label']).toBe('string')
      expect(node.props['aria-label'].length).toBeGreaterThan(0)
      expect(typeof node.props['aria-valuenow']).toBe('number')
      expect(typeof node.props['aria-valuemin']).toBe('number')
      expect(typeof node.props['aria-valuemax']).toBe('number')
      expect(typeof node.props['aria-valuetext']).toBe('string')
      expect(node.props['aria-valuenow']).toBeGreaterThanOrEqual(node.props['aria-valuemin'])
      expect(node.props['aria-valuenow']).toBeLessThanOrEqual(node.props['aria-valuemax'])
    }

    // Left edge: ArrowLeft widens by 16px, Shift+ArrowRight narrows by 48px, Enter resets to DEFAULT_WIDTH.
    byClass(env.dock.tree, 'dshpad-resize').props.onKeyDown(keyEvent('ArrowLeft'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.width).toBe(416)
    byClass(env.dock.tree, 'dshpad-resize').props.onKeyDown(keyEvent('ArrowRight', true))
    env.dock.render()
    expect(env.client.getSnapshot().layout.width).toBe(368)
    byClass(env.dock.tree, 'dshpad-resize').props.onKeyDown(keyEvent('Enter'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.width).toBe(DEFAULT_WIDTH)

    // Bottom edge: ArrowDown grows height by 16px, Home jumps to MIN_DOCK_HEIGHT, Enter resets to auto.
    byClass(env.dock.tree, 'dshpad-dock-foot').props.onKeyDown(keyEvent('ArrowDown'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.dockHeight).toBe(436)
    byClass(env.dock.tree, 'dshpad-dock-foot').props.onKeyDown(keyEvent('Home'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.dockHeight).toBe(MIN_DOCK_HEIGHT)
    byClass(env.dock.tree, 'dshpad-dock-foot').props.onKeyDown(keyEvent('Enter'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.dockHeight).toBeUndefined()

    // Top edge: ArrowUp grows height from top, moving top edge upward.
    env.client.setLayout({ dockHeight: 400, dock: { x: 900, y: 200 } })
    env.dock.render()
    byClass(env.dock.tree, 'dshpad-dock-edge').props.onKeyDown(keyEvent('ArrowUp'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.dockHeight).toBe(416)
    expect(env.client.getSnapshot().layout.dock?.y).toBe(184)

    // Column splitter: ArrowRight increases left share by 5%, Enter equalizes back to 50%.
    byClass(env.dock.tree, 'dshpad-splitter').props.onKeyDown(keyEvent('ArrowRight'))
    env.dock.render()
    expect(byClass(env.dock.tree, 'dshpad-splitter').props['aria-valuenow']).toBe(55)
    expect(byClass(env.dock.tree, 'dshpad-splitter').props['aria-valuetext']).toBe('55%')
    byClass(env.dock.tree, 'dshpad-splitter').props.onKeyDown(keyEvent('Enter'))
    env.dock.render()
    expect(byClass(env.dock.tree, 'dshpad-splitter').props['aria-valuenow']).toBe(50)

    env.finish()
  })

  it('exposes keyboard resizing and ARIA range attributes on PanelFrame bottom handle', () => {
    const env = setup(true)
    env.dock.unmount()
    const { PanelFrame } = env.load(frameCode)
    const onHeightChange = vi.fn()
    const frame = new HookOwner(() => PanelFrame({
      view: panel('a'), histories: () => ({}), theme: { mode: 'light', css: ':root{}' }, lang: 'en',
      onRefresh() {}, onAsk() {}, onRun: async () => ({ ok: true }), onScriptError() {},
      height: 240, onHeightChange, resizeLabel: 'Resize panel height',
    }))
    frame.render()
    const handle = byClass(frame.tree, 'dshpad-frame-handle')
    expect(handle.props.role).toBe('separator')
    expect(handle.props.tabIndex).toBe(0)
    expect(handle.props['aria-orientation']).toBe('horizontal')
    expect(handle.props['aria-label']).toBe('Resize panel height')
    expect(handle.props['aria-valuenow']).toBe(240)
    expect(handle.props['aria-valuemin']).toBe(MIN_PANEL_HEIGHT)
    expect(handle.props['aria-valuemax']).toBe(MAX_PANEL_HEIGHT)
    expect(handle.props['aria-valuetext']).toBe('240 px')

    handle.props.onKeyDown(keyEvent('ArrowDown'))
    expect(onHeightChange).toHaveBeenLastCalledWith(256)
    handle.props.onKeyDown(keyEvent('ArrowUp', true))
    expect(onHeightChange).toHaveBeenLastCalledWith(192)
    handle.props.onKeyDown(keyEvent('Home'))
    expect(onHeightChange).toHaveBeenLastCalledWith(MIN_PANEL_HEIGHT)
    handle.props.onKeyDown(keyEvent('End'))
    expect(onHeightChange).toHaveBeenLastCalledWith(MAX_PANEL_HEIGHT)
    handle.props.onKeyDown(keyEvent('Enter'))
    expect(onHeightChange).toHaveBeenLastCalledWith(undefined)

    frame.unmount()
    env.client.stop()
  })
})

describe('Floating ball keyboard navigation', () => {
  it('nudges with Arrow keys, snaps to edges with Shift+Arrow, opens with Enter/Space, and announces via live region', () => {
    const env = setup(false)
    const ball = () => byClass(env.dock.tree, 'dshpad-ball')
    const statusText = () => byClass(env.dock.tree, 'dshpad-sr-only').props.children

    // ArrowLeft detaches from right edge and nudges left by 24px.
    ball().props.onKeyDown(keyEvent('ArrowLeft'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.ball).toEqual({ x: 1387, y: 360 })
    expect(env.client.getSnapshot().layout.ballEdge).toBeNull()
    expect(statusText()).toContain('1387')

    // Shift+ArrowLeft snaps to left edge.
    ball().props.onKeyDown(keyEvent('ArrowLeft', true))
    env.dock.render()
    expect(env.client.getSnapshot().layout.ballEdge).toBe('left')
    expect(env.client.getSnapshot().layout.ball?.x).toBe(1)
    expect(statusText()).toContain('left')

    // Shift+ArrowTop/Bottom snaps to top/bottom edge.
    ball().props.onKeyDown(keyEvent('ArrowUp', true))
    env.dock.render()
    expect(env.client.getSnapshot().layout.ballEdge).toBe('top')
    expect(env.client.getSnapshot().layout.ball?.y).toBe(1)

    // Enter still opens the dock.
    ball().props.onKeyDown(keyEvent('Enter'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.expanded).toBe(true)

    env.finish()
  })
})

describe('Dock layout menu single-click actions', () => {
  it('moves, snaps, resizes, equalizes, resets layout, closes on Escape, and announces via live region', () => {
    const env = setup(true)
    const openMenu = () => {
      byClass(env.dock.tree, 'dshpad-layout-btn').props.onClick()
      env.dock.render()
    }
    const clickItem = (label: string) => {
      const btn = nodes(env.dock.tree, n => n.type === 'button' && n.props?.role === 'menuitem' && n.props.children === label)[0]
      if (!btn) throw new Error(`Missing menu item: ${label}`)
      btn.props.onClick()
      env.dock.render()
    }

    // Opens and closes on Escape.
    openMenu()
    expect(nodes(env.dock.tree, n => typeof n.props?.className === 'string' && n.props.className.split(' ').includes('dshpad-dock-menu'))).toHaveLength(1)
    const stopPropagation = vi.fn()
    env.doc.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape', stopPropagation }))
    env.dock.render()
    expect(stopPropagation).toHaveBeenCalledOnce()
    expect(nodes(env.dock.tree, n => typeof n.props?.className === 'string' && n.props.className.split(' ').includes('dshpad-dock-menu'))).toHaveLength(0)

    // Move left
    openMenu()
    clickItem('Move left')
    expect(env.client.getSnapshot().layout.dock?.x).toBe(852)
    expect(byClass(env.dock.tree, 'dshpad-sr-only').props.children).toContain('852')

    // Snap left
    openMenu()
    clickItem('Snap left')
    expect(env.client.getSnapshot().layout.ballEdge).toBe('left')
    expect(env.client.getSnapshot().layout.dock?.x).toBe(8)

    // Wider / Narrower
    openMenu()
    clickItem('Wider')
    expect(env.client.getSnapshot().layout.width).toBe(448)
    openMenu()
    clickItem('Narrower')
    expect(env.client.getSnapshot().layout.width).toBe(400)

    // Taller / Auto height
    openMenu()
    clickItem('Taller')
    expect(env.client.getSnapshot().layout.dockHeight).toBe(468)
    openMenu()
    clickItem('Auto height')
    expect(env.client.getSnapshot().layout.dockHeight).toBeUndefined()

    // Equalize columns
    env.client.setTree({ kind: 'split', dir: 'row', children: [leaf('a'), leaf('b')], weights: [3, 1] })
    env.dock.render()
    openMenu()
    clickItem('Equalize columns')
    const tree = env.client.getSnapshot().layout.tree
    expect(tree?.kind === 'split' && tree.weights).toEqual([1, 1])

    // Reset layout
    openMenu()
    clickItem('Reset layout')
    const resetTree = env.client.getSnapshot().layout.tree
    expect(env.client.getSnapshot().layout.width).toBe(DEFAULT_WIDTH)
    expect(env.client.getSnapshot().layout.dock).toBeNull()
    expect(resetTree?.kind === 'split' && resetTree.dir).toBe('col')

    env.finish()
  })
})

describe('PanelCard menu layout actions and decorative grip', () => {
  it('renders decorative aria-hidden card grip without role=button and exposes single-click layout actions alongside delete', () => {
    const env = setup(true)
    const cardA = nodes(env.dock.tree, n => n.props?.view?.id === 'a' && Array.isArray(n.props.menuActions))[0]!
    const actionIds = cardA.props.menuActions.map((a: any) => a.id)
    expect(actionIds).toEqual([
      'move-up', 'move-down', 'split-left', 'split-right', 'swap', 'move-bottom', 'taller', 'shorter', 'auto-height',
    ])

    // Execute Swap via menu action -> order flips from [a, b] to [b, a].
    cardA.props.menuActions.find((a: any) => a.id === 'swap').run()
    env.dock.render()
    expect(leafIds(env.client.getSnapshot().layout.tree)).toEqual(['b', 'a'])
    expect(byClass(env.dock.tree, 'dshpad-sr-only').props.children).toContain('Swapped')

    // Execute Move to bottom -> puts 'a' at root bottom row.
    const cardAAfter = nodes(env.dock.tree, n => n.props?.view?.id === 'a' && Array.isArray(n.props.menuActions))[0]!
    cardAAfter.props.menuActions.find((a: any) => a.id === 'move-bottom').run()
    env.dock.render()
    const movedTree = env.client.getSnapshot().layout.tree
    expect(movedTree?.kind).toBe('split')
    if (movedTree?.kind === 'split') {
      expect(movedTree.dir).toBe('col')
    }

    // Execute Taller -> sets panel height, then Auto height clears it.
    const cardA3 = nodes(env.dock.tree, n => n.props?.view?.id === 'a' && Array.isArray(n.props.menuActions))[0]!
    cardA3.props.menuActions.find((a: any) => a.id === 'taller').run()
    env.dock.render()
    expect(env.client.panelHeight('a')).toBe(248)
    const cardA4 = nodes(env.dock.tree, n => n.props?.view?.id === 'a' && Array.isArray(n.props.menuActions))[0]!
    cardA4.props.menuActions.find((a: any) => a.id === 'auto-height').run()
    env.dock.render()
    expect(env.client.panelHeight('a')).toBeUndefined()

    // Verify PanelCard renders grip as aria-hidden decorative span without role="button" or tabIndex, and renders menuActions + delete.
    const { PanelCard } = env.load(cardCode)
    const renderedCard = new HookOwner(() => PanelCard({
      view: panel('a'), client: env.client, theme: { mode: 'light', css: ':root{}' }, lang: 'en',
      t: (k: string) => en[k as keyof typeof en] ?? k,
      clockActive: false, fresh: false, dragging: false, dropTarget: false,
      onAsk() {}, onExpand() {}, onDragStart() {},
      menuActions: cardA.props.menuActions,
    }))
    renderedCard.render()
    const grip = byClass(renderedCard.tree, 'dshpad-card-grip')
    expect(grip.props['aria-hidden']).toBe('true')
    expect(grip.props.role).toBeUndefined()
    expect(grip.props.tabIndex).toBeUndefined()

    byClass(renderedCard.tree, 'dshpad-more').props.onClick()
    renderedCard.render()
    const menuItems = nodes(renderedCard.tree, n => n.type === 'button' && n.props?.role === 'menuitem')
    const labels = menuItems.map(item => Array.isArray(item.props.children) ? item.props.children.filter((c: any) => typeof c === 'string').join('') : item.props.children)
    expect(labels).toContain('Move up')
    expect(labels).toContain('Move down')
    expect(labels).toContain('Split left with adjacent')
    expect(labels).toContain('Swap with adjacent')
    expect(labels).toContain('Move to bottom row')
    expect(labels).toContain('Taller')
    expect(labels).toContain('Delete panel')

    renderedCard.unmount()
    env.finish()
  })
})

describe('Layout helpers, locales parity, and focus-visible CSS', () => {
  it('equalizes nested splits and detects row splits', () => {
    const nested = makeSplit('col', [
      makeSplit('row', [leaf('a'), leaf('b')], [3, 1])!,
      leaf('c'),
    ], [2, 1])
    expect(hasRowSplit(nested)).toBe(true)
    expect(hasRowSplit(makeSplit('col', [leaf('a'), leaf('b')]))).toBe(false)
    const equalized = equalizeSplits(nested)
    expect(equalized?.kind === 'split' && equalized.weights).toEqual([1, 1])
    if (equalized?.kind === 'split' && equalized.children[0]?.kind === 'split') {
      expect(equalized.children[0].weights).toEqual([1, 1])
    }
  })

  it('keeps zh and en locale dictionaries complete and non-empty', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
    for (const [k, v] of Object.entries(zh)) expect(v.length, `zh[${k}]`).toBeGreaterThan(0)
    for (const [k, v] of Object.entries(en)) expect(v.length, `en[${k}]`).toBeGreaterThan(0)
  })

  it('includes focus-visible styling for all 5 separators and sr-only live region styling', () => {
    for (const selector of [
      '.dshpad-resize:focus-visible',
      '.dshpad-dock-edge:focus-visible',
      '.dshpad-dock-foot:focus-visible',
      '.dshpad-splitter:focus-visible',
      '.dshpad-frame-handle:focus-visible',
      '.dshpad-sr-only',
    ]) {
      expect(DOCK_CSS).toContain(selector)
    }
  })

  it('clamps Dock width to MIN_WIDTH minimum when narrowing via keyboard', () => {
    const env = setup(true)
    byClass(env.dock.tree, 'dshpad-resize').props.onKeyDown(keyEvent('Home'))
    env.dock.render()
    expect(env.client.getSnapshot().layout.width).toBe(MIN_WIDTH)
    env.finish()
  })
})
