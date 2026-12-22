// The part of the Durable Object storage API that the counter uses
export type Storage = {
  get(key: string): Promise<unknown>
  put(key: string, value: number): Promise<void>
}

export const WORKS = [
  'walking-squares',
  'straight-balls',
  'vanishing-dots',
  'frozen-colors',
  'slanting-ball',
  'swelling-circle',
  'stretching-line',
  'climbing-stripes',
] as const

// Rapid presses are slowed per work, not per person: nothing about the viewer is kept
export const THROTTLE = { changes: 10, windowMs: 10_000 }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// A Map, so that inherited names such as `constructor` are never taken for a method
const STEPS = new Map([
  ['POST', 1],
  ['DELETE', -1],
])

const isWork = (name: string): name is (typeof WORKS)[number] => (WORKS as readonly string[]).includes(name)

// One Durable Object keeps every count, so each change is read and written without interleaving.
// Only the total for each work is stored.
export class LikeCounter {
  private readonly recent = new Map<string, number[]>()
  private readonly storage: Storage
  private readonly now: () => number

  constructor(state: { storage: Storage }, _env?: unknown, now: () => number = Date.now) {
    this.storage = state.storage
    this.now = now
  }

  async fetch(request: Request): Promise<Response> {
    const [, root, name, extra] = new URL(request.url).pathname.split('/')
    if (root !== 'likes' || extra !== undefined) return json({ error: 'not found' }, 404)
    if (name === undefined || name === '') {
      return request.method === 'GET' ? json({ counts: await this.counts() }) : json({ error: 'method' }, 405)
    }
    if (!isWork(name)) return json({ error: 'unknown work' }, 404)
    const step = STEPS.get(request.method)
    if (step === undefined) return json({ error: 'method' }, 405)
    if (this.throttled(name)) return json({ error: 'too many' }, 429)
    return json({ work: name, count: await this.change(name, step) })
  }

  private async counts(): Promise<Record<string, number>> {
    const values = await Promise.all(WORKS.map((work) => this.count(work)))
    return Object.fromEntries(WORKS.map((work, index) => [work, values[index]]))
  }

  private async count(work: string): Promise<number> {
    const value = await this.storage.get(work)
    return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0
  }

  // A request moves a count by exactly one, and never below zero
  private async change(work: string, step: number): Promise<number> {
    const next = Math.max(0, (await this.count(work)) + step)
    await this.storage.put(work, next)
    return next
  }

  private throttled(work: string): boolean {
    const now = this.now()
    const recent = (this.recent.get(work) ?? []).filter((time) => now - time < THROTTLE.windowMs)
    const limited = recent.length >= THROTTLE.changes
    if (!limited) recent.push(now)
    this.recent.set(work, recent)
    return limited
  }
}
