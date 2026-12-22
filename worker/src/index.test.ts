import { expect, test } from 'vitest'
import { LikeCounter } from './counter'
import worker, { type Env } from './index'

const SITE = 'https://site.example'

function setup() {
  const data = new Map<string, unknown>()
  const counter = new LikeCounter({
    storage: {
      get: async (key) => data.get(key),
      put: async (key, value) => {
        data.set(key, value)
      },
    },
  })
  const calls: Request[] = []
  const env: Env = {
    ALLOWED_ORIGINS: `${SITE}, https://other-site.example`,
    COUNTER: {
      idFromName: (name) => name,
      get: () => ({
        fetch: (request) => {
          calls.push(request)
          return counter.fetch(request)
        },
      }),
    },
  }
  const send = (method: string, path: string, origin?: string) =>
    worker.fetch(
      new Request(`https://likes.example${path}`, { method, headers: origin ? { Origin: origin } : {} }),
      env,
    )
  return { send, calls, data }
}

test('the published site can like a work, and gets the CORS headers for its own origin', async () => {
  const { send } = setup()
  const response = await send('POST', '/likes/stretching-line', SITE)

  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ work: 'stretching-line', count: 1 })
  expect(response.headers.get('Access-Control-Allow-Origin')).toBe(SITE)
  expect(response.headers.get('Vary')).toBe('Origin')
})

test.each([
  ['another site', 'https://evil.example'],
  ['a look-alike origin', `${SITE}.evil.example`],
  ['no origin', undefined],
])('a request from %s is refused with 403 and never reaches the counter', async (_, origin) => {
  const { send, calls, data } = setup()

  for (const [method, path] of [
    ['POST', '/likes/stretching-line'],
    ['GET', '/likes'],
    ['OPTIONS', '/likes/stretching-line'],
  ]) {
    const response = await send(method, path, origin)
    expect(response.status).toBe(403)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
  }
  expect(calls).toHaveLength(0)
  expect(data.size).toBe(0)
})

test('a preflight from the site is answered without touching the counter', async () => {
  const { send, calls } = setup()
  const response = await send('OPTIONS', '/likes/stretching-line', SITE)

  expect(response.status).toBe(204)
  expect(response.headers.get('Access-Control-Allow-Methods')).toContain('DELETE')
  expect(calls).toHaveLength(0)
})

test('errors from the counter keep their status and still carry CORS headers for the site', async () => {
  const { send } = setup()
  const response = await send('POST', '/likes/unknown-work', SITE)

  expect(response.status).toBe(404)
  expect(response.headers.get('Access-Control-Allow-Origin')).toBe(SITE)
})
