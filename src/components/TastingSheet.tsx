import { useState } from "react"
import { Field } from "@/components/Field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { today, type Tasting } from "@/lib/wine"

export type TastingInput = Pick<Tasting, "date" | "score" | "note">

type Props = {
  title: string
  description: string
  initial?: TastingInput
  submitLabel: string
  onSubmit: (t: TastingInput) => void
  onDelete?: () => void
  onClose: () => void
}

export function TastingSheet({ title, description, initial, submitLabel, onSubmit, onDelete, onClose }: Props) {
  const [score, setScore] = useState(initial?.score?.toString().replace(".", ",") ?? "")
  const [note, setNote] = useState(initial?.note ?? "")
  const [date, setDate] = useState(initial?.date ?? today())
  const [error, setError] = useState("")

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const n = score.trim() === "" ? null : Number(score.replace(",", "."))
    if (n !== null && !(n >= 0 && n <= 20)) return setError("La note va de 0 à 20.")
    onSubmit({ score: n, note: note.trim(), date: date || today() })
  }

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" onOpenAutoFocus={(e) => e.preventDefault()}>
        <SheetTitle className="pr-10">{title}</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
        <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Note sur 20" htmlFor="score" error={error}>
              <Input id="score" inputMode="decimal" autoComplete="off" value={score} aria-invalid={!!error} aria-describedby={error ? "score-error" : undefined} onChange={(e) => (setScore(e.target.value), setError(""))} />
            </Field>
            <Field label="Date" htmlFor="date">
              <Input id="date" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
          <Field label="Commentaire" htmlFor="note">
            <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full">
            {submitLabel}
          </Button>
          {onDelete && (
            <Button type="button" variant="ghost" className="w-full text-destructive" onClick={onDelete}>
              Supprimer du journal
            </Button>
          )}
        </form>
      </SheetContent>
    </Sheet>
  )
}
