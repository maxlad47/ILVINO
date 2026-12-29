import { motion } from "motion/react"
import { TASTE, type Taste, type TasteKey } from "@/data/guide"
import { cn } from "@/lib/utils"

/** Le goût d'un vin : un point entre deux mots. */
export function TasteBars({ taste, only, className }: { taste: Taste; only?: TasteKey[]; className?: string }) {
  return (
    <ul className={cn("space-y-4", className)}>
      {TASTE.filter((t) => taste[t.key] !== null && (!only || only.includes(t.key))).map((t) => (
        <TasteBar key={t.key} from={t.from} to={t.to} value={taste[t.key]!} />
      ))}
    </ul>
  )
}

function TasteBar({ from, to, value }: { from: string; to: string; value: number }) {
  // Le mot le plus proche du point ressort.
  const tone = (on: boolean) => (on ? "text-foreground" : "text-muted-foreground")
  return (
    <li>
      <span className="sr-only">{`De ${from.toLowerCase()} à ${to.toLowerCase()} : ${value} sur 5`}</span>
      <div aria-hidden>
        <div className="flex justify-between text-sm">
          <span className={tone(value < 3)}>{from}</span>
          <span className={tone(value > 3)}>{to}</span>
        </div>
        <div className="relative mt-2 h-1.5 rounded-full bg-white/14">
          <motion.span
            className="absolute top-1/2 size-4 -translate-1/2 rounded-full bg-foreground shadow-[0_0_14px_rgb(255_255_255/.35)]"
            initial={{ left: "50%" }}
            viewport={{ once: true }}
            whileInView={{ left: `${4 + (value - 1) * 23}%` }}
            transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.1 }}
          />
        </div>
      </div>
    </li>
  )
}

export const TastePanel = ({ taste, className }: { taste: Taste; className?: string }) => (
  <section aria-label="Le goût" className={cn("rounded-3xl bg-card p-5", className)}>
    <p className="mb-4 text-sm text-muted-foreground">Le goût</p>
    <TasteBars taste={taste} />
  </section>
)
