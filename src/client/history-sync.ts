/** Bounded incremental history transfer from the dock to a panel iframe. */
import type { HistoryPoint } from './pad-client.ts'

type Histories = Record<string, readonly HistoryPoint[]>

export class HistorySync {
  private readonly sent = new Map<string, Map<string, HistoryPoint>>()
  private readonly arrays = new Map<string, readonly HistoryPoint[]>()

  /** Mark a complete snapshot already embedded/sent with the frame document. */
  reset(histories: Histories): void {
    this.sent.clear()
    this.arrays.clear()
    for (const [id, points] of Object.entries(histories)) {
      this.sent.set(id, new Map(points.map(point => [point.at, point])))
      this.arrays.set(id, points)
    }
  }

  /** Only new points cross the frame boundary after its initial snapshot. */
  delta(histories: Histories): Histories {
    const delta: Histories = {}
    for (const id of this.sent.keys()) {
      if (!Object.hasOwn(histories, id)) {
        this.sent.delete(id)
        this.arrays.delete(id)
      }
    }
    for (const [id, points] of Object.entries(histories)) {
      if (this.arrays.get(id) === points) continue
      const previous = this.sent.get(id)
      const changed = points.filter(point => {
        const sent = previous?.get(point.at)
        return sent === undefined || (sent !== point && JSON.stringify(sent.value) !== JSON.stringify(point.value))
      })
      if (changed.length > 0) delta[id] = changed
      this.sent.set(id, new Map(points.map(point => [point.at, point])))
      this.arrays.set(id, points)
    }
    return delta
  }
}
