import { Sparkles } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { connectAi, disconnectAi, useAi } from "@/lib/ai"

/** Relier une IA gratuite : un lien, une seule fois. */
export function AiCard({ before, scanned }: { before?: () => Promise<void>; scanned?: boolean }) {
  const on = useAi()
  const [busy, setBusy] = useState(false)

  if (on)
    return (
      <div className="space-y-4">
        <p>IA reliée. <span className="text-muted-foreground">Elle lit tes photos d'étiquettes.</span></p>
        <Button type="button" variant="ghost" onClick={() => void disconnectAi()}>Délier</Button>
      </div>
    )

  async function connect() {
    setBusy(true)
    try {
      await before?.()
      await connectAi()
    } catch {
      toast("Connexion impossible pour le moment.")
    }
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      {scanned && <p>Lu sans IA, c'est peu fiable. Relie-la une fois : je relis cette photo juste après.</p>}
      <Button type="button" variant={scanned ? "default" : "outline"} className="w-full" disabled={busy} onClick={() => void connect()}>
        <Sparkles /> Relier une IA gratuite
      </Button>
      <p className="text-sm text-muted-foreground">
        Une seule fois, avec un compte OpenRouter gratuit. Elle reconnaît ensuite tes bouteilles ici. Tes photos d'étiquettes lui sont envoyées et peuvent servir à l'améliorer.
      </p>
    </div>
  )
}
