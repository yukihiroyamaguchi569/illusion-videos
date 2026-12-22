import { findElement } from './dom'

type ShareTarget = { title: string; url: string }

export function xPostUrl({ title, url }: ShareTarget): string {
  return `https://x.com/intent/tweet?${new URLSearchParams({ text: title, url })}`
}

// Opens the device's own share sheet where there is one, and otherwise a panel to copy the link or post on X
export function setupShare(): void {
  const button = findElement('#share', HTMLButtonElement)
  const panel = findElement('#share-panel', HTMLElement)
  const copyButton = findElement('#copy-link', HTMLButtonElement)
  const postLink = findElement('#post-x', HTMLAnchorElement)
  const status = findElement('#share-status', HTMLElement)
  const target = { title: document.title, url: location.href }
  postLink.href = xPostUrl(target)

  const setOpen = (open: boolean) => {
    panel.hidden = !open
    button.setAttribute('aria-expanded', String(open))
    status.textContent = ''
  }

  button.addEventListener('click', async () => {
    if (!navigator.share) {
      setOpen(button.getAttribute('aria-expanded') !== 'true')
      return
    }
    try {
      await navigator.share(target)
    } catch (error) {
      // Closing the share sheet is not a failure. Anything else falls back to the panel.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setOpen(true)
    }
  })

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(target.url)
      status.textContent = 'リンクをコピーしました。'
    } catch {
      status.textContent = 'コピーできませんでした。アドレス欄のリンクをお使いください。'
    }
  })
}
