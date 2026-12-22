// Address of the like counter (worker/). Empty until the worker is deployed: then no like button and no counts appear.
export const LIKES_API_URL = ''

const TIMEOUT_MS = 5000

const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// The counts of every work, or undefined when the answer is not in the expected shape
export function parseCounts(body: unknown): Record<string, number> | undefined {
  if (!isRecord(body) || !isRecord(body.counts)) return undefined
  const entries = Object.entries(body.counts)
  const counts = entries.filter((entry): entry is [string, number] => isCount(entry[1]))
  return counts.length === entries.length ? Object.fromEntries(counts) : undefined
}

// The new count of one work after a change, or undefined when the answer is not about that work
export function parseCount(body: unknown, work: string): number | undefined {
  return isRecord(body) && body.work === work && isCount(body.count) ? body.count : undefined
}

// Fetches JSON, giving up after a while. Network errors, HTTP errors and timeouts all reject.
export async function requestJson(
  url: string,
  init: RequestInit = {},
  fetchJson: typeof fetch = fetch,
  timeoutMs = TIMEOUT_MS,
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchJson(url, { ...init, signal: controller.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

// Counts of every work, or undefined when the counter is not set up or cannot be reached
export async function fetchCounts(fetchJson: typeof fetch = fetch): Promise<Record<string, number> | undefined> {
  if (LIKES_API_URL === '') return undefined
  try {
    return parseCounts(await requestJson(`${LIKES_API_URL}/likes`, {}, fetchJson))
  } catch {
    return undefined
  }
}

// The mark this device leaves after a like. It only keeps one device from counting twice by accident.
const markKey = (work: string) => `liked:${work}`

// The storage is reached inside try: even reading `localStorage` throws where site data is blocked
export function readMark(storage: () => Pick<Storage, 'getItem'>, work: string): boolean {
  try {
    return storage().getItem(markKey(work)) === '1'
  } catch {
    return false
  }
}

export function writeMark(storage: () => Pick<Storage, 'setItem' | 'removeItem'>, work: string, liked: boolean): void {
  try {
    if (liked) storage().setItem(markKey(work), '1')
    else storage().removeItem(markKey(work))
  } catch {
    // Without storage the mark is simply not kept
  }
}

const HEART =
  '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 4.6 12.8a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9a4.6 4.6 0 0 1 6.5 6.5Z" /></svg>'

// Puts a like button before the share button. If the counter cannot be reached, nothing is shown;
// if a later press fails, the button quietly goes away. The video and sharing are never affected.
export async function addLikeButton(work: string): Promise<void> {
  const reactions = document.querySelector('.reactions')
  const count = (await fetchCounts())?.[work]
  if (!reactions || count === undefined) return

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'like'
  button.innerHTML = `${HEART}<span>いいね</span>`
  const label = document.createElement('span')
  label.className = 'count'
  button.append(label)
  let liked = readMark(() => localStorage, work)
  const render = (value: number) => {
    button.setAttribute('aria-pressed', String(liked))
    label.textContent = String(value)
  }

  button.addEventListener('click', async () => {
    button.disabled = true
    try {
      const body = await requestJson(`${LIKES_API_URL}/likes/${work}`, { method: liked ? 'DELETE' : 'POST' })
      const next = parseCount(body, work)
      if (next === undefined) throw new Error('Unexpected answer')
      liked = !liked
      writeMark(() => localStorage, work, liked)
      render(next)
      button.disabled = false
    } catch {
      button.hidden = true
    }
  })

  render(count)
  reactions.prepend(button)
}
