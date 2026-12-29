import { useSyncExternalStore } from "react"

// Navigation par ancre : fonctionne sur GitHub Pages et avec le geste retour d'iOS.
const path = () => decodeURIComponent(window.location.hash.slice(1)) || "/"

export const useRoute = () =>
  useSyncExternalStore((fn) => {
    window.addEventListener("popstate", fn)
    return () => window.removeEventListener("popstate", fn)
  }, path)

const depth = () => (window.history.state?.depth as number | undefined) ?? 0

function change(to: string, replace: boolean) {
  const url = `#${encodeURI(to)}`
  if (replace) window.history.replaceState({ depth: depth() }, "", url)
  else window.history.pushState({ depth: depth() + 1 }, "", url)
  window.dispatchEvent(new PopStateEvent("popstate"))
}

export const go = (to: string) => change(to, false)
export const swap = (to: string) => change(to, true)

/** Revient en arrière, ou ouvre `fallback` si l'app a démarré sur cet écran. */
export const back = (fallback = "/") => (depth() > 0 ? window.history.back() : swap(fallback))
