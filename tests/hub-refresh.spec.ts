import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DataHub, type Subscriber } from '../src/host/hub.ts'
import { PanelStore } from '../src/host/store.ts'
import type { StreamEvent } from '../src/shared/types.ts'

async function setup(): Promise<{ store: PanelStore, hub: DataHub, refreshRequests: string[] }> {
  const store = new PanelStore(join(await mkdtemp(join(tmpdir(), 'dsh-pad-refresh-')), 'panels.json'))
  const refreshRequests: string[] = []
  const hub = new DataHub(store, async () => undefined, panelId => { refreshRequests.push(panelId) })
  return { store, hub, refreshRequests }
}

/** Poll until `check` holds, so a fire-and-forget run can settle. */
async function waitFor(check: () => boolean, timeoutMs = 5000): Promise<void> {
  const started = Date.now()
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error('timed out waiting for the reading')
    await new Promise(resolve => setTimeout(resolve, 20))
  }
}

const command = (id: string) => ({ id, kind: 'command' as const, command: 'echo hi', parse: 'text' as const, intervalSec: 60 })

describe('refresh action', () => {
  it('runs a panel\'s sources immediately, with no approval step in the way', async () => {
    const { store, hub } = await setup()
    const panel = await store.create({ title: '负载', html: '', css: '', script: '', height: 'auto', sources: [command('load')] })
    expect(hub.views()[0]?.data.sources['load']).toBeUndefined()
    hub.refresh(panel.id)
    await waitFor(() => hub.views()[0]?.data.sources['load'] !== undefined)
    const reading = hub.views()[0]?.data.sources['load']
    expect(reading?.ok).toBe(true)
    expect(reading?.value).toBe('hi')
    hub.dispose()
  })

  it('asks for an agent refresh for a panel that has one', async () => {
    const { store, hub, refreshRequests } = await setup()
    const panel = await store.create({
      title: '余额',
      html: '',
      css: '',
      script: '',
      height: 'auto',
      sources: [],
      agent: { instruction: '查余额', everyMinutes: 60 },
    })
    hub.refresh(panel.id)
    expect(refreshRequests).toEqual([panel.id])
    hub.dispose()
  })

  it('emits incremental single-source patches and agent-only patches while keeping full snapshots', async () => {
    const { store, hub } = await setup()
    const panel = await store.create(
      {
        title: 'Multi',
        html: '',
        css: '',
        script: '',
        height: 'auto',
        sources: [command('fast'), command('slow')],
        agent: { instruction: 'summary', everyMinutes: 60 },
      },
      { summary: 'initial' },
    )
    const events: StreamEvent[] = []
    const subscriber: Subscriber = { watch: new Set([panel.id]), send: event => events.push(event) }
    const unsubscribe = hub.subscribe(subscriber)

    // Refresh runs both sources; each emits a single-source patch without agent data.
    hub.refresh(panel.id)
    await waitFor(() => events.filter(e => e.type === 'data').length >= 2)
    const sourcePatches = events.filter(e => e.type === 'data')
    expect(sourcePatches).toHaveLength(2)
    const patchedIds = sourcePatches.map(event => {
      expect(event.type).toBe('data')
      if (event.type !== 'data') throw new Error('expected data event')
      expect(event.patch).toBe(true)
      expect('agent' in event.data).toBe(false)
      const ids = Object.keys(event.data.sources)
      expect(ids).toHaveLength(1)
      return ids[0]
    })
    expect(patchedIds.sort()).toEqual(['fast', 'slow'])

    // pushData emits an agent-only patch without resending source readings.
    events.length = 0
    await store.setAgentData(panel.id, { summary: 'updated' })
    hub.pushData(panel.id)
    expect(events).toHaveLength(1)
    const agentPatch = events[0]!
    expect(agentPatch.type).toBe('data')
    if (agentPatch.type === 'data') {
      expect(agentPatch.patch).toBe(true)
      expect(agentPatch.data.sources).toEqual({})
      expect(agentPatch.data.agent?.value).toEqual({ summary: 'updated' })
    }

    // Full snapshots still contain all sources and agentData.
    const snapshot = hub.views()[0]!
    expect(Object.keys(snapshot.data.sources).sort()).toEqual(['fast', 'slow'])
    expect(snapshot.data.agent?.value).toEqual({ summary: 'updated' })

    unsubscribe()
    hub.dispose()
  })
})
