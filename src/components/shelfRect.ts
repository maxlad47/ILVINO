// Position de l'étagère touchée, pour que l'ouverture parte de là.
let rect: DOMRect | null = null
export const rememberShelf = (r: DOMRect) => void (rect = r)

export function shelfClip() {
  if (!rect) return "inset(40% 10% 40% 10% round 12px)"
  const right = window.innerWidth - rect.right
  const bottom = window.innerHeight - rect.bottom
  return `inset(${Math.max(0, rect.top)}px ${right}px ${Math.max(0, bottom)}px ${rect.left}px round 8px)`
}
