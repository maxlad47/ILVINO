import { useSyncExternalStore } from "react"
import type { Level } from "@/data/quiz"
import { local } from "./db"

/** Ce qui a été découvert. Reste sur l'appareil. */
export type Progress = { regions: string[]; lessons: number[]; quiz: Quiz }
/** `best` : meilleur score par niveau ; `missed` : à revoir ; `known` : déjà réussies. */
export type Quiz = { best: Partial<Record<Level, number>>; missed: string[]; known: string[]; played: number }

let progress: Progress = { regions: [], lessons: [], quiz: { best: {}, missed: [], known: [], played: 0 } }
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

export const startProgress = async () => set({ ...progress, ...(await local.meta<Partial<Progress>>("progress")) })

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

export function answered(id: string, right: boolean) {
  const { quiz } = progress
  const without = (list: string[]) => list.filter((x) => x !== id)
  set({
    ...progress,
    quiz: { ...quiz, missed: right ? without(quiz.missed) : [...without(quiz.missed), id], known: right ? [...without(quiz.known), id] : without(quiz.known) },
  })
  void local.setMeta("progress", progress)
}

export function finishQuiz(level: Level, score: number) {
  const { quiz } = progress
  set({ ...progress, quiz: { ...quiz, played: quiz.played + 1, best: { ...quiz.best, [level]: Math.max(score, quiz.best[level] ?? 0) } } })
  void local.setMeta("progress", progress)
}
