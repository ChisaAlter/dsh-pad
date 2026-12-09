/** Whale Isle's sidebar uses the active Pad client, not a second installation. */
import { Button, Input, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { composer } from './composer.ts'
import { PanelCard, type PanelCardProps } from './PanelCard.tsx'
import type { PadClient } from './pad-client.ts'
import { RenderBoundary } from './RenderBoundary.tsx'
import { readTheme, watchTheme, type ThemeSnapshot } from './theme.ts'

export interface WhalePanelProps {
  requestAdd?: number
  active?: boolean
  onDraftInserted?: () => void
}

interface DisplayPrefs { hidden: string[]; order: string[] }
const DISPLAY_KEY = 'dsh-whale:pad-display'

function readDisplay(): DisplayPrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(DISPLAY_KEY) ?? '{}') as Partial<DisplayPrefs> | null
    return {
      hidden: Array.isArray(saved?.hidden) ? saved.hidden : [],
      order: Array.isArray(saved?.order) ? saved.order : [],
    }
  } catch { return { hidden: [], order: [] } }
}

const SidebarCard = memo(function SidebarCard(props: PanelCardProps) {
  const { client, view, clockActive } = props
  useEffect(() => {
    if (clockActive && !view.collapsed) return client.watchPanel(view.id, 'embedded')
  }, [client, clockActive, view.id, view.collapsed])
  return <RenderBoundary t={props.t} resetKey={view.version} title={view.definition.title}><PanelCard {...props} /></RenderBoundary>
})

type SidebarActions = NonNullable<PanelCardProps['sidebarActions']>
interface SidebarCardCache {
  onHeightChange: (next: number | undefined) => void
  onExpand: () => void
  moveUp: () => void
  moveDown: () => void
  hide: () => void
  t?: PropsLocale<'dsh-pad'>['t']
  isFirst?: boolean
  isLast?: boolean
  actions?: SidebarActions
}

export function createWhalePanels(client: PadClient) {
  return function WhalePanels({ t, requestAdd = 0, active = true, onDraftInserted }: WhalePanelProps & PropsLocale<'dsh-pad'>) {
    const snap = useSyncExternalStore(client.subscribe, client.getSnapshot)
    const [prefs, setPrefs] = useState(readDisplay)
    const [heights, setHeights] = useState<Record<string, number>>({})
    const [add, setAdd] = useState(false)
    const [prompt, setPrompt] = useState('')
    const [notice, setNotice] = useState<'whale.filled' | 'whale.unavailable'>()
    const [theme, setTheme] = useState<ThemeSnapshot>({ mode: 'light', css: ':root{}' })
    const root = useRef<HTMLDivElement>(null)
    const lastRequestAdd = useRef(requestAdd)
    const lang = t('dock.title') === '面板' ? 'zh-CN' : 'en'

    useEffect(() => {
      client.setEmbeddedMode(active)
      return () => client.setEmbeddedMode(false)
    }, [active])
    useEffect(() => {
      if (requestAdd === lastRequestAdd.current) return
      lastRequestAdd.current = requestAdd
      if (requestAdd > 0 && active) {
        setNotice(undefined)
        setAdd(true)
      }
    }, [requestAdd, active])
    useEffect(() => {
      if (!active) {
        setAdd(false)
        setNotice(undefined)
      }
    }, [active])
    useEffect(() => {
      if (notice === undefined) return
      const timer = setTimeout(() => setNotice(undefined), 4000)
      return () => clearTimeout(timer)
    }, [notice])
    useEffect(() => {
      if (!active) return
      const update = () => {
        if (!root.current) return
        const next = readTheme(root.current)
        setTheme(previous => previous.css === next.css ? previous : next)
      }
      update()
      return watchTheme(update)
    }, [active])

    const orderIndex = useMemo(() => new Map(prefs.order.map((id, index) => [id, index])), [prefs.order])
    const visible = useMemo(
      () => snap.panels.filter(panel => !prefs.hidden.includes(panel.id)).sort((a, b) =>
        (orderIndex.get(a.id) ?? Infinity) - (orderIndex.get(b.id) ?? Infinity)),
      [snap.panels, prefs.hidden, orderIndex],
    )
    const panelIdsKey = useMemo(() => snap.panels.map(panel => panel.id).join('\u0000'), [snap.panels])
    const visibleRef = useRef(visible)
    visibleRef.current = visible
    const prefsRef = useRef(prefs)
    prefsRef.current = prefs
    const onDraftInsertedRef = useRef(onDraftInserted)
    onDraftInsertedRef.current = onDraftInserted
    const cardCacheRef = useRef(new Map<string, SidebarCardCache>())

    useEffect(() => {
      const activeIds = new Set(snap.panels.map(panel => panel.id))
      for (const id of cardCacheRef.current.keys()) {
        if (!activeIds.has(id)) cardCacheRef.current.delete(id)
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [panelIdsKey])

    const persist = useCallback((next: DisplayPrefs) => {
      try {
        localStorage.setItem(DISPLAY_KEY, JSON.stringify(next))
      } catch {
        // Storage full or unavailable: keep in-memory sidebar preferences.
      }
      setPrefs(next)
    }, [])
    const setLocalHeight = useCallback((panelId: string, next: number | undefined) => {
      setHeights(previous => {
        if (next === undefined) {
          if (!(panelId in previous)) return previous
          const copy = { ...previous }
          delete copy[panelId]
          return copy
        }
        return { ...previous, [panelId]: next }
      })
    }, [])
    const toggleLocalHeight = useCallback((panelId: string) => {
      setHeights(previous => {
        if (previous[panelId] === undefined) return { ...previous, [panelId]: 480 }
        const copy = { ...previous }
        delete copy[panelId]
        return copy
      })
    }, [])
    const moveById = useCallback((panelId: string, delta: -1 | 1) => {
      const order = visibleRef.current.map(view => view.id)
      const index = order.indexOf(panelId)
      if (index < 0) return
      const other = order[index + delta]
      if (other === undefined) return
      order[index + delta] = panelId
      order[index] = other
      persist({ ...prefsRef.current, order })
    }, [persist])
    const hideById = useCallback((panelId: string) => {
      const current = prefsRef.current
      if (current.hidden.includes(panelId)) return
      persist({ ...current, hidden: [...current.hidden, panelId] })
    }, [persist])
    const ask = useCallback((text: string): boolean => {
      const inserted = composer.insert(text) !== 'unavailable'
      setNotice(inserted ? 'whale.filled' : 'whale.unavailable')
      if (inserted) onDraftInsertedRef.current?.()
      return inserted
    }, [])
    const cardEntryFor = (panelId: string, isFirst: boolean, isLast: boolean): SidebarCardCache => {
      let entry = cardCacheRef.current.get(panelId)
      if (entry === undefined) {
        entry = {
          onHeightChange: next => setLocalHeight(panelId, next),
          onExpand: () => toggleLocalHeight(panelId),
          moveUp: () => moveById(panelId, -1),
          moveDown: () => moveById(panelId, 1),
          hide: () => hideById(panelId),
        }
        cardCacheRef.current.set(panelId, entry)
      }
      if (entry.actions === undefined || entry.t !== t || entry.isFirst !== isFirst || entry.isLast !== isLast) {
        entry.t = t
        entry.isFirst = isFirst
        entry.isLast = isLast
        entry.actions = [
          { label: t('card.moveUp'), icon: 'up', disabled: isFirst, run: entry.moveUp },
          { label: t('card.moveDown'), icon: 'down', disabled: isLast, run: entry.moveDown },
          { label: t('whale.hide'), icon: 'trash', run: entry.hide },
        ]
      }
      return entry
    }
    const showAdd = () => { setNotice(undefined); setAdd(true) }
    const status = notice && <p className="dshpad-whale-notice" role="status">{t(notice)}</p>

    return <div className="dshpad-root dshpad-whale-panels" data-mode={theme.mode} ref={root}>
      {!snap.connected && <p className="dshpad-whale-notice" role="status">{t(snap.loaded ? 'dock.offline' : 'dock.connecting')}</p>}
      {!(add && active) && status}
      {visible.map((view, index) => {
        const entry = cardEntryFor(view.id, index === 0, index === visible.length - 1)
        return <SidebarCard key={view.id} view={view} client={client} theme={theme}
          lang={lang} t={t} clockActive={active} fresh={snap.fresh === view.id} dragging={false} dropTarget={false}
          height={heights[view.id]} onHeightChange={entry.onHeightChange}
          onAsk={ask} onExpand={entry.onExpand}
          sidebarActions={entry.actions} />
      })}
      {snap.loaded && visible.length === 0 && <div className="dshpad-whale-empty">
        <Button variant="outline" onClick={showAdd}>{t('whale.add')}</Button>
      </div>}
      <Modal open={add && active} title={t('whale.addTitle')} closeLabel={t('whale.close')} onClose={() => setAdd(false)}>
        <div className="dshpad-whale-add">
          {snap.panels.filter(view => prefs.hidden.includes(view.id)).map(view => <Button key={view.id} variant="outline"
            onClick={() => { persist({ ...prefs, hidden: prefs.hidden.filter(id => id !== view.id) }); setAdd(false) }}>
            {t('whale.restore', { title: view.definition.title })}
          </Button>)}
          <Input aria-label={t('whale.prompt')} placeholder={t('whale.prompt')} value={prompt} onChange={e => setPrompt(e.target.value)} />
          <Button variant="primary" disabled={!prompt.trim()} onClick={() => {
            if (ask(t('new.prefix') + prompt.trim())) { setAdd(false); setPrompt('') }
          }}>{t('whale.draft')}</Button>
          {add && active && status}
        </div>
      </Modal>
    </div>
  }
}
