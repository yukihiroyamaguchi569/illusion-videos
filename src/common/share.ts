type ShareTarget = { title: string; url: string }

export function xPostUrl({ title, url }: ShareTarget): string {
  return `https://x.com/intent/tweet?${new URLSearchParams({ text: title, url })}`
}

// What the share button does next. An open panel always closes first, so that it can never get stuck open.
// Once the share sheet has ended without sharing, the panel is used instead: browsers report a missing share
// target with the same error as a viewer closing the sheet, so a second try could fail the same way.
export function shareStep(panelOpen: boolean, sheetUsable: boolean): 'close' | 'open' | 'share' {
  if (panelOpen) return 'close'
  return sheetUsable ? 'share' : 'open'
}

// The share sheet was closed, or had nowhere to share to. Either way it is not shown as a failure.
export function isCancel(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

const SHARE_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4M6 12v7h12v-7" /></svg>'

const MARKUP = `
  <div class="reactions">
    <button class="share" type="button" aria-expanded="false" aria-controls="share-panel">
      ${SHARE_ICON}<span>共有する</span>
    </button>
  </div>
  <div id="share-panel" class="share-panel" hidden>
    <button class="copy-link" type="button">リンクをコピー</button>
    <a class="button post-x" target="_blank" rel="noopener">X に投稿</a>
    <p class="note" role="status"></p>
  </div>`

function part<T extends Element>(root: Element, selector: string, type: new () => T): T {
  const element = root.querySelector(selector)
  if (!(element instanceof type)) throw new Error(`Missing element: ${selector}`)
  return element
}

// Puts a share button after the given element. It opens the device's own share sheet where there is one,
// and otherwise a panel to copy the link or to post on X.
export function addShareButton(after: Element): void {
  const root = document.createElement('div')
  root.innerHTML = MARKUP
  const button = part(root, '.share', HTMLButtonElement)
  const panel = part(root, '.share-panel', HTMLElement)
  const status = part(root, '[role="status"]', HTMLElement)
  const target = { title: document.title, url: location.href }
  let sheetEnded = false
  part(root, '.post-x', HTMLAnchorElement).href = xPostUrl(target)

  const setOpen = (open: boolean) => {
    panel.hidden = !open
    button.setAttribute('aria-expanded', String(open))
    status.textContent = ''
  }

  button.addEventListener('click', async () => {
    const step = shareStep(button.getAttribute('aria-expanded') === 'true', Boolean(navigator.share) && !sheetEnded)
    if (step !== 'share') {
      setOpen(step === 'open')
      return
    }
    try {
      await navigator.share(target)
    } catch (error) {
      sheetEnded = true
      if (!isCancel(error)) setOpen(true)
    }
  })

  part(root, '.copy-link', HTMLButtonElement).addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(target.url)
      status.textContent = 'リンクをコピーしました。'
    } catch {
      status.textContent = 'コピーできませんでした。アドレス欄のリンクをお使いください。'
    }
  })

  after.after(...root.children)
}
