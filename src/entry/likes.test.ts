import { expect, test } from 'vitest'
import { workFromHref } from './likes'

test('the work is read from a card link to a playback page', () => {
  expect(workFromHref('./stretching-line/')).toBe('stretching-line')
  expect(workFromHref('./walking-squares/')).toBe('walking-squares')
})

test.each([null, '', './fonts-license.txt', '../stretching-line/', './a/b/', 'https://x.example/a/', './Upper/'])(
  'a link that is not a playback page (%s) gives no work',
  (href) => {
    expect(workFromHref(href)).toBeUndefined()
  },
)
