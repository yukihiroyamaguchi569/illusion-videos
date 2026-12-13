export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

export function findElement<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector)
  if (!(element instanceof type)) throw new Error(`Missing element: ${selector}`)
  return element
}
