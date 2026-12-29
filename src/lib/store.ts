import { useSyncExternalStore } from "react"
import { tidy, withShow } from "./cellar"
import { local, type Kind } from "./db"
import type { Cellar, Tasting, Wine } from "./wine"

export type State = { ready: boolean; cellar: Cellar | null; wines: Wine[]; tastings: Tasting[] }

let state: State = { ready: false, cellar: null, wines: [], tastings: [] }
const listeners = new Set<() => void>()
const writeListeners = new Set<() => void>()

export const getState = () => state
export const onWrite = (fn: () => void) => void writeListeners.add(fn)

export function useStore() {
  return useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, getState)
}

export async function reload() {
  const alive = async <T>(kind: Kind) =>
    (await local.ofKind(kind)).filter((r) => !r.deleted).map((r) => r.data as T)
  const [cellars, wines, tastings] = await Promise.all([
    alive<Cellar>("cellar"),
    alive<Wine>("wine"),
    alive<Tasting>("tasting"),
  ])
  state = {
    ready: true,
    cellar: cellars[0] ? withShow(cellars[0]) : null,
    wines,
    tastings: tastings.sort((a, b) => b.date.localeCompare(a.date)),
  }
  listeners.forEach((fn) => fn())
}

type Change = { id: string; kind: Kind; data: unknown }

async function commit(changes: Change[]) {
  if (!changes.length) return
  await local.write(changes)
  await reload()
  writeListeners.forEach((fn) => fn())
}

const wineChange = (w: Wine): Change => ({ id: w.id, kind: "wine", data: w })
const tastingChange = (t: Tasting): Change => ({ id: t.id, kind: "tasting", data: t })

export const saveCellar = (cellar: Cellar) =>
  commit([
    { id: "cellar", kind: "cellar", data: cellar },
    ...tidy(cellar, state.wines, state.cellar ?? undefined).map(wineChange),
  ])

/** Change la liste d'envies sans toucher aux étagères. */
export const saveWishes = (wishes: string[]) =>
  state.cellar ? commit([{ id: "cellar", kind: "cellar", data: { ...state.cellar, wishes } }]) : Promise.resolve()

export const saveWine = (wine: Wine, photo?: { id: string; url: string }) =>
  commit([wineChange(wine), ...(photo ? [{ id: photo.id, kind: "photo" as const, data: photo.url }] : [])])

export const deleteWine = (wine: Wine) =>
  commit([
    { id: wine.id, kind: "wine", data: null },
    ...(wine.photoId ? [{ id: wine.photoId, kind: "photo" as const, data: null }] : []),
  ])

export const drink = (wine: Wine, tasting: Tasting) => commit([wineChange(wine), tastingChange(tasting)])
export const saveTasting = (tasting: Tasting) => commit([tastingChange(tasting)])
export const deleteTasting = (id: string) => commit([{ id, kind: "tasting", data: null }])
export const undoDrink = (wine: Wine, tastingId: string) =>
  commit([wineChange(wine), { id: tastingId, kind: "tasting", data: null }])

/** Après un premier échange, l'appareil peut porter des bouteilles sans étagère. */
export const placeHomeless = () =>
  state.cellar ? commit(tidy(state.cellar, state.wines).map(wineChange)) : Promise.resolve()

export async function photoUrl(id: string) {
  const r = await local.get(id)
  return r && !r.deleted ? (r.data as string) : null
}
