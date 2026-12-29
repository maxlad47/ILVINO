import { useState } from "react"
import { Field } from "@/components/Field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { sendCode, signOut, syncNow, useAccount, verifyCode } from "@/lib/account"

export function SyncPanel() {
  const account = useAccount()
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  if (!account.available)
    return <p className="text-muted-foreground">Ta cave est enregistrée sur cet appareil. La synchronisation n'est pas encore activée.</p>

  if (account.email !== null)
    return (
      <div className="space-y-4">
        <p>
          Connecté avec {account.email}.{" "}
          <span className="text-muted-foreground" role="status">
            {account.status === "syncing" && "Synchronisation en cours…"}
            {account.status === "error" && "Dernier échange impossible. Tes données restent sur cet appareil."}
            {account.status === "idle" && account.lastSync && "Cave à jour."}
          </span>
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => void syncNow()}>Synchroniser</Button>
          <Button variant="ghost" onClick={() => (setSent(false), void signOut())}>Se déconnecter</Button>
        </div>
      </div>
    )

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      if (sent) await verifyCode(email.trim(), code.trim())
      else {
        await sendCode(email.trim())
        setSent(true)
      }
    } catch {
      setError(sent ? "Code incorrect ou expiré." : "Envoi impossible. Vérifie l'adresse et ta connexion, puis réessaie.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-muted-foreground">
        {sent ? `Saisis le code envoyé à ${email}.` : "Facultatif : retrouve ta cave sur ton iPhone et ton ordinateur."}
      </p>
      {sent ? (
        <Field label="Code reçu" htmlFor="code" error={error}>
          <Input id="code" required inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
      ) : (
        <Field label="E-mail" htmlFor="email" error={error}>
          <Input id="email" required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="outline" disabled={busy}>{sent ? "Se connecter" : "Recevoir un code"}</Button>
        {sent && <Button type="button" variant="ghost" onClick={() => (setSent(false), setCode(""), setError(""))}>Changer d'adresse</Button>}
      </div>
    </form>
  )
}
