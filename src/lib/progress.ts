import { useSyncExternalStore } from "react"
import { local } from "./db"

/** Ce qui a été découvert. Reste sur l'appareil. */
export type Progress = { regions: string[]; lessons: number[] }

let progress: Progress = { regions: [], lessons: [] }
const listeners = new Set<() => void>()

export const useProgress = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => progress,
  )

function set(next: Progress) {
  progress = next
  listeners.forEach((l) => l())
}

export const startProgress = async () => set((await local.meta<Progress>("progress")) ?? progress)

export function seeRegion(name: string) {
  if (progress.regions.includes(name)) return
  set({ ...progress, regions: [...progress.regions, name] })
  void local.setMeta("progress", progress)
}

export function finishLesson(index: number) {
  if (progress.lessons.includes(index)) return
  set({ ...progress, lessons: [...progress.lessons, index] })
  void local.setMeta("progress", progress)
}
