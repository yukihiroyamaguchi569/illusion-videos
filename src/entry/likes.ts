// The work a card links to, from its href such as "./stretching-line/"
export function workFromHref(href: string | null): string | undefined {
  return /^\.\/([a-z0-9-]+)\/$/.exec(href ?? '')?.[1]
}

const HEART =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 4.6 12.8a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9a4.6 4.6 0 0 1 6.5 6.5Z" /></svg>'

// Shows each work's count next to its number. A card whose work has no count is left as it is.
export function addLikeCounts(counts: Record<string, number>): void {
  document.querySelectorAll('.cards a').forEach((card) => {
    const work = workFromHref(card.getAttribute('href'))
    const number = card.querySelector('.number')
    if (work === undefined || number === null || !Object.hasOwn(counts, work)) return
    const likes = document.createElement('span')
    likes.className = 'likes'
    likes.innerHTML = HEART
    likes.append(String(counts[work]))
    // A named image, so that screen readers read "いいね 12" as part of the card link
    likes.setAttribute('role', 'img')
    likes.setAttribute('aria-label', `いいね ${counts[work]}`)
    number.append(likes)
  })
}
