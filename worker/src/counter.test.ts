import { beforeEach, expect, test } from 'vitest'
import { LikeCounter, type Storage, THROTTLE, WORKS } from './counter'

const BASE = 'https://likes.example'

function fakeStorage(initial: Record<string, unknown> = {}): Storage & { data: Map<string, unknown> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    get: async (key) => data.get(key),
    put: async (key, value) => {
      data.set(key, value)
    },
  }
}

let clock = 0
let storage: ReturnType<typeof fakeStorage>
let counter: LikeCounter

const send = async (method: string, path: string, body?: string) => {
  const response = await counter.fetch(new Request(BASE + path, { method, body }))
  return { status: response.status, body: await response.json() }
}

beforeEach(() => {
  clock = 0
  storage = fakeStorage()
  counter = new LikeCounter({ storage }, {}, () => clock)
})

test('a like adds one and taking it back removes one', async () => {
  expect(await send('POST', '/likes/stretching-line')).toEqual({
    status: 200,
    body: { work: 'stretching-line', count: 1 },
  })
  expect((await send('POST', '/likes/stretching-line')).body.count).toBe(2)
  expect((await send('DELETE', '/likes/stretching-line')).body.count).toBe(1)
  expect(storage.data.get('stretching-line')).toBe(1)
})

test('one request moves the count by one, whatever the body asks for', async () => {
  const response = await send('POST', '/likes/walking-squares', JSON.stringify({ count: 1000, step: 50 }))

  expect(response.body.count).toBe(1)
})

test('a count never goes below zero', async () => {
  expect((await send('DELETE', '/likes/swelling-circle')).body.count).toBe(0)
  expect(storage.data.get('swelling-circle')).toBe(0)
})

test('the list gives every work, and treats a broken stored value as zero', async () => {
  storage = fakeStorage({ 'frozen-colors': 7, 'slanting-ball': 'x', 'vanishing-dots': -3, 'straight-balls': 1.5 })
  counter = new LikeCounter({ storage }, {}, () => clock)
  const { status, body } = await send('GET', '/likes')

  expect(status).toBe(200)
  expect(Object.keys(body.counts)).toEqual([...WORKS])
  expect(body.counts['frozen-colors']).toBe(7)
  expect(body.counts['slanting-ball']).toBe(0)
  expect(body.counts['vanishing-dots']).toBe(0)
  expect(body.counts['straight-balls']).toBe(0)
})

test.each(['/likes/unknown', '/likes/__proto__', '/likes/constructor', '/likes/', '/other/stretching-line'])(
  'an unknown path %s is refused and nothing is stored',
  async (path) => {
    const { status } = await send('POST', path)

    expect([404, 405]).toContain(status)
    expect(storage.data.size).toBe(0)
  },
)

test('a deeper path is refused', async () => {
  expect((await send('POST', '/likes/stretching-line/extra')).status).toBe(404)
  expect(storage.data.size).toBe(0)
})

test.each(['PUT', 'PATCH', 'GET', 'constructor', 'toString', 'hasOwnProperty'])(
  '%s on a work is not allowed and leaves the stored count as it was',
  async (method) => {
    await storage.put('stretching-line', 7)

    expect((await send(method, '/likes/stretching-line')).status).toBe(405)
    expect(storage.data.get('stretching-line')).toBe(7)
    expect((await send('GET', '/likes')).body.counts['stretching-line']).toBe(7)
  },
)

test('rapid presses on one work are slowed down, then allowed again after the window', async () => {
  for (let index = 0; index < THROTTLE.changes; index += 1) {
    expect((await send('POST', '/likes/climbing-stripes')).status).toBe(200)
  }
  expect((await send('POST', '/likes/climbing-stripes')).status).toBe(429)
  expect((await send('DELETE', '/likes/climbing-stripes')).status).toBe(429)
  expect(storage.data.get('climbing-stripes')).toBe(THROTTLE.changes)
  // Another work is not affected
  expect((await send('POST', '/likes/stretching-line')).status).toBe(200)

  clock += THROTTLE.windowMs
  expect((await send('POST', '/likes/climbing-stripes')).status).toBe(200)
})
