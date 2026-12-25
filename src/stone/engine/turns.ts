/** Work that is done one piece after another, whoever is waited for first: the rooms in sight before those that were only asked for earlier. */
export class Turns<K> {
  private queue: { id: K; go: () => Promise<void> }[] = []
  private row: Promise<void> = Promise.resolve()
  /** `first`: those that somebody waits for at this moment. */
  constructor(private first: () => readonly K[]) {}
  take(id: K, job: () => Promise<void>): Promise<void> {
    return new Promise((ok, no) => {
      this.queue.push({ id, go: () => job().then(ok, no) })
      this.row = this.row.then(() => { const now = this.first(), k = this.queue.findIndex((q) => now.includes(q.id)); return this.queue.splice(Math.max(0, k), 1)[0].go() })
    })
  }
}
