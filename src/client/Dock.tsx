/**
 * The pad's floating layer: a draggable ball when closed, a freely placed
 * window with nested card splits when open.
 *
 * Panels are arranged as a tree (see `layout.ts`). A card dragged onto an edge
 * of another card splits that card's area; a card dropped in the middle swaps
 * places with it; a card dropped on empty dock space moves to the bottom.
 */
import {
  Fragment,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { composer } from './composer.ts'
import { clampBall, nearestBallEdge, positionAtBallEdge, type BallEdge } from './ball-position.ts'
import { dockSafeTop, readViewport, watchViewport, type Viewport } from './window-controls.ts'
import {
  BALL_MARGIN,
  BALL_SIZE,
  DEFAULT_WIDTH,
  MAX_PANEL_HEIGHT,
  MAX_WIDTH,
  MIN_DOCK_HEIGHT,
  MIN_PANEL_HEIGHT,
  MIN_WIDTH,
  awaitingFirstData,
  clampPanelHeight,
  defaultBall,
  type PadClient,
  type Point,
} from './pad-client.ts'
import type { HistoryPoint } from './pad-client.ts'
import {
  type DropZone,
  type LayoutNode,
  dropOnLeaf,
  dropZoneFor,
  equalizeSplits,
  hasRowSplit,
  leaf,
  leafIds,
  makeSplit,
  moveToRoot,
  nodeAtPath,
  normalizeTree,
  normalizedWeights,
  rowTemplate,
  swapLeaves,
  withWeightsAtPath,
} from './layout.ts'
import type { PadUpdateInfo } from '../shared/types.ts'
import { PanelCard, type PanelCardMenuAction, type Translate, needsAttention } from './PanelCard.tsx'
import type { PadKey } from './locales.ts'
import { PanelFrame } from './PanelFrame.tsx'
import { RenderBoundary } from './RenderBoundary.tsx'
import { resizableSeparatorProps } from './ResizableSeparator.tsx'
import { PointerGestures } from './gesture.ts'
import { type ThemeSnapshot, readTheme, watchTheme } from './theme.ts'

const DRAG_THRESHOLD = 4
/** Gap kept between the floating layer and the window edges. */
const EDGE_GAP = 8
const SPLITTER_W = 6
const MIN_PANE = 80
/** The dock's collapse button: its centre is the floating ball's anchor. */
const COLLAPSE_RIGHT = 9
const COLLAPSE_TOP = 2
const COLLAPSE_SIZE = 28
const COLLAPSE_CENTER_FROM_RIGHT = COLLAPSE_RIGHT + COLLAPSE_SIZE / 2
const COLLAPSE_CENTER_Y = COLLAPSE_TOP + COLLAPSE_SIZE / 2

const Icon = {
  layout: <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="2" /><path d="M7 2.5v11M7 8h6.5" /></svg>,
  plus: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>,
  refresh: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" /></svg>,
  download: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7.2M5 7l3 3 3-3M3 13.5h10" /></svg>,
  close: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>,
}

const BALL_KEY_STEP = 24
const DOCK_MOVE_STEP = 48
const DOCK_SIZE_STEP = 48
const PANEL_HEIGHT_STEP = 48
const SEPARATOR_PX_STEP = 16
const SEPARATOR_PX_LARGE_STEP = 48
const SPLIT_PCT_STEP = 5
const SPLIT_PCT_LARGE_STEP = 15
const SPLIT_MIN_PCT = 15
const SPLIT_MAX_PCT = 85

const EDGE_KEY: Record<BallEdge, PadKey> = {
  left: 'edge.left',
  right: 'edge.right',
  top: 'edge.top',
  bottom: 'edge.bottom',
}

const STAR_PATH = 'M14 6.3C14.8 10.8 17.2 13.2 21.7 14C17.2 14.8 14.8 17.2 14 21.7C13.2 17.2 10.8 14.8 6.3 14C10.8 13.2 13.2 10.8 14 6.3Z'

/** A round free ball or a tab flush against its attached edge. The symbol
 * stays in a separate overlay while the ball and dock cross-fade. */
function BallDisc({ edge }: { readonly edge?: BallEdge | null }) {
  const tab = edge === 'left' || edge === 'right' ? 'M0 0H14A14 14 0 0 1 14 28H0Z' : 'M0 0H28V14A14 14 0 0 1 0 14Z'
  const transform = edge === 'right' || edge === 'bottom' ? 'rotate(180 14 14)' : undefined
  return (
    <svg className="dshpad-ball-disc" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="dshpad-ball-surface" x1="3" y1="2" x2="25" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0" className="dshpad-ball-stop-a" />
          <stop offset="1" className="dshpad-ball-stop-b" />
        </linearGradient>
      </defs>
      {edge == null
        ? <circle className="dshpad-ball-fill" cx="14" cy="14" r="13.5" />
        : <path className="dshpad-ball-fill" d={tab} transform={transform} />}
    </svg>
  )
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' ? true : document.visibilityState !== 'hidden')
  useEffect(() => {
    if (typeof document === 'undefined') return
    const update = (): void => setVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return visible
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** Where the window opens when it has not been dragged yet: its collapse
 * button centred on the ball, so the ball and the button are the same spot. */
function defaultDockPoint(ball: Point, width: number, viewport: Viewport, heightHint: number): Point {
  const x = ball.x + BALL_SIZE / 2 - (width - COLLAPSE_CENTER_FROM_RIGHT)
  const y = ball.y + BALL_SIZE / 2 - COLLAPSE_CENTER_Y
  return clampDock({ x, y }, width, viewport, heightHint)
}

function clampDock(point: Point, width: number, viewport: Viewport, heightHint: number, margin = EDGE_GAP): Point {
  const x = Math.round(clamp(point.x, margin, Math.max(margin, viewport.width - width - margin)))
  const top = dockSafeTop(x, width, viewport, margin)
  const height = Math.min(Math.max(BALL_SIZE, heightHint), Math.max(BALL_SIZE, viewport.height - top - margin))
  return { x, y: Math.round(clamp(point.y, top, Math.max(top, viewport.height - height - margin))) }
}

const DROP_LABEL: Record<DropZone | 'root' | 'hint', PadKey> = {
  left: 'drop.left',
  right: 'drop.right',
  top: 'drop.top',
  bottom: 'drop.bottom',
  center: 'drop.center',
  root: 'drop.root',
  hint: 'drop.hint',
}

export interface DockProps {
  readonly t: Translate
}

/**
 * Build the dock component over one client instance (kept in the plugin's
 * apply closure; components never receive ctx).
 * @param client - the browser-side panel state.
 * @returns the shell.overlay component.
 */
export function createDock(client: PadClient) {
  return function Dock({ t }: DockProps) {
    const snap = useSyncExternalStore(client.subscribe, client.getSnapshot)
    const rootRef = useRef<HTMLDivElement>(null)
    const asideRef = useRef<HTMLElement>(null)
    const shieldRef = useRef<HTMLDivElement>(null)
    const focusPanelRef = useRef<HTMLDivElement>(null)
    const [theme, setTheme] = useState<ThemeSnapshot>({ mode: 'light', css: ':root{}' })
    const [notice, setNotice] = useState<string>()
    const [viewport, setViewport] = useState<Viewport>(readViewport)
    const [ballDrag, setBallDrag] = useState<Point>()
    const [dockDrag, setDockDrag] = useState<Point>()
    const [dragHeight, setDragHeight] = useState<number>()
    const [dragWidth, setDragWidth] = useState<number>()
    const [splitDragging, setSplitDragging] = useState(false)
    const [drag, setDrag] = useState<{ id: string, x: number, y: number, target?: string, zone?: DropZone, blank: boolean }>()
    const [focusedId, setFocusedId] = useState<string>()
    const [focusedScriptError, setFocusedScriptError] = useState<string>()
    const [closing, setClosing] = useState(false)
    const [ballTransition, setBallTransition] = useState<{ point: Point, edge: BallEdge | null, mode: 'opening' | 'closing' }>()
    const [update, setUpdate] = useState<PadUpdateInfo>()
    const [updateOpen, setUpdateOpen] = useState(false)
    const [updateBusy, setUpdateBusy] = useState(false)
    const [updateError, setUpdateError] = useState<string>()
    const [layoutMenuOpen, setLayoutMenuOpen] = useState(false)
    const [announcement, setAnnouncement] = useState('')
    const layoutMenuRef = useRef<HTMLDivElement>(null)
    const closeTimer = useRef<ReturnType<typeof setTimeout>>()
    const transitionTimer = useRef<ReturnType<typeof setTimeout>>()
    const clickTimer = useRef<ReturnType<typeof setTimeout>>()
    const clickCleanup = useRef<() => void>()
    const gestures = useRef(new PointerGestures()).current
    const suppressCollapseClick = useRef(false)
    const panelsById = useMemo(() => new Map(snap.panels.map(panel => [panel.id, panel])), [snap.panels])
    const focusedView = focusedId === undefined ? undefined : panelsById.get(focusedId)
    const pageVisible = usePageVisible()
    const lang = t('dock.title') === '面板' ? 'zh-CN' : 'en'

    const panelIdsKey = useMemo(() => snap.panels.map(panel => panel.id).join('\u0000'), [snap.panels])
    const snapshotTree = useMemo(
      () => normalizeTree(snap.layout.tree, snap.panels.map(panel => panel.id)),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [snap.layout.tree, panelIdsKey],
    )
    const treeSignature = useMemo(() => JSON.stringify(snapshotTree), [snapshotTree])
    const [tree, setTree] = useState<LayoutNode | null>(snapshotTree)

    useEffect(() => {
      setTree(snapshotTree)
      // The signature changes only when the tree or panel set really changes,
      // not on every SSE data tick.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [treeSignature])

    useEffect(() => watchViewport(() => {
      const next = readViewport()
      setViewport(previous => previous.width === next.width && previous.height === next.height
        && previous.controls?.left === next.controls?.left && previous.controls?.right === next.controls?.right
        && previous.controls?.top === next.controls?.top && previous.controls?.bottom === next.controls?.bottom
        ? previous : next)
    }), [])

    const clearSuppressedClick = (): void => {
      if (clickTimer.current !== undefined) clearTimeout(clickTimer.current)
      clickTimer.current = undefined
      clickCleanup.current?.()
      clickCleanup.current = undefined
      suppressCollapseClick.current = false
    }
    useLayoutEffect(() => () => {
      gestures.cancel()
      clearSuppressedClick()
      if (closeTimer.current !== undefined) clearTimeout(closeTimer.current)
      if (transitionTimer.current !== undefined) clearTimeout(transitionTimer.current)
    }, [gestures])

    // Ball/window transitions and hidden pages retire any unfinished gesture.
    useLayoutEffect(() => {
      gestures.cancel()
      clearSuppressedClick()
    }, [gestures, snap.layout.expanded, pageVisible])

    useEffect(() => {
      setFocusedScriptError(undefined)
      if (focusedId === undefined) return
      focusPanelRef.current?.focus()
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') setFocusedId(undefined)
      }
      document.addEventListener('keydown', onKey)
      return () => document.removeEventListener('keydown', onKey)
    }, [focusedId])

    useEffect(() => {
      if (!updateOpen || focusedId !== undefined) return
      const onKey = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          setUpdateOpen(false)
        }
      }
      document.addEventListener('keydown', onKey, { capture: true })
      return () => document.removeEventListener('keydown', onKey, { capture: true })
    }, [updateOpen, focusedId])

    useEffect(() => {
      if (!layoutMenuOpen || focusedId !== undefined) return
      const onPointerDown = (event: Event): void => {
        if (!layoutMenuRef.current?.contains(event.target as Node)) setLayoutMenuOpen(false)
      }
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          setLayoutMenuOpen(false)
        }
      }
      document.addEventListener('pointerdown', onPointerDown, { capture: true })
      document.addEventListener('keydown', onKeyDown, { capture: true })
      return () => {
        document.removeEventListener('pointerdown', onPointerDown, { capture: true })
        document.removeEventListener('keydown', onKeyDown, { capture: true })
      }
    }, [layoutMenuOpen, focusedId])

    useEffect(() => {
      if (!snap.layout.expanded) setLayoutMenuOpen(false)
    }, [snap.layout.expanded])

    useEffect(() => {
      // The panel was deleted (or the list reloaded) while zoomed.
      if (focusedId !== undefined && focusedView === undefined) setFocusedId(undefined)
    }, [focusedId, focusedView])

    useEffect(() => {
      if (snap.layout.expanded && focusedId !== undefined) return client.watchPanel(focusedId)
    }, [snap.layout.expanded, focusedId])

    useEffect(() => {
      const updateTheme = (): void => {
        if (rootRef.current === null) return
        const next = readTheme(rootRef.current)
        setTheme(prev => (prev.css === next.css ? prev : next))
      }
      updateTheme()
      return watchTheme(updateTheme)
    }, [])

    useEffect(() => {
      if (notice === undefined) return
      const timer = setTimeout(() => setNotice(undefined), 4000)
      return () => clearTimeout(timer)
    }, [notice])

    useEffect(() => {
      let alive = true
      const load = async (force: boolean): Promise<void> => {
        try {
          const info = await client.checkUpdate(force)
          if (alive) setUpdate(info)
        } catch {
          // An older Host without the update route simply has no update info.
        }
      }
      void load(false)
      const timer = setInterval(() => void load(false), 30 * 60 * 1000)
      return () => {
        alive = false
        clearInterval(timer)
      }
    }, [client])

    const checkUpdate = async (force: boolean): Promise<void> => {
      setUpdateBusy(true)
      setUpdateError(undefined)
      try {
        setUpdate(await client.checkUpdate(force))
      } catch (error) {
        setUpdateError(error instanceof Error ? error.message : String(error))
      } finally {
        setUpdateBusy(false)
      }
    }

    const applyUpdate = async (): Promise<void> => {
      setUpdateBusy(true)
      setUpdateError(undefined)
      const result = await client.applyUpdate()
      if (result.update !== undefined) setUpdate(result.update)
      if (!result.ok) setUpdateError(t('update.applyFailed', { error: result.error ?? 'unknown' }))
      setUpdateBusy(false)
    }

    const ask = (text: string, submit: boolean, insert = false): boolean => {
      const result = insert ? composer.insert(text) : composer.fill(text, submit)
      if (result === 'unavailable') {
        void navigator.clipboard?.writeText(text).catch(() => {})
        setNotice(t('new.unavailable'))
        return false
      }
      if (result === 'filled' && submit) setNotice(t('new.filled'))
      return true
    }

    const attention = snap.panels.some(needsAttention)
    const viewportReady = viewport.width > 0 && viewport.height > 0
    const rawBall = snap.layout.ball ?? (viewportReady ? defaultBall(viewport.width, viewport.height) : { x: BALL_MARGIN, y: BALL_MARGIN })
    const resolvedBallEdge: BallEdge | null = snap.layout.ballEdge !== undefined
      ? snap.layout.ballEdge
      : !viewportReady
        ? null
        : nearestBallEdge(rawBall, viewport.width, viewport.height, viewport.controls)
    useEffect(() => {
      if (!viewportReady) return
      if (snap.layout.ballEdge === undefined) client.setLayout({ ballEdge: resolvedBallEdge })
    }, [viewportReady, snap.layout.ballEdge, resolvedBallEdge])
    const ballEdge = ballDrag === undefined
      ? resolvedBallEdge
      : nearestBallEdge(ballDrag, viewport.width, viewport.height, viewport.controls)
    const ballPoint = viewportReady
      ? positionAtBallEdge(ballDrag ?? rawBall, ballEdge, viewport.width, viewport.height, viewport.controls)
      : (ballDrag ?? rawBall)
    const widthLimit = Math.max(120, viewport.width - EDGE_GAP * 2)
    const requestedDockWidth = Math.min(dragWidth ?? snap.layout.width, widthLimit)
    const openHeight = snap.layout.dockHeight ?? Math.min(560, Math.max(MIN_DOCK_HEIGHT, viewport.height - EDGE_GAP * 2))
    const ballAnchorTop = ballPoint.y + BALL_SIZE / 2 - COLLAPSE_CENTER_Y
    const belowBall = viewport.height - EDGE_GAP - ballAnchorTop
    // A window opened from a ball keeps the button under it by shortening the
    // window when at least a minimum-height dock fits. Near the bottom edge
    // that is impossible, so it opens above the edge as before.
    const defaultOpenHeight = belowBall >= MIN_DOCK_HEIGHT
      ? Math.max(MIN_DOCK_HEIGHT, Math.min(openHeight, belowBall))
      : openHeight
    const savedHeight = dragHeight ?? snap.layout.dockHeight
    const dockWidth = requestedDockWidth
    const dockMargin = EDGE_GAP
    const baseDock = snap.layout.dock ?? defaultDockPoint(ballPoint, dockWidth, viewport, defaultOpenHeight)
    const dockPoint = clampDock(
      dockDrag ?? baseDock,
      dockWidth,
      viewport,
      dockDrag === undefined && snap.layout.dock === null ? defaultOpenHeight : savedHeight ?? MIN_DOCK_HEIGHT,
      dockMargin,
    )
    const availableHeight = Math.max(BALL_SIZE, viewport.height - dockPoint.y - dockMargin)
    const renderedHeight = savedHeight === undefined ? undefined : Math.min(savedHeight, availableHeight)
    const maxHeight = renderedHeight ?? availableHeight
    // Rewrite inaccessible persisted positions after load/resize, without
    // interfering with a pointer gesture or a 0x0 desktop boot view.
    useEffect(() => {
      if (!viewportReady || ballDrag !== undefined || dockDrag !== undefined || closing) return
      const patch: { ball?: Point, dock?: Point } = {}
      if (snap.layout.ball === null || snap.layout.ball.x !== ballPoint.x || snap.layout.ball.y !== ballPoint.y) patch.ball = ballPoint
      if (snap.layout.expanded && snap.layout.dock !== null
        && (snap.layout.dock.x !== dockPoint.x || snap.layout.dock.y !== dockPoint.y)) patch.dock = dockPoint
      if (Object.keys(patch).length > 0) client.setLayout(patch)
    }, [viewportReady, ballDrag, dockDrag, closing, snap.layout.ball, snap.layout.dock, snap.layout.expanded, ballPoint.x, ballPoint.y, dockPoint.x, dockPoint.y])
    const starPoint = !snap.layout.expanded
      ? ballPoint
      : {
          x: dockPoint.x + dockWidth - COLLAPSE_RIGHT - COLLAPSE_SIZE,
          y: dockPoint.y + COLLAPSE_TOP,
        }
    const arrowEdge = snap.layout.expanded ? null : ballEdge
    const arrowRotation = arrowEdge === 'right' ? 180 : arrowEdge === 'top' ? 90 : arrowEdge === 'bottom' ? -90 : 0
    const starAnchor = (
      <div className={`dshpad-star-anchor${arrowEdge === null ? '' : ' is-arrow'}`} style={{ left: starPoint.x, top: starPoint.y }} aria-hidden="true">
        <svg viewBox="0 0 28 28" width="28" height="28" focusable="false">
          {arrowEdge === null
            ? <path d={STAR_PATH} />
            : <path d="M10.5 8.5L16 14L10.5 19.5" transform={`rotate(${arrowRotation} 14 14)`} />}
        </svg>
      </div>
    )
    const dockStyle = {
      left: dockPoint.x,
      top: dockPoint.y,
      width: dockWidth,
      height: renderedHeight,
      maxHeight,
    } as CSSProperties
    const reserve = !snap.embeddedMode && snap.layout.expanded
      && dockPoint.x + dockWidth >= viewport.width - EDGE_GAP - 2
      ? Math.round(dockWidth) + 12
      : 0
    useEffect(() => {
      const root = document.documentElement
      root.classList.toggle('dshpad-reserve', reserve > 0)
      root.style.setProperty('--dshpad-reserve', `${reserve}px`)
    }, [reserve])
    useEffect(() => () => {
      document.documentElement.classList.remove('dshpad-reserve')
      document.documentElement.style.removeProperty('--dshpad-reserve')
    }, [])

    /**
     * Persist a layout edit and normalize it against the current panels, so a
     * split can never lose or duplicate a card.
     */
    const commitTree = (next: LayoutNode | null): void => {
      setTree(client.setTree(next))
    }
    const currentTree = (): LayoutNode | null => {
      const latest = client.getSnapshot()
      return normalizeTree(latest.layout.tree, latest.panels.map(panel => panel.id))
    }

    /** The card under a client point, with its box for a drop-zone check. */
    const cardAt = (x: number, y: number): { id: string, rect: DOMRect } | undefined => {
      // The drag shield keeps pointer events out of panel iframes. Hide it for
      // this synchronous hit test, then put it straight back.
      const shield = shieldRef.current
      if (shield !== null) shield.style.pointerEvents = 'none'
      const node = document.elementFromPoint(x, y)
      if (shield !== null) shield.style.pointerEvents = ''
      const card = node instanceof Element ? node.closest('[data-panel-id]') : null
      if (card === null) return undefined
      const id = card.getAttribute('data-panel-id')
      if (id === null || id === '') return undefined
      return { id, rect: card.getBoundingClientRect() }
    }

    const startCardDrag = (sourceId: string, event: ReactPointerEvent<HTMLElement>): void => {
      if (event.button !== 0) return
      const startX = event.clientX
      const startY = event.clientY
      let moved = false
      const move = (pointer: PointerEvent): void => {
        if (!moved && Math.hypot(pointer.clientX - startX, pointer.clientY - startY) <= DRAG_THRESHOLD) return
        if (!moved) pointer.preventDefault()
        moved = true
        const under = cardAt(pointer.clientX, pointer.clientY)
        const target = under !== undefined && under.id !== sourceId ? under.id : undefined
        const zone = target === undefined || under === undefined
          ? undefined
          : dropZoneFor(under.rect, pointer.clientX, pointer.clientY)
        setDrag({
          id: sourceId,
          x: pointer.clientX,
          y: pointer.clientY,
          target,
          ...(zone === undefined ? {} : { zone }),
          blank: under === undefined,
        })
      }
      const suppressClick = (click: MouseEvent): void => {
        click.preventDefault()
        click.stopPropagation()
        click.stopImmediatePropagation()
      }
      const finish = (pointer: PointerEvent): void => {
        const under = cardAt(pointer.clientX, pointer.clientY)
        setDrag(undefined)
        if (!moved) return
        // A dragged pointer must not also fold or expand the card on the click.
        clearSuppressedClick()
        document.addEventListener('click', suppressClick, { capture: true, once: true })
        clickCleanup.current = () => document.removeEventListener('click', suppressClick, true)
        clickTimer.current = setTimeout(clearSuppressedClick, 160)
        const latestTree = currentTree()
        if (latestTree === null) return
        if (under === undefined) {
          commitTree(moveToRoot(latestTree, sourceId))
        } else if (under.id !== sourceId) {
          commitTree(dropOnLeaf(latestTree, sourceId, under.id, dropZoneFor(under.rect, pointer.clientX, pointer.clientY)))
        }
      }
      gestures.start(event, { move, end: finish, cancel: () => setDrag(undefined) })
    }

    const startSplit = (path: readonly number[], boundary: number, event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.button !== 0) return
      event.preventDefault()
      event.stopPropagation()
      if (tree === null) return
      const baseTree = tree
      const split = nodeAtPath(baseTree, path)
      const areaElement = event.currentTarget.parentElement
      if (split === null || split.kind !== 'split' || split.dir !== 'row' || areaElement === null) return
      if (boundary + 1 >= split.children.length) return
      const rect = areaElement.getBoundingClientRect()
      const gaps = SPLITTER_W * (split.children.length - 1)
      const cardArea = Math.max(1, rect.width - gaps)
      const baseWeights = normalizedWeights(split)
      const total = baseWeights.reduce((sum, weight) => sum + weight, 0)
      const pairWeight = (baseWeights[boundary] ?? 1) + (baseWeights[boundary + 1] ?? 1)
      const startPx = ((baseWeights[boundary] ?? 1) / total) * cardArea
      const pairPx = (pairWeight / total) * cardArea
      const minLeft = Math.min(MIN_PANE, pairPx / 2)
      const maxLeft = Math.max(minLeft, pairPx - MIN_PANE)
      const startX = event.clientX
      let final = baseTree
      // Retire a previous preview before exposing this gesture's shield.
      gestures.cancel()
      // Keep events in the parent document while crossing sandboxed iframes.
      setSplitDragging(true)
      const move = (pointer: PointerEvent): void => {
        const leftPx = clamp(startPx + pointer.clientX - startX, minLeft, maxLeft)
        const leftWeight = (leftPx / cardArea) * total
        const weights = baseWeights.map((weight, index) => index === boundary
          ? leftWeight
          : index === boundary + 1
            ? pairWeight - leftWeight
            : weight)
        final = withWeightsAtPath(baseTree, path, weights)
        setTree(normalizeTree(final, client.getSnapshot().panels.map(panel => panel.id)))
      }
      gestures.start(event, {
        move,
        end: () => {
          setSplitDragging(false)
          commitTree(final)
        },
        cancel: () => {
          setSplitDragging(false)
          setTree(currentTree())
        },
      })
    }

    // Replace the collapse control in place with the ball or edge tab.
    // If the dock was never dragged since opening (`snap.layout.dock === null`),
    // return cleanly to the pre-expand ball and edge attachment.
    const collapse = (): void => {
      if (closing) return
      gestures.cancel()
      let nextEdge: BallEdge | null
      let nextBall: Point
      if (snap.layout.dock === null) {
        nextEdge = ballEdge
        nextBall = ballPoint
      } else {
        const buttonRect = rootRef.current?.querySelector<HTMLElement>('.dshpad-collapse')?.getBoundingClientRect()
        const center = buttonRect === undefined
          ? { x: dockPoint.x + dockWidth - COLLAPSE_CENTER_FROM_RIGHT, y: dockPoint.y + COLLAPSE_CENTER_Y }
          : { x: buttonRect.left + buttonRect.width / 2, y: buttonRect.top + buttonRect.height / 2 }
        const collapsePoint = { x: center.x - BALL_SIZE / 2, y: center.y - BALL_SIZE / 2 }
        nextEdge = null
        nextBall = clampBall(collapsePoint, viewport.width, viewport.height, viewport.controls)
      }
      if (transitionTimer.current !== undefined) {
        clearTimeout(transitionTimer.current)
        transitionTimer.current = undefined
      }
      setBallTransition({ point: nextBall, edge: nextEdge, mode: 'closing' })
      setClosing(true)
      closeTimer.current = setTimeout(() => {
        setClosing(false)
        setBallTransition(undefined)
        client.setLayout({ expanded: false, ball: nextBall, ballEdge: nextEdge })
      }, 160)
    }

    /** Open from the ball, keeping its disc underneath while the window fades
     * in; the star is a separate persistent layer and never blinks. */
    const openFromBall = (point: Point): void => {
      if (transitionTimer.current !== undefined) clearTimeout(transitionTimer.current)
      setBallTransition({ point, edge: ballEdge, mode: 'opening' })
      client.setLayout({ expanded: true, ...(ballEdge === null ? {} : { dock: null }) })
      transitionTimer.current = setTimeout(() => {
        setBallTransition(undefined)
        transitionTimer.current = undefined
      }, 200)
    }

    // The ball is both the open button and its own draggable handle.
    const onBallPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.button !== 0) return
      event.preventDefault()
      const startX = event.clientX
      const startY = event.clientY
      const start = ballPoint
      let moved = false
      let final = start
      const move = (pointer: PointerEvent): void => {
        if (!moved && Math.hypot(pointer.clientX - startX, pointer.clientY - startY) < DRAG_THRESHOLD) return
        moved = true
        final = clampBall({ x: start.x + pointer.clientX - startX, y: start.y + pointer.clientY - startY }, viewport.width, viewport.height, viewport.controls)
        setBallDrag(final)
      }
      const up = (): void => {
        if (!moved) {
          setBallDrag(undefined)
          openFromBall(start)
          return
        }
        const edge = nearestBallEdge(final, viewport.width, viewport.height, viewport.controls)
        const snapped = positionAtBallEdge(final, edge, viewport.width, viewport.height, viewport.controls)
        setBallDrag(undefined)
        // A moved ball is the new anchor for the window; drop any old window
        // position so the next open puts the collapse button under the ball.
        client.setLayout({ ball: snapped, ballEdge: edge, dock: null })
      }
      gestures.start(event, { move, end: up, cancel: () => setBallDrag(undefined) })
    }

    const onBallKey = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        openFromBall(ballPoint)
        return
      }
      const edgeByKey: Partial<Record<string, BallEdge>> = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'top',
        ArrowDown: 'bottom',
      }
      const edge = edgeByKey[event.key]
      if (edge === undefined) return
      event.preventDefault()
      if (event.shiftKey) {
        const snapped = positionAtBallEdge(ballPoint, edge, viewport.width, viewport.height, viewport.controls)
        client.setLayout({ ball: snapped, ballEdge: edge, dock: null })
        setAnnouncement(t('announce.ballSnapped', { edge: t(EDGE_KEY[edge]) }))
        return
      }
      const dx = event.key === 'ArrowLeft' ? -BALL_KEY_STEP : event.key === 'ArrowRight' ? BALL_KEY_STEP : 0
      const dy = event.key === 'ArrowUp' ? -BALL_KEY_STEP : event.key === 'ArrowDown' ? BALL_KEY_STEP : 0
      const nudged = clampBall({ x: ballPoint.x + dx, y: ballPoint.y + dy }, viewport.width, viewport.height, viewport.controls)
      client.setLayout({ ball: nudged, ballEdge: null, dock: null })
      setAnnouncement(t('announce.ballMoved', { x: nudged.x, y: nudged.y }))
    }

    // Move the whole window from a pointer that started at (startX, startY).
    // Shared by the header and the long-press gesture on the star button.
    const dockMove = (startX: number, startY: number) => {
      const start = dockPoint
      const width = dockWidth
      const boxHeight = asideRef.current?.getBoundingClientRect().height ?? MIN_DOCK_HEIGHT
      const height = clamp(Math.round(boxHeight), BALL_SIZE, Math.max(BALL_SIZE, viewport.height - dockMargin * 2))
      let moved = false
      let final = start
      const move = (pointer: PointerEvent): void => {
        if (!moved && Math.hypot(pointer.clientX - startX, pointer.clientY - startY) < DRAG_THRESHOLD) return
        if (!moved) {
          moved = true
          setDragHeight(height)
          // Detaching a top-edge dock must keep the width that fitted beside
          // the window buttons, rather than restoring the wider saved request.
          setDragWidth(width)
        }
        final = clampDock({ x: start.x + pointer.clientX - startX, y: start.y + pointer.clientY - startY }, width, viewport, height, dockMargin)
        setDockDrag(final)
      }
      const cancel = (): void => {
        setDockDrag(undefined)
        setDragHeight(undefined)
        setDragWidth(undefined)
      }
      const end = (): void => {
        cancel()
        if (!moved) return
        client.setLayout({ dock: final, dockHeight: height, width })
      }
      return { move, end, cancel }
    }

    // Header drag: move the window anywhere in the viewport, and freeze its
    // current height so moving it down does not squeeze it against the floor.
    const onHeadPointerDown = (event: ReactPointerEvent<HTMLElement>): void => {
      if (event.button !== 0) return
      const target = event.target as HTMLElement
      if (target.closest('button') !== null || target.closest('.dshpad-dock-menu-wrap') !== null) return
      event.preventDefault()
      gestures.start(event, dockMove(event.clientX, event.clientY))
    }

    // A short press on the star collapses; holding it and moving drags the
    // window. Both gestures share the same 28px control.
    const onCollapsePointerDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
      if (event.button !== 0) return
      event.stopPropagation()
      gestures.cancel()
      clearSuppressedClick()
      const startX = event.clientX
      const startY = event.clientY
      const movement = dockMove(startX, startY)
      let held = false
      let moved = false
      const holdTimer = setTimeout(() => { held = true }, 260)
      gestures.start(event, {
        move: pointer => {
          const distance = Math.hypot(pointer.clientX - startX, pointer.clientY - startY)
          if (!moved && distance < (held ? DRAG_THRESHOLD : 8)) return
          moved = true
          movement.move(pointer)
        },
        end: () => {
          clearTimeout(holdTimer)
          movement.end()
          if (!moved) return // A stationary long hold remains an ordinary click.
          suppressCollapseClick.current = true
          clickTimer.current = setTimeout(clearSuppressedClick, 500)
        },
        cancel: () => {
          clearTimeout(holdTimer)
          movement.cancel()
          // A lost capture must not turn an abandoned drag into a collapse click.
          suppressCollapseClick.current = true
          clickTimer.current = setTimeout(clearSuppressedClick, 500)
        },
      })
    }
    const onCollapseClick = (): void => {
      if (suppressCollapseClick.current) {
        suppressCollapseClick.current = false
        return
      }
      collapse()
    }

    // Left edge: width, with the right edge staying put.
    const onResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.button !== 0) return
      event.preventDefault()
      event.stopPropagation()
      const startX = event.clientX
      const startWidth = dockWidth
      const right = dockPoint.x + startWidth
      const maxWidth = Math.max(BALL_SIZE, Math.min(MAX_WIDTH, right - dockMargin))
      const minWidth = Math.min(MIN_WIDTH, maxWidth)
      let moved = false
      let finalWidth = startWidth
      let finalPoint = dockPoint
      const move = (pointer: PointerEvent): void => {
        if (!moved && Math.abs(pointer.clientX - startX) < DRAG_THRESHOLD) return
        moved = true
        finalWidth = Math.round(clamp(startWidth + (startX - pointer.clientX), minWidth, maxWidth))
        finalPoint = clampDock({ x: Math.round(right - finalWidth), y: dockPoint.y }, finalWidth, viewport, savedHeight ?? maxHeight, dockMargin)
        setDragWidth(finalWidth)
        setDockDrag(finalPoint)
      }
      const cancel = (): void => {
        setDragWidth(undefined)
        setDockDrag(undefined)
      }
      gestures.start(event, {
        move,
        end: () => {
          cancel()
          if (!moved) return
          client.setLayout({ width: finalWidth, dock: finalPoint })
        },
        cancel,
      })
    }

    // Top edge: change height from above while the bottom edge stays put.
    const onTopEdgePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.button !== 0) return
      event.preventDefault()
      const startY = event.clientY
      const boxHeight = asideRef.current?.getBoundingClientRect().height ?? savedHeight ?? MIN_DOCK_HEIGHT
      const bottom = Math.min(dockPoint.y + boxHeight, viewport.height - dockMargin)
      const startTop = dockPoint.y
      const minTop = dockSafeTop(dockPoint.x, dockWidth, viewport, dockMargin)
      const maxTop = Math.max(minTop, bottom - Math.min(MIN_DOCK_HEIGHT, boxHeight))
      let moved = false
      let finalHeight = bottom - startTop
      let finalPoint = dockPoint
      const move = (pointer: PointerEvent): void => {
        if (!moved && Math.abs(pointer.clientY - startY) < DRAG_THRESHOLD) return
        moved = true
        const nextTop = Math.round(clamp(startTop + pointer.clientY - startY, minTop, maxTop))
        finalHeight = Math.round(bottom - nextTop)
        finalPoint = { x: dockPoint.x, y: nextTop }
        setDragWidth(dockWidth)
        setDragHeight(finalHeight)
        setDockDrag(finalPoint)
      }
      const cancel = (): void => {
        setDragHeight(undefined)
        setDragWidth(undefined)
        setDockDrag(undefined)
      }
      gestures.start(event, {
        move,
        end: () => {
          cancel()
          if (!moved) return
          client.setLayout({ dockHeight: finalHeight, dock: finalPoint, width: dockWidth })
        },
        cancel,
      })
    }

    // Bottom edge: grow or shrink the window downwards from a fixed top.
    const onBottomEdgePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.button !== 0) return
      event.preventDefault()
      const startY = event.clientY
      const startHeight = asideRef.current?.getBoundingClientRect().height ?? savedHeight ?? MIN_DOCK_HEIGHT
      const maxHeight = Math.max(BALL_SIZE, viewport.height - dockPoint.y - dockMargin)
      let moved = false
      let finalHeight = startHeight
      let finalPoint = dockPoint
      const move = (pointer: PointerEvent): void => {
        if (!moved && Math.abs(pointer.clientY - startY) < DRAG_THRESHOLD) return
        moved = true
        finalHeight = Math.round(clamp(startHeight + pointer.clientY - startY, Math.min(MIN_DOCK_HEIGHT, maxHeight), maxHeight))
        finalPoint = clampDock(dockPoint, dockWidth, viewport, finalHeight, dockMargin)
        setDragWidth(dockWidth)
        setDragHeight(finalHeight)
        setDockDrag(finalPoint)
      }
      const cancel = (): void => {
        setDragHeight(undefined)
        setDragWidth(undefined)
        setDockDrag(undefined)
      }
      gestures.start(event, {
        move,
        end: () => {
          cancel()
          if (!moved) return
          client.setLayout({ dockHeight: finalHeight, dock: finalPoint, width: dockWidth })
        },
        cancel,
      })
    }

    const currentDockHeight = Math.round(renderedHeight ?? asideRef.current?.getBoundingClientRect().height ?? openHeight)
    const maxResizeWidth = Math.max(BALL_SIZE, Math.min(MAX_WIDTH, widthLimit))
    const minResizeWidth = Math.min(MIN_WIDTH, maxResizeWidth)
    const maxBottomHeight = Math.max(BALL_SIZE, viewport.height - dockPoint.y - dockMargin)
    const minBottomHeight = Math.min(MIN_DOCK_HEIGHT, maxBottomHeight)
    const topMinY = dockSafeTop(dockPoint.x, dockWidth, viewport, dockMargin)
    const dockBottomY = Math.min(dockPoint.y + currentDockHeight, viewport.height - dockMargin)
    const maxTopHeight = Math.max(BALL_SIZE, Math.round(dockBottomY - topMinY))
    const minTopHeight = Math.min(MIN_DOCK_HEIGHT, maxTopHeight)

    const resizeDockWidth = (nextWidth: number): void => {
      const clamped = Math.round(clamp(nextWidth, minResizeWidth, maxResizeWidth))
      const right = dockPoint.x + dockWidth
      const nextPoint = clampDock({ x: Math.round(right - clamped), y: dockPoint.y }, clamped, viewport, savedHeight ?? maxHeight, dockMargin)
      client.setLayout({ width: clamped, dock: nextPoint })
      setAnnouncement(t('announce.dockWidth', { value: clamped }))
    }

    const resizeDockTopHeight = (nextHeight: number): void => {
      const clamped = Math.round(clamp(nextHeight, minTopHeight, maxTopHeight))
      const nextTop = Math.round(clamp(dockBottomY - clamped, topMinY, Math.max(topMinY, dockBottomY - minTopHeight)))
      const finalHeight = Math.round(dockBottomY - nextTop)
      client.setLayout({ dockHeight: finalHeight, dock: { x: dockPoint.x, y: nextTop }, width: dockWidth })
      setAnnouncement(t('announce.dockHeight', { value: finalHeight }))
    }

    const resizeDockBottomHeight = (nextHeight: number): void => {
      const clamped = Math.round(clamp(nextHeight, minBottomHeight, maxBottomHeight))
      const nextPoint = clampDock(dockPoint, dockWidth, viewport, clamped, dockMargin)
      client.setLayout({ dockHeight: clamped, dock: nextPoint, width: dockWidth })
      setAnnouncement(t('announce.dockHeight', { value: clamped }))
    }

    const resetDockHeight = (): void => {
      setDragHeight(undefined)
      client.setDockHeight(undefined)
      setAnnouncement(t('announce.dockHeightAuto'))
    }

    const moveDockBy = (dx: number, dy: number): void => {
      const height = clamp(currentDockHeight, BALL_SIZE, Math.max(BALL_SIZE, viewport.height - dockMargin * 2))
      const next = clampDock({ x: dockPoint.x + dx, y: dockPoint.y + dy }, dockWidth, viewport, height, dockMargin)
      client.setLayout({ dock: next, dockHeight: savedHeight ?? height, width: dockWidth })
      setAnnouncement(t('announce.dockMoved', { x: next.x, y: next.y }))
    }

    const snapDockToEdge = (edge: BallEdge): void => {
      const edgeBall = positionAtBallEdge(ballPoint, edge, viewport.width, viewport.height, viewport.controls)
      const target: Point = edge === 'left'
        ? { x: dockMargin, y: dockPoint.y }
        : edge === 'right'
          ? { x: viewport.width - dockWidth - dockMargin, y: dockPoint.y }
          : edge === 'top'
            ? { x: dockPoint.x, y: dockSafeTop(dockPoint.x, dockWidth, viewport, dockMargin) }
            : { x: dockPoint.x, y: viewport.height - currentDockHeight - dockMargin }
      const snappedDock = clampDock(target, dockWidth, viewport, savedHeight ?? currentDockHeight, dockMargin)
      client.setLayout({ ball: edgeBall, ballEdge: edge, dock: snappedDock, width: dockWidth })
      setAnnouncement(t('announce.dockSnapped', { edge: t(EDGE_KEY[edge]) }))
    }

    const equalizeColumns = (): void => {
      const latestTree = currentTree()
      if (latestTree === null) return
      commitTree(equalizeSplits(latestTree))
      setAnnouncement(t('announce.splitEqualized'))
    }

    const resetDockLayout = (): void => {
      const resetBall = viewportReady ? defaultBall(viewport.width, viewport.height) : { x: BALL_MARGIN, y: BALL_MARGIN }
      const resetEdge = viewportReady ? nearestBallEdge(resetBall, viewport.width, viewport.height, viewport.controls) : null
      const ids = snap.panels.map(panel => panel.id)
      const flatTree = makeSplit('col', ids.map(leaf))
      setDragHeight(undefined)
      setDragWidth(undefined)
      setDockDrag(undefined)
      client.setLayout({
        width: DEFAULT_WIDTH,
        dockHeight: undefined,
        dock: null,
        ball: resetBall,
        ballEdge: resetEdge,
        heights: {},
        tree: flatTree,
      })
      setTree(flatTree)
      setAnnouncement(t('announce.layoutReset'))
    }

    const orderedIds = useMemo(() => leafIds(tree), [tree])

    const cardMenuActions = (panelId: string, title: string, folded: boolean): readonly PanelCardMenuAction[] => {
      const pos = orderedIds.indexOf(panelId)
      const prevId = pos > 0 ? orderedIds[pos - 1] : undefined
      const nextId = pos >= 0 && pos < orderedIds.length - 1 ? orderedIds[pos + 1] : undefined
      const adjacentId = nextId ?? prevId
      const savedPanelHeight = client.panelHeight(panelId)
      const measuredPanelHeight = (): number => {
        if (savedPanelHeight !== undefined) return savedPanelHeight
        const frame = rootRef.current?.querySelector<HTMLElement>(`[data-panel-id="${panelId}"] iframe`)
        const h = frame?.getBoundingClientRect().height
        return h !== undefined && Number.isFinite(h) && h > 0 ? Math.round(h) : 200
      }
      const updatePanelHeight = (next: number | undefined): void => {
        client.setPanelHeight(panelId, next)
        setAnnouncement(next === undefined
          ? t('announce.panelHeightAuto', { title })
          : t('announce.panelHeight', { title, value: clampPanelHeight(next) }))
      }
      return [
        {
          id: 'move-up',
          label: t('card.moveUp'),
          icon: 'up',
          disabled: prevId === undefined,
          run: () => {
            const latestTree = currentTree()
            if (latestTree === null || prevId === undefined) return
            commitTree(dropOnLeaf(latestTree, panelId, prevId, 'top'))
            setAnnouncement(t('announce.cardMovedUp', { title }))
          },
        },
        {
          id: 'move-down',
          label: t('card.moveDown'),
          icon: 'down',
          disabled: nextId === undefined,
          run: () => {
            const latestTree = currentTree()
            if (latestTree === null || nextId === undefined) return
            commitTree(dropOnLeaf(latestTree, panelId, nextId, 'bottom'))
            setAnnouncement(t('announce.cardMovedDown', { title }))
          },
        },
        {
          id: 'split-left',
          label: t('card.splitLeft'),
          icon: 'left',
          disabled: adjacentId === undefined,
          run: () => {
            const latestTree = currentTree()
            if (latestTree === null || adjacentId === undefined) return
            commitTree(dropOnLeaf(latestTree, panelId, adjacentId, 'left'))
            setAnnouncement(t('announce.cardSplitLeft', { title }))
          },
        },
        {
          id: 'split-right',
          label: t('card.splitRight'),
          icon: 'right',
          disabled: adjacentId === undefined,
          run: () => {
            const latestTree = currentTree()
            if (latestTree === null || adjacentId === undefined) return
            commitTree(dropOnLeaf(latestTree, panelId, adjacentId, 'right'))
            setAnnouncement(t('announce.cardSplitRight', { title }))
          },
        },
        {
          id: 'swap',
          label: t('card.swap'),
          icon: 'swap',
          disabled: adjacentId === undefined,
          run: () => {
            const latestTree = currentTree()
            if (latestTree === null || adjacentId === undefined) return
            commitTree(swapLeaves(latestTree, panelId, adjacentId))
            setAnnouncement(t('announce.cardSwapped', { title }))
          },
        },
        {
          id: 'move-bottom',
          label: t('card.moveBottom'),
          icon: 'bottom',
          disabled: orderedIds.length < 2,
          run: () => {
            const latestTree = currentTree()
            if (latestTree === null) return
            commitTree(moveToRoot(latestTree, panelId))
            setAnnouncement(t('announce.cardMovedBottom', { title }))
          },
        },
        {
          id: 'taller',
          label: t('card.taller'),
          icon: 'taller',
          disabled: folded || (savedPanelHeight !== undefined && savedPanelHeight >= MAX_PANEL_HEIGHT),
          run: () => updatePanelHeight(clampPanelHeight(measuredPanelHeight() + PANEL_HEIGHT_STEP)),
        },
        {
          id: 'shorter',
          label: t('card.shorter'),
          icon: 'shorter',
          disabled: folded || (savedPanelHeight !== undefined && savedPanelHeight <= MIN_PANEL_HEIGHT),
          run: () => updatePanelHeight(clampPanelHeight(measuredPanelHeight() - PANEL_HEIGHT_STEP)),
        },
        {
          id: 'auto-height',
          label: t('card.autoHeight'),
          icon: 'auto',
          disabled: savedPanelHeight === undefined,
          run: () => updatePanelHeight(undefined),
        },
      ]
    }

    const renderNode = (node: LayoutNode, path: readonly number[]): ReactNode => {
      if (node.kind === 'leaf') {
        const view = panelsById.get(node.id)
        if (view === undefined) return null
        return (
          <RenderBoundary key={node.id} resetKey={view.version} title={view.definition.title} t={t}>
          <PanelCard
            view={view}
            client={client}
            theme={theme}
            lang={lang}
            t={t}
            clockActive={pageVisible}
            fresh={snap.fresh === view.id}
            dragging={drag?.id === view.id}
            dropTarget={drag?.target === view.id}
            dropZone={drag?.target === view.id ? drag.zone : undefined}
            height={client.panelHeight(view.id)}
            onHeightChange={next => {
              client.setPanelHeight(view.id, next)
              setAnnouncement(next === undefined
                ? t('announce.panelHeightAuto', { title: view.definition.title })
                : t('announce.panelHeight', { title: view.definition.title, value: clampPanelHeight(next) }))
            }}
            onAsk={(text, submit) => { ask(text, submit) }}
            onExpand={() => setFocusedId(view.id)}
            onDragStart={event => startCardDrag(view.id, event)}
            menuActions={cardMenuActions(view.id, view.definition.title, view.collapsed)}
          />
          </RenderBoundary>
        )
      }
      const pathKey = path.join('.') || 'root'
      if (node.dir === 'col') {
        return (
          <div className="dshpad-split is-col" key={pathKey}>
            {node.children.map((child, index) => (
              <div className="dshpad-pane" key={`${pathKey}.${index}`}>
                {renderNode(child, [...path, index])}
              </div>
            ))}
          </div>
        )
      }
      const rowWeights = normalizedWeights(node)
      return (
        <div className="dshpad-split is-row" key={pathKey} style={{ gridTemplateColumns: rowTemplate(node, SPLITTER_W) }}>
          {node.children.map((child, index) => {
            const boundary = index - 1
            const pairWeight = boundary >= 0 ? (rowWeights[boundary] ?? 1) + (rowWeights[boundary + 1] ?? 1) : 2
            const leftPct = boundary >= 0 ? Math.round(((rowWeights[boundary] ?? 1) / pairWeight) * 100) : 50
            return (
              <Fragment key={`${pathKey}.${index}`}>
                {index > 0
                  ? (
                    <div
                      {...resizableSeparatorProps({
                        className: 'dshpad-splitter',
                        orientation: 'vertical',
                        label: t('dock.splitLabel'),
                        title: t('dock.split'),
                        value: leftPct,
                        min: SPLIT_MIN_PCT,
                        max: SPLIT_MAX_PCT,
                        valueText: t('separator.percent', { value: leftPct }),
                        step: SPLIT_PCT_STEP,
                        largeStep: SPLIT_PCT_LARGE_STEP,
                        onChange: nextPct => {
                          const clampedPct = clamp(nextPct, SPLIT_MIN_PCT, SPLIT_MAX_PCT)
                          const leftWeight = (clampedPct / 100) * pairWeight
                          const nextWeights = rowWeights.map((w, i) => i === boundary
                            ? leftWeight
                            : i === boundary + 1
                              ? pairWeight - leftWeight
                              : w)
                          const latestTree = currentTree()
                          if (latestTree !== null) commitTree(withWeightsAtPath(latestTree, path, nextWeights))
                          setAnnouncement(t('announce.splitResized', { value: clampedPct }))
                        },
                        onReset: () => {
                          const latestTree = currentTree()
                          if (latestTree !== null) commitTree(withWeightsAtPath(latestTree, path, node.children.map(() => 1)))
                          setAnnouncement(t('announce.splitEqualized'))
                        },
                        onPointerDown: event => startSplit(path, boundary, event),
                        onDoubleClick: () => {
                          const latestTree = currentTree()
                          if (latestTree !== null) commitTree(withWeightsAtPath(latestTree, path, node.children.map(() => 1)))
                          setAnnouncement(t('announce.splitEqualized'))
                        },
                      })}
                    />
                    )
                  : null}
                <div className="dshpad-pane">{renderNode(child, [...path, index])}</div>
              </Fragment>
            )
          })}
        </div>
      )
    }

    const liveRegion = (
      <div className="dshpad-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    )

    if (!snap.layout.expanded) {
      return (
        <div className="dshpad-root" data-mode={theme.mode} ref={rootRef}>
          <div
            id="dshpad-ball"
            className={`dshpad-ball${ballDrag !== undefined ? ' is-dragging' : ''}${ballEdge === null ? '' : ` is-edge is-${ballEdge}`}`}
            data-edge={ballEdge ?? undefined}
            style={{ left: ballPoint.x, top: ballPoint.y }}
            role="button"
            tabIndex={0}
            title={attention ? t('capsule.attention') : `${t('dock.open')} · ${t('dock.ballHint')}`}
            aria-label={t('dock.open')}
            onPointerDown={onBallPointerDown}
            onKeyDown={onBallKey}
          >
            <BallDisc edge={ballEdge} />
          </div>
          {starAnchor}
          {ballDrag !== undefined ? <div className="dshpad-drag-shield" aria-hidden="true" /> : null}
          {liveRegion}
        </div>
      )
    }

    const collapseControl = (
      <button type="button" className="dshpad-collapse" title={`${t('dock.collapse')} · ${t('dock.holdDrag')}`} aria-label={t('dock.collapse')}
        disabled={closing}
        onClick={onCollapseClick}
        onPointerDown={onCollapsePointerDown}
        onContextMenu={event => event.preventDefault()}>
        <svg className="dshpad-collapse-star" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false">
          <path d={STAR_PATH} />
        </svg>
      </button>
    )
    const examples: PadKey[] = ['empty.example1', 'empty.example2', 'empty.example3']
    const dragView = drag === undefined ? undefined : panelsById.get(drag.id)
    const dropHint = drag === undefined
      ? undefined
      : drag.target !== undefined && drag.zone !== undefined
        ? t(DROP_LABEL[drag.zone])
        : drag.blank
          ? t(DROP_LABEL.root)
          : t(DROP_LABEL.hint)
    const focusOverlay = focusedView
      ? (
        <div className="dshpad-focus" role="dialog" aria-modal="true" aria-label={focusedView.definition.title}
          onClick={event => { if (event.target === event.currentTarget) setFocusedId(undefined) }}>
          <div className="dshpad-focus-panel" ref={focusPanelRef} tabIndex={-1}>
            <header className="dshpad-focus-head">
              {focusedView.definition.icon ? <span className="dshpad-card-icon">{focusedView.definition.icon}</span> : null}
              <span className="dshpad-focus-title">{focusedView.definition.title}</span>
              <button type="button" className="dshpad-icon-btn" aria-label={t('card.close')} title={t('card.close')}
                onClick={() => setFocusedId(undefined)}>
                {Icon.close}
              </button>
            </header>
            <RenderBoundary resetKey={focusedView.version} title={focusedView.definition.title} t={t}>
            {awaitingFirstData(focusedView.definition, focusedView.data)
              ? <p className="dshpad-card-note">{t('card.firstData')}</p>
              : (
                <PanelFrame
                  view={focusedView}
                  histories={() => client.historiesOf(focusedView.id) as Record<string, readonly HistoryPoint[]>}
                  theme={theme}
                  lang={lang}
                  onRefresh={() => void client.act({ op: 'refresh', panelId: focusedView.id })}
                  onAsk={text => { ask(text, false) }}
                  onRun={(prompt, system, signal) => client.run(focusedView.id, prompt, system, signal)}
                  onScriptError={setFocusedScriptError}
                  onEscape={() => setFocusedId(undefined)}
                  resizeLabel={t('card.resize')}
                  resizable={false}
                />
                )}
            {focusedScriptError ? <p className="dshpad-card-note is-alert">{focusedScriptError.split('\n')[0]}</p> : null}
            </RenderBoundary>
          </div>
        </div>
        )
      : null
    let portalFocus: ReactNode = focusOverlay
    if (focusOverlay && typeof document !== 'undefined' && document.body) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const reactDom = require('react-dom') as { createPortal?: (node: ReactNode, container: Element) => ReactNode } | undefined
        if (typeof reactDom?.createPortal === 'function') {
          portalFocus = reactDom.createPortal(focusOverlay, document.body)
        }
      } catch {
        // Fall back to inline rendering when react-dom is unavailable.
      }
    }
    const dockHeightValueText = savedHeight === undefined
      ? t('separator.autoPx', { value: currentDockHeight })
      : t('separator.px', { value: currentDockHeight })
    const runDockMenu = (action: () => void): void => {
      setLayoutMenuOpen(false)
      action()
    }
    const canEqualize = hasRowSplit(tree)
    return (
      <div className="dshpad-root" data-mode={theme.mode} ref={rootRef}>
        <aside ref={asideRef} className={`dshpad-dock${dockWidth < 160 ? ' is-narrow' : ''}${dockDrag !== undefined ? ' is-moving' : ''}${closing ? ' is-closing' : ''}`}
          style={dockStyle} aria-label={t('dock.title')}>
          <div
            {...resizableSeparatorProps({
              className: 'dshpad-dock-edge is-top',
              orientation: 'horizontal',
              label: t('dock.resizeTopLabel'),
              title: t('dock.resizeHeight'),
              value: currentDockHeight,
              min: minTopHeight,
              max: maxTopHeight,
              valueText: dockHeightValueText,
              step: SEPARATOR_PX_STEP,
              largeStep: SEPARATOR_PX_LARGE_STEP,
              invertKeys: true,
              onChange: resizeDockTopHeight,
              onReset: resetDockHeight,
              onPointerDown: onTopEdgePointerDown,
              onDoubleClick: resetDockHeight,
            })}
          />
          <div
            {...resizableSeparatorProps({
              className: 'dshpad-resize',
              orientation: 'vertical',
              label: t('dock.resizeWidthLabel'),
              title: t('dock.resize'),
              value: Math.round(dockWidth),
              min: minResizeWidth,
              max: maxResizeWidth,
              valueText: t('separator.px', { value: Math.round(dockWidth) }),
              step: SEPARATOR_PX_STEP,
              largeStep: SEPARATOR_PX_LARGE_STEP,
              invertKeys: true,
              onChange: resizeDockWidth,
              onReset: () => resizeDockWidth(DEFAULT_WIDTH),
              onPointerDown: onResizePointerDown,
              onDoubleClick: () => resizeDockWidth(DEFAULT_WIDTH),
            })}
          />
          <header className="dshpad-dock-head" title={t('dock.move')} onPointerDown={onHeadPointerDown}>
            <span className="dshpad-grip" aria-hidden="true" />
            <span className="dshpad-spacer" />
            <div className="dshpad-dock-menu-wrap" ref={layoutMenuRef}>
              <button type="button" className={`dshpad-icon-btn dshpad-layout-btn${layoutMenuOpen ? ' is-active' : ''}`}
                title={t('dock.layoutMenu')} aria-label={t('dock.layoutMenu')}
                aria-haspopup="menu" aria-expanded={layoutMenuOpen}
                onClick={() => setLayoutMenuOpen(open => !open)}>
                {Icon.layout}
              </button>
              {layoutMenuOpen
                ? (
                  <div className="dshpad-menu dshpad-dock-menu" role="menu" aria-label={t('dock.layoutMenu')}>
                    <div className="dshpad-menu-section" role="presentation">{t('dock.layoutMoveGroup')}</div>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => moveDockBy(-DOCK_MOVE_STEP, 0))}>{t('dock.moveLeft')}</button>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => moveDockBy(DOCK_MOVE_STEP, 0))}>{t('dock.moveRight')}</button>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => moveDockBy(0, -DOCK_MOVE_STEP))}>{t('dock.moveUp')}</button>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => moveDockBy(0, DOCK_MOVE_STEP))}>{t('dock.moveDown')}</button>
                    <hr />
                    <div className="dshpad-menu-section" role="presentation">{t('dock.layoutSnapGroup')}</div>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => snapDockToEdge('left'))}>{t('dock.snapLeft')}</button>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => snapDockToEdge('right'))}>{t('dock.snapRight')}</button>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => snapDockToEdge('top'))}>{t('dock.snapTop')}</button>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(() => snapDockToEdge('bottom'))}>{t('dock.snapBottom')}</button>
                    <hr />
                    <div className="dshpad-menu-section" role="presentation">{t('dock.layoutSizeGroup')}</div>
                    <button type="button" role="menuitem" disabled={Math.round(dockWidth) >= maxResizeWidth}
                      onClick={() => runDockMenu(() => resizeDockWidth(dockWidth + DOCK_SIZE_STEP))}>{t('dock.wider')}</button>
                    <button type="button" role="menuitem" disabled={Math.round(dockWidth) <= minResizeWidth}
                      onClick={() => runDockMenu(() => resizeDockWidth(dockWidth - DOCK_SIZE_STEP))}>{t('dock.narrower')}</button>
                    <button type="button" role="menuitem" disabled={currentDockHeight >= maxBottomHeight}
                      onClick={() => runDockMenu(() => resizeDockBottomHeight(currentDockHeight + DOCK_SIZE_STEP))}>{t('dock.taller')}</button>
                    <button type="button" role="menuitem" disabled={currentDockHeight <= minBottomHeight}
                      onClick={() => runDockMenu(() => resizeDockBottomHeight(currentDockHeight - DOCK_SIZE_STEP))}>{t('dock.shorter')}</button>
                    <button type="button" role="menuitem" disabled={savedHeight === undefined}
                      onClick={() => runDockMenu(resetDockHeight)}>{t('dock.autoHeight')}</button>
                    <hr />
                    <button type="button" role="menuitem" disabled={!canEqualize}
                      onClick={() => runDockMenu(equalizeColumns)}>{t('dock.equalize')}</button>
                    <button type="button" role="menuitem" onClick={() => runDockMenu(resetDockLayout)}>{t('dock.resetLayout')}</button>
                  </div>
                  )
                : null}
            </div>
            <button type="button" className="dshpad-icon-btn" title={t('dock.newPanel')} aria-label={t('dock.newPanel')}
              onClick={() => { ask(t('new.prefix'), false, true) }}>{Icon.plus}</button>
            <button type="button" className="dshpad-icon-btn" title={t('dock.refreshAll')} aria-label={t('dock.refreshAll')}
              disabled={snap.panels.length === 0}
              onClick={() => { for (const panel of snap.panels) void client.act({ op: 'refresh', panelId: panel.id }) }}>{Icon.refresh}</button>
            {update?.available === true
              ? (
                <button type="button" className="dshpad-icon-btn dshpad-update-btn"
                  title={t('update.tooltip')} aria-label={t('update.tooltip')}
                  onClick={() => setUpdateOpen(open => !open)}>
                  {Icon.download}
                </button>
                )
              : null}
            {collapseControl}
          </header>

          {updateOpen
            ? (
              <section className="dshpad-update" role="dialog" aria-label={t('update.title')}>
                <div className="dshpad-update-head">
                  <strong>{update?.available ? t('update.available') : t('update.title')}</strong>
                  <button type="button" className="dshpad-update-close" title={t('common.close')} aria-label={t('common.close')}
                    onClick={() => setUpdateOpen(false)}>{Icon.close}</button>
                </div>
                {update === undefined
                  ? <p className="dshpad-update-text">{t('update.unavailable')}</p>
                  : update.applied !== undefined
                    ? <p className="dshpad-update-text is-ok">{t('update.applied', { version: update.applied })}</p>
                    : update.reason === 'disabled'
                      ? <p className="dshpad-update-text">{t('update.disabled')}</p>
                      : update.reason === 'error'
                        ? <p className="dshpad-update-text is-error">{t('update.failed', { error: update.error ?? '' })}</p>
                        : update.available
                          ? (
                            <>
                              <p className="dshpad-update-text">
                                {t('update.current', { current: update.current })}
                                {update.latest === undefined ? '' : ` → ${t('update.latest', { latest: update.latest })}`}
                              </p>
                              {update.reason === 'source' ? <p className="dshpad-update-text">{t('update.source')}</p> : null}
                            </>
                            )
                          : <p className="dshpad-update-text">{t('update.upToDate', { version: update.current })}</p>}
                {updateError === undefined ? null : <p className="dshpad-update-text is-error">{updateError}</p>}
                <div className="dshpad-update-actions">
                  {update?.available === true && update.canApply
                    ? <button type="button" className="dshpad-update-primary" disabled={updateBusy} onClick={() => void applyUpdate()}>
                        {updateBusy ? t('update.applying') : t('update.apply')}
                      </button>
                    : (
                      <button type="button" className="dshpad-update-secondary" disabled={updateBusy} onClick={() => void checkUpdate(true)}>
                        {updateBusy ? t('update.checking') : t('update.check')}
                      </button>
                      )}
                  {update?.url === undefined
                    ? null
                    : <a className="dshpad-update-link" href={update.url} target="_blank" rel="noreferrer">{t('update.release')}</a>}
                  <button type="button" className="dshpad-update-secondary" onClick={() => setUpdateOpen(false)}>{t('update.later')}</button>
                </div>
              </section>
              )
            : null}

          {!snap.connected
            ? <p className="dshpad-banner" role="status">
                {snap.connectionError === undefined
                  ? t(snap.loaded ? 'dock.offline' : 'dock.connecting')
                  : t('dock.connectionFailed', { error: snap.connectionError })}
              </p>
            : null}
          {notice ? <p className="dshpad-banner">{notice}</p> : null}

          <div className="dshpad-list">
            {snap.loaded && snap.panels.length === 0
              ? (
                <div className="dshpad-empty">
                  <p className="dshpad-empty-title">{t('empty.title')}</p>
                  <p>{t('empty.body')}</p>
                  {examples.map(key => (
                    <button type="button" key={key} className="dshpad-example" onClick={() => ask(t(key), false)}>{t(key)}</button>
                  ))}
                </div>
                )
              : (
                <div className="dshpad-rows">
                  {tree === null ? null : renderNode(tree, [])}
                  {drag?.blank ? <div className="dshpad-root-drop">{t(DROP_LABEL.root)}</div> : null}
                </div>
                )}
          </div>

          <div
            {...resizableSeparatorProps({
              className: 'dshpad-dock-foot',
              orientation: 'horizontal',
              label: t('dock.resizeBottomLabel'),
              title: t('dock.resizeHeight'),
              value: currentDockHeight,
              min: minBottomHeight,
              max: maxBottomHeight,
              valueText: dockHeightValueText,
              step: SEPARATOR_PX_STEP,
              largeStep: SEPARATOR_PX_LARGE_STEP,
              onChange: resizeDockBottomHeight,
              onReset: resetDockHeight,
              onPointerDown: onBottomEdgePointerDown,
              onDoubleClick: resetDockHeight,
            })}
          />
        </aside>

        {ballTransition === undefined
          ? null
          : (
            <div
              className={`dshpad-ball-transition is-${ballTransition.mode}`}
              style={{ left: ballTransition.point.x, top: ballTransition.point.y }}
              aria-hidden="true"
            >
              <BallDisc edge={ballTransition.edge} />
            </div>
            )}
        {starAnchor}
        {dockDrag !== undefined ? <div className="dshpad-drag-shield" aria-hidden="true" /> : null}
        {dragHeight !== undefined && dockDrag === undefined ? <div className="dshpad-drag-shield" aria-hidden="true" /> : null}

        {splitDragging ? <div className="dshpad-drag-shield is-splitting" aria-hidden="true" /> : null}
        {drag !== undefined ? <div className="dshpad-drag-shield" ref={shieldRef} aria-hidden="true" /> : null}

        {drag !== undefined && dragView !== undefined
          ? (
            <div className="dshpad-drag-ghost" style={{ left: drag.x + 12, top: drag.y + 12 }}>
              {dragView.definition.icon ? <span>{dragView.definition.icon}</span> : null}
              <span className="dshpad-drag-name">{dragView.definition.title}</span>
              {dropHint === undefined ? null : <span className="dshpad-drag-hint">{dropHint}</span>}
            </div>
            )
          : null}

        {portalFocus}
        {liveRegion}
      </div>
    )
  }
}
