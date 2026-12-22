export { LikeCounter } from './counter'

// The parts of the Durable Object namespace API that the worker uses
type Namespace = {
  idFromName(name: string): unknown
  get(id: unknown): { fetch(request: Request): Promise<Response> }
}

export type Env = {
  COUNTER: Namespace
  // Comma separated origins of the published site
  ALLOWED_ORIGINS: string
}

const METHODS = 'GET, POST, DELETE, OPTIONS'

function allowedOrigin(request: Request, env: Env): string | undefined {
  const origin = request.headers.get('Origin')
  const allowed = env.ALLOWED_ORIGINS.split(',').map((item) => item.trim())
  return origin !== null && allowed.includes(origin) ? origin : undefined
}

function withCors(response: Response, origin: string): Response {
  const headers = new Headers(response.headers)
  headers.set('Access-Control-Allow-Origin', origin)
  headers.set('Access-Control-Allow-Methods', METHODS)
  headers.set('Access-Control-Max-Age', '86400')
  headers.set('Vary', 'Origin')
  return new Response(response.body, { status: response.status, headers })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = allowedOrigin(request, env)
    // Only the published site may read or change the counts
    if (origin === undefined) return new Response('Forbidden', { status: 403 })
    if (request.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }), origin)
    const counter = env.COUNTER.get(env.COUNTER.idFromName('likes'))
    return withCors(await counter.fetch(request), origin)
  },
}
