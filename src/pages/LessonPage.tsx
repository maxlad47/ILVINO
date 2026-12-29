import { X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { LessonArt } from "@/components/LessonArt"
import { Button } from "@/components/ui/button"
import { LESSONS } from "@/data/lessons"
import { finishLesson } from "@/lib/progress"
import { back, swap } from "@/lib/router"
import { cn } from "@/lib/utils"

const HOME = "/decouvrir"

/** Une leçon : quelques écrans à faire glisser, une idée à la fois. */
export function LessonPage({ index }: { index: number }) {
  const lesson = LESSONS[index]
  const [step, setStep] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const last = lesson ? step === lesson.steps.length - 1 : false
  const next = index + 1 < LESSONS.length

  useEffect(() => {
    if (!lesson) swap(HOME)
  }, [lesson])
  useEffect(() => {
    if (last) finishLesson(index)
  }, [last, index])

  const show = (to: number) => {
    const el = track.current
    if (el) el.scrollTo({ left: to * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  const shown = useRef(show)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") back(HOME)
      if (e.key === "ArrowRight") shown.current(step + 1)
      if (e.key === "ArrowLeft") shown.current(step - 1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [step])

  if (!lesson) return null
  return (
    <main className="studio fixed inset-0 flex flex-col">
      <header className="mx-auto w-full max-w-xl px-5 pt-[calc(.75rem+env(safe-area-inset-top))]">
        <div className="flex gap-1.5" role="img" aria-label={`Écran ${step + 1} sur ${lesson.steps.length}`}>
          {lesson.steps.map((s, i) => <span key={s.title} className={cn("h-1 flex-1 rounded-full transition-colors duration-300", i <= step ? "bg-foreground" : "bg-white/20")} />)}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <h1 className="text-lg">{lesson.title}</h1>
          <Button variant="ghost" size="icon" className="-mr-2" aria-label="Fermer la leçon" onClick={() => back(HOME)}><X className="!size-6" /></Button>
        </div>
      </header>

      <div
        ref={track}
        onScroll={(e) => setStep(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      >
        {lesson.steps.map((s, i) => (
          <section key={s.title} inert={i !== step} className="flex h-full w-full shrink-0 snap-center snap-always flex-col overflow-y-auto">
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6">
              <div className="flex flex-1 items-center justify-center py-5">
                <LessonArt art={s.art} />
              </div>
              <h2 className="text-[1.75rem] leading-tight">{s.title}</h2>
              <p className="mt-2 min-h-[6.5rem] text-lg leading-snug text-[#d1d1d6]">{s.text}</p>
            </div>
          </section>
        ))}
      </div>

      <footer className="mx-auto w-full max-w-md px-6 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Button size="lg" className="w-full" onClick={() => (!last ? show(step + 1) : next ? swap(`${HOME}/bases/${index + 2}`) : back(HOME))}>
          {!last ? "Continuer" : next ? `Suite : ${LESSONS[index + 1].title}` : "Terminer"}
        </Button>
      </footer>
    </main>
  )
}
