import { describe, expect, it, vi } from 'vitest'
import { HistorySync } from '../src/client/history-sync.ts'

const point = (n: number) => ({ at: `2026-10-23T12:00:${String(n).padStart(2, '0')}.000Z`, value: n })

describe('incremental iframe history transfer', () => {
  it('does not resend a history snapshot embedded in the frame', () => {
    const sync = new HistorySync()
    const histories = { a: [point(1), point(2)] }
    sync.reset(histories)
    expect(sync.delta(histories)).toEqual({})
  })

  it('transfers only new points and preserves sources that did not change', () => {
    const sync = new HistorySync()
    sync.reset({ a: [point(1)], b: [point(2)] })
    expect(sync.delta({ a: [point(1), point(3), point(4)], b: [point(2)] })).toEqual({ a: [point(3), point(4)] })
    expect(sync.delta({ a: [point(1), point(3), point(4)], b: [point(2)] })).toEqual({})
  })

  it('sends backfilled points even when the latest timestamp is unchanged', () => {
    const sync = new HistorySync()
    sync.reset({ a: [point(1), point(3)] })
    expect(sync.delta({ a: [point(1), point(2), point(3)] })).toEqual({ a: [point(2)] })
    expect(sync.delta({ a: [point(1), point(2), point(3)] })).toEqual({})
  })

  it('sends a replacement value with the same timestamp only once', () => {
    const sync = new HistorySync()
    sync.reset({ a: [point(1)] })
    const changed = { a: [{ ...point(1), value: 9 }] }
    expect(sync.delta(changed)).toEqual(changed)
    expect(sync.delta(changed)).toEqual({})
  })

  it('resynchronizes a bounded ring when its previous point has expired', () => {
    const sync = new HistorySync()
    sync.reset({ a: [point(1)] })
    expect(sync.delta({ a: [point(9), point(10)] })).toEqual({ a: [point(9), point(10)] })
  })

  it('skips JSON.stringify for unchanged source arrays and preserved point references', () => {
    const sync = new HistorySync()
    const a1 = { at: '2026-10-23T12:00:01.000Z', value: { count: 1 } }
    const a2 = { at: '2026-10-23T12:00:02.000Z', value: { count: 2 } }
    const b1 = { at: '2026-10-23T12:00:01.000Z', value: { count: 10 } }
    const aInitial = [a1, a2]
    const bInitial = [b1]
    sync.reset({ a: aInitial, b: bInitial })

    const stringifySpy = vi.spyOn(JSON, 'stringify')
    try {
      // Unchanged arrays skip scanning completely.
      expect(sync.delta({ a: aInitial, b: bInitial })).toEqual({})
      expect(stringifySpy).not.toHaveBeenCalled()

      // Appending a new point while preserving earlier point references avoids JSON.stringify.
      const a3 = { at: '2026-10-23T12:00:03.000Z', value: { count: 3 } }
      const aNext = [a1, a2, a3]
      expect(sync.delta({ a: aNext, b: bInitial })).toEqual({ a: [a3] })
      expect(stringifySpy).not.toHaveBeenCalled()

      // Replacing only the tail with a newly parsed equal object serializes only that single point.
      const a3Fresh = { at: a3.at, value: { count: 3 } }
      expect(sync.delta({ a: [a1, a2, a3Fresh], b: bInitial })).toEqual({})
      expect(stringifySpy).toHaveBeenCalledTimes(2)

      // Removing a source forgets its array reference so re-adding the same array sends its points.
      expect(sync.delta({ a: [a1, a2, a3Fresh] })).toEqual({})
      expect(sync.delta({ a: [a1, a2, a3Fresh], b: bInitial })).toEqual({ b: [b1] })
    } finally {
      stringifySpy.mockRestore()
    }
  })
})
