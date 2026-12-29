import { useMemo, useState } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { explain, WORDS } from "@/data/words"

const AFTER = /^[.,;)]+/
const BEFORE = /\p{L}+['’]$/u

/** Un texte dont les mots du vin s'expliquent au toucher. */
export function Explain({ children }: { children: string }) {
  const pieces = useMemo(() => explain(children), [children])
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  if (pieces.every((p) => typeof p === "string")) return children
  return (
    <>
      {pieces.map((p, i) => {
        if (typeof p === "string") {
          const cut = typeof pieces[i - 1] === "object" ? p.replace(AFTER, "") : p
          return typeof pieces[i + 1] === "object" ? cut.replace(BEFORE, "") : cut
        }
        // « l' » et la ponctuation restent collés au mot en fin de ligne.
        const before = pieces[i - 1]
        const start = typeof before === "string" ? (before.match(BEFORE)?.[0] ?? "") : ""
        const after = pieces[i + 1]
        const end = typeof after === "string" ? (after.match(AFTER)?.[0] ?? "") : ""
        return (
          <span key={i} className="whitespace-nowrap">
            {start}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => (setIndex(p.index), setOpen(true))}
              className="relative inline text-left underline decoration-white/45 decoration-dotted decoration-2 underline-offset-4 after:absolute after:-inset-x-1 after:-inset-y-2 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-ring"
            >
              {p.text}
            </button>
            {end}
          </span>
        )
      })}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom">
          <SheetHeader className="pr-10 text-left">
            <SheetTitle>{WORDS[index].word}</SheetTitle>
            <SheetDescription className="pb-4 text-lg leading-snug text-foreground">{WORDS[index].say}</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  )
}
