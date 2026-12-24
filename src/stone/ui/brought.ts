/** A part of the program that is fetched when it is needed. If its file is lost on the way it is asked for again, like every other download (engine/again.ts); `over`: the visitor has left, nobody waits for it any more. */
export async function brought<T>(get: () => Promise<T>, over: () => boolean = () => false, pauses: readonly number[] = [400, 1200, 3000]): Promise<T> {
  for (let k = 0; ; k++) try { return await get() } catch (e) { if (k >= pauses.length || over()) throw e; await new Promise((r) => setTimeout(r, pauses[k])); if (over()) throw e }
}
