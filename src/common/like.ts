import { findElement } from './dom'

// Draft only: the count stays on this page until the counting server exists.
// One press adds one, a second press takes it back.
export function setupLike(count: number): void {
  const button = findElement('#like', HTMLButtonElement)
  const label = findElement('#like-count', HTMLElement)
  let liked = false

  const render = () => {
    button.setAttribute('aria-pressed', String(liked))
    label.textContent = String(count + (liked ? 1 : 0))
  }

  button.addEventListener('click', () => {
    liked = !liked
    render()
  })
  render()
}
