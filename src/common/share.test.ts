import { expect, test } from 'vitest'
import { isCancel, shareStep, xPostUrl } from './share'

test('the X link carries the title and the page address, each encoded once', () => {
  const link = new URL(xPostUrl({ title: '入れかわる線 — No.08 & more', url: 'https://example.com/a/?b=1&c=2' }))

  expect(link.origin + link.pathname).toBe('https://x.com/intent/tweet')
  expect(link.searchParams.get('text')).toBe('入れかわる線 — No.08 & more')
  expect(link.searchParams.get('url')).toBe('https://example.com/a/?b=1&c=2')
  expect([...link.searchParams.keys()]).toEqual(['text', 'url'])
})

test('only closing the share sheet counts as a cancel', () => {
  expect(isCancel(new DOMException('closed', 'AbortError'))).toBe(true)
  expect(isCancel(new DOMException('blocked', 'NotAllowedError'))).toBe(false)
  expect(isCancel(new Error('AbortError'))).toBe(false)
  expect(isCancel(undefined)).toBe(false)
})

test('an open panel closes on the next press; without a usable share sheet the panel opens', () => {
  expect(shareStep(true, true)).toBe('close')
  expect(shareStep(true, false)).toBe('close')
  expect(shareStep(false, true)).toBe('share')
  expect(shareStep(false, false)).toBe('open')
})
