import { ClipboardPaste, Copy, Sparkles } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { askOutside, parseAnswer, QUESTION } from "@/lib/ask"
import type { Reading } from "@/lib/label"

type Props = { photos: string[]; waiting: boolean; onAsk: () => Promise<void>; onAnswer: (r: Reading) => void }

/** Faire reconnaître la bouteille par l'appli d'IA déjà installée. */
export function AskCard({ photos, waiting, onAsk, onAnswer }: Props) {
  const [byHand, setByHand] = useState(false)
  const canShare = Boolean(navigator.canShare?.({ files: [new File([], "vin.jpg", { type: "image/jpeg" })] }))

  function use(text: string) {
    const reading = parseAnswer(text)
    if (reading) return onAnswer(reading)
    toast("Je n'ai pas reconnu la réponse. Copie tout le bloc de texte de l'IA.")
  }

  async function ask() {
    // Gardé avant de quitter l'app : l'iPhone peut la fermer entre-temps.
    void onAsk()
    const result = await askOutside(photos)
    if (result === "copied") toast(canShare ? "Question copiée" : "Question copiée. Colle-la dans ton IA avec la photo.")
  }

  async function paste() {
    try {
      const text = await navigator.clipboard.readText()
      if (text.trim() && text !== QUESTION) return use(text)
      toast("Copie d'abord la réponse de l'IA.")
    } catch {
      setByHand(true)
    }
  }

  if (!waiting)
    return (
      <div className="mb-8">
        <Button type="button" variant="outline" className="w-full" onClick={() => void ask()}>
          <Sparkles /> Demander à ChatGPT
        </Button>
        <p className="mt-2 text-center text-sm text-muted-foreground">Ou une autre IA de ton téléphone. Gratuit, la photo lui est envoyée.</p>
      </div>
    )

  return (
    <section aria-label="Réponse de l'IA" className="mb-8 space-y-4 rounded-3xl bg-card p-5">
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>Dans ton IA, colle la question si elle n'y est pas, puis envoie.</li>
        <li>Copie sa réponse et reviens ici.</li>
      </ol>
      {byHand ? (
        <Textarea
          aria-label="Réponse de l'IA"
          placeholder="Colle la réponse ici"
          onChange={(e) => {
            const reading = parseAnswer(e.target.value)
            if (reading) onAnswer(reading)
          }}
        />
      ) : (
        <Button type="button" className="w-full" onClick={() => void paste()}>
          <ClipboardPaste /> Coller la réponse
        </Button>
      )}
      <div className="flex flex-wrap justify-center gap-x-2">
        <Button type="button" variant="ghost" onClick={() => void ask()}><Sparkles /> Renvoyer</Button>
        <Button type="button" variant="ghost" onClick={() => void navigator.clipboard.writeText(QUESTION).then(() => toast("Question copiée"))}><Copy /> Copier la question</Button>
      </div>
    </section>
  )
}
