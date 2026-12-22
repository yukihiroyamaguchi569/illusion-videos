import { expect, test, vi } from 'vitest'
import { fetchCounts, LIKES_API_URL, parseCount, parseCounts, readMark, requestJson, writeMark } from './like'

const answer =
  (body: unknown, status = 200): typeof fetch =>
  async () =>
    new Response(JSON.stringify(body), { status })

test('counts are taken only when every value is a whole number from zero up', () => {
  expect(parseCounts({ counts: { a: 0, b: 12 } })).toEqual({ a: 0, b: 12 })
  expect(parseCounts({ counts: {} })).toEqual({})
  for (const broken of [
    { counts: { a: -1 } },
    { counts: { a: 1.5 } },
    { counts: { a: '3' } },
    { counts: [1] },
    {},
    null,
    'x',
  ]) {
    expect(parseCounts(broken)).toBeUndefined()
  }
})

test('a changed count is taken only when the answer is about the same work', () => {
  expect(parseCount({ work: 'a', count: 4 }, 'a')).toBe(4)
  expect(parseCount({ work: 'b', count: 4 }, 'a')).toBeUndefined()
  expect(parseCount({ work: 'a', count: -1 }, 'a')).toBeUndefined()
  expect(parseCount({ work: 'a' }, 'a')).toBeUndefined()
  expect(parseCount(undefined, 'a')).toBeUndefined()
})

test('requestJson returns the body of a successful answer and passes the method on', async () => {
  const fake = vi.fn(answer({ ok: true }))

  expect(await requestJson('https://x.example/likes/a', { method: 'POST' }, fake)).toEqual({ ok: true })
  expect(fake.mock.calls[0][1]).toMatchObject({ method: 'POST' })
})

test.each([403, 429, 500])('requestJson rejects an HTTP %i answer', async (status) => {
  await expect(requestJson('https://x.example', {}, answer({ error: 'x' }, status))).rejects.toThrow(String(status))
})

test('requestJson rejects a network error', async () => {
  const failing = async () => {
    throw new TypeError('Failed to fetch')
  }

  await expect(requestJson('https://x.example', {}, failing)).rejects.toThrow('Failed to fetch')
})

test('requestJson gives up when the answer does not come in time', async () => {
  vi.useFakeTimers()
  const hanging = (_: unknown, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('timeout', 'AbortError')))
    })
  const pending = requestJson('https://x.example', {}, hanging, 5000)
  const result = expect(pending).rejects.toThrow('timeout')

  await vi.advanceTimersByTimeAsync(4999)
  expect(vi.getTimerCount()).toBe(1)
  await vi.advanceTimersByTimeAsync(1)
  await result
  vi.useRealTimers()
})

test('requestJson clears its timer once the answer has come', async () => {
  vi.useFakeTimers()
  await requestJson('https://x.example', {}, answer({}))

  expect(vi.getTimerCount()).toBe(0)
  vi.useRealTimers()
})

test('the counts are read from the deployed counter', async () => {
  const fake = vi.fn<typeof fetch>(answer({ counts: { a: 1 } }))

  expect(await fetchCounts(fake)).toEqual({ a: 1 })
  expect(fake.mock.calls[0]?.[0]).toBe(`${LIKES_API_URL}/likes`)
  expect(new URL(LIKES_API_URL).protocol).toBe('https:')
})

test('when the counter cannot be reached, no counts are shown', async () => {
  expect(await fetchCounts(() => Promise.reject(new Error('down')))).toBeUndefined()
})

test('the mark is kept per work, and is taken back on the second press', () => {
  const data = new Map<string, string>()
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }

  writeMark(() => storage, 'a', true)
  expect(readMark(() => storage, 'a')).toBe(true)
  expect(readMark(() => storage, 'b')).toBe(false)
  writeMark(() => storage, 'a', false)
  expect(readMark(() => storage, 'a')).toBe(false)
  expect(data.size).toBe(0)
})

test('without usable storage, the mark is simply not kept and nothing throws', () => {
  const blocked = {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('blocked')
    },
    removeItem: () => {
      throw new Error('blocked')
    },
  }

  expect(() => writeMark(() => blocked, 'a', true)).not.toThrow()
  expect(readMark(() => blocked, 'a')).toBe(false)
})

test('when even reaching the storage throws, the mark is simply not kept and nothing throws', () => {
  const unreachable = () => {
    throw new DOMException('blocked', 'SecurityError')
  }

  expect(() => writeMark(unreachable, 'a', true)).not.toThrow()
  expect(() => writeMark(unreachable, 'a', false)).not.toThrow()
  expect(readMark(unreachable, 'a')).toBe(false)
})
