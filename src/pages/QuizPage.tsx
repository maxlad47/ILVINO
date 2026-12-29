import { Check, X } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Explain } from "@/components/Explain"
import { image } from "@/components/Bottle"
import { Page } from "@/components/Page"
import { Button } from "@/components/ui/button"
import { WineMap } from "@/components/WineMap"
import { LEVELS, type Level, type Question } from "@/data/quiz"
import { answered, finishQuiz, useProgress } from "@/lib/progress"
import { answers, draw, QUESTIONS, ROUND } from "@/lib/quiz"
import { back, go, swap } from "@/lib/router"
import { cn } from "@/lib/utils"
import { shapeOf } from "@/stage/shapes"

const HOME = "/decouvrir"
const GOOD = "#30d158"
const BAD = "#ff6961"

export function QuizPage({ level }: { level?: string }) {
  const chosen = LEVELS.find((l) => String(l.id) === level)
  return chosen ? <Game key={chosen.id} level={chosen.id} /> : <Levels />
}

function Levels() {
  const { quiz } = useProgress()
  return (
    <Page title="Quiz" fallback={HOME}>
      <p className="-mt-3 text-lg text-muted-foreground">Dix questions, deux minutes. Celles que tu rates reviennent plus tard.</p>
      <ul className="mt-7 space-y-3">
        {LEVELS.map((l) => {
          const all = QUESTIONS.filter((q) => q.level === l.id)
          const known = all.filter((q) => quiz.known.includes(q.id)).length
          const best = quiz.best[l.id]
          return (
            <li key={l.id}>
              <button type="button" onClick={() => go(`${HOME}/quiz/${l.id}`)} className="w-full rounded-3xl bg-card p-5 text-left hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="flex items-baseline justify-between gap-4">
                  <span className="text-xl font-semibold">{l.name}</span>
                  {best !== undefined && <span className="text-[15px] text-muted-foreground tabular-nums">Record {best} sur {ROUND}</span>}
                </span>
                <span className="mt-0.5 block text-muted-foreground">{l.line}</span>
                <span className="mt-4 block h-1 overflow-hidden rounded-full bg-white/14"><span className="block h-full rounded-full bg-foreground" style={{ width: `${(known / all.length) * 100}%` }} /></span>
                <span className="mt-2 block text-sm text-muted-foreground tabular-nums">{known} questions réussies sur {all.length}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Page>
  )
}

function Game({ level }: { level: Level }) {
  const { quiz } = useProgress()
  const deal = () => draw(level, quiz.missed, quiz.known)
  const [round, setRound] = useState<Question[]>(deal)
  const [at, setAt] = useState(0)
  const [given, setGiven] = useState<string | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const calm = useReducedMotion()
  const next = useRef<HTMLButtonElement>(null)
  const before = useRef(quiz.best[level])

  const q = round[at]
  const options = useMemo(() => (q && !q.map ? answers(q) : []), [q])
  const over = at >= round.length
  const score = results.filter(Boolean).length

  useEffect(() => {
    if (given) next.current?.focus({ preventScroll: true })
  }, [given])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && back(`${HOME}/quiz`)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function answer(value: string | null) {
    if (given || !value) return
    const right = value === q.right
    setGiven(value)
    setResults([...results, right])
    answered(q.id, right)
  }
  function forward() {
    if (at + 1 === round.length) finishQuiz(level, score)
    setGiven(null)
    setAt(at + 1)
  }
  function again() {
    before.current = quiz.best[level]
    setRound(deal())
    setResults([])
    setAt(0)
  }

  return (
    <main className="studio fixed inset-0 flex flex-col">
      <header className="mx-auto w-full max-w-xl shrink-0 px-5 pt-[calc(.75rem+env(safe-area-inset-top))]">
        <div className="flex gap-1.5" role="img" aria-label={over ? "Partie terminée" : `Question ${at + 1} sur ${round.length}`}>
          {round.map((x, i) => (
            <span key={x.id} className="h-1 flex-1 rounded-full transition-colors duration-300" style={{ background: i < results.length ? (results[i] ? GOOD : BAD) : i === at ? "#f5f5f7" : "rgb(255 255 255 / .2)" }} />
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <h1 className="text-lg">{LEVELS.find((l) => l.id === level)!.name}</h1>
          <Button variant="ghost" size="icon" className="-mr-2" aria-label="Quitter le quiz" onClick={() => back(`${HOME}/quiz`)}><X className="!size-6" /></Button>
        </div>
      </header>

      {over ? (
        <End score={score} total={round.length} record={before.current !== undefined && score > before.current} missed={round.filter((_, i) => !results[i])} level={level} onAgain={again} />
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <motion.div key={q.id} initial={calm ? false : { opacity: 0, x: 36 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease: "easeOut" }} className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center px-6 py-4">
              {q.bottle && <img src={image(`stand-${shapeOf(q.bottle)}-${q.bottle.color}`)} alt="" className="mx-auto mb-6 h-[34dvh]" />}
              <h2 className="text-[1.6rem] leading-tight">{q.text}</h2>
              {q.map ? (
                <WineMap answer={given ? { right: q.right, given } : undefined} quiz onPick={answer} className="mt-3 max-h-[52dvh]" />
              ) : (
                <ul className="mt-6 space-y-2.5">
                  {options.map((o) => {
                    const state = !given ? "" : o === q.right ? "right" : o === given ? "wrong" : "off"
                    return (
                      <li key={o}>
                        <button
                          type="button"
                          disabled={!!given}
                          onClick={() => answer(o)}
                          className={cn("flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white/12 px-5 py-3 text-left text-[17px] font-medium transition-[background-color,opacity] focus-visible:outline-2 focus-visible:outline-ring", !given && "hover:bg-white/18 active:scale-[.985]", state === "right" && "bg-[#30d158]/25 shadow-[inset_0_0_0_1.5px_#30d158]", state === "wrong" && "bg-[#ff6961]/22 shadow-[inset_0_0_0_1.5px_#ff6961]", state === "off" && "opacity-45")}
                        >
                          <span className="flex-1">{o}</span>
                          {state === "right" && <Check className="size-5 text-[#30d158]" aria-label="Bonne réponse" />}
                          {state === "wrong" && <X className="size-5 text-[#ff6961]" aria-label="Ta réponse" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </motion.div>
          </div>
          <AnimatePresence>
            {given && (
              <motion.footer
                initial={calm ? { opacity: 0 } : { y: 80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="shrink-0 rounded-t-[28px] bg-[#232326] shadow-[0_-12px_40px_rgb(0_0_0/.5)]"
              >
                <div className="mx-auto w-full max-w-md px-6 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                  <div role="status">
                    <p className="text-lg font-semibold" style={{ color: given === q.right ? GOOD : BAD }}>{given === q.right ? CHEERS[at % CHEERS.length] : `C'était : ${q.right}`}</p>
                    <p className="mt-1 leading-snug text-[#d1d1d6]">{q.why}</p>
                  </div>
                  <Button ref={next} size="lg" className="mt-4 w-full" onClick={forward}>{at + 1 === round.length ? "Voir mon score" : "Continuer"}</Button>
                </div>
              </motion.footer>
            )}
          </AnimatePresence>
        </>
      )}
    </main>
  )
}

const CHEERS = ["Exact !", "Bien vu !", "C'est ça !", "Parfait !", "Bravo !"]

function End({ score, total, record, missed, level, onAgain }: { score: number; total: number; record: boolean; missed: Question[]; level: Level; onAgain: () => void }) {
  const title = score === total ? "Sans faute !" : score >= total * 0.8 ? "Très beau score" : score >= total * 0.5 ? "Bien joué" : "Ça vient doucement"
  const up = score >= total * 0.8 && LEVELS.find((l) => l.id === level + 1)
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-6 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex flex-1 flex-col justify-center py-8">
          <motion.p initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 16 }} className="text-center text-7xl font-semibold tracking-tight tabular-nums">
            {score}<span className="text-4xl text-muted-foreground"> sur {total}</span>
          </motion.p>
          <h2 className="mt-3 text-center text-2xl">{title}</h2>
          {record && score > 0 && <p className="mt-1 text-center text-muted-foreground">C'est ton record à ce niveau.</p>}
          {missed.length > 0 && (
            <section className="mt-8">
              <h3 className="px-1 font-semibold">À retenir</h3>
              <ul className="mt-2 rounded-3xl bg-card px-5">
                {missed.map((q) => (
                  <li key={q.id} className="border-b py-3.5 last:border-0">
                    <p className="text-[15px] text-muted-foreground">{q.text}</p>
                    <p className="font-medium">{q.right}</p>
                    <p className="text-[15px] text-[#d1d1d6]"><Explain>{q.why}</Explain></p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <Button size="lg" className="w-full" onClick={() => (up ? swap(`${HOME}/quiz/${up.id}`) : onAgain())}>{up ? `Passer au niveau ${up.name}` : "Rejouer"}</Button>
        <Button variant="ghost" size="lg" className="mt-1 w-full" onClick={() => (up ? onAgain() : back(`${HOME}/quiz`))}>{up ? "Rejouer ce niveau" : "Terminer"}</Button>
      </div>
    </div>
  )
}
