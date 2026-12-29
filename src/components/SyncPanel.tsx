import { useState } from "react"
import { Field } from "@/components/Field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { signIn, signOut, syncNow, useAccount } from "@/lib/account"

export function SyncPanel() {
  const account = useAccount()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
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
          <Button variant="ghost" onClick={() => (setPassword(""), void signOut())}>Se déconnecter</Button>
        </div>
      </div>
    )

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await signIn(email.trim(), password)
    } catch (e) {
      setError((e as { status?: number }).status === 400 ? "E-mail ou mot de passe incorrect." : "Connexion impossible pour le moment. Réessaie.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-muted-foreground">Facultatif : retrouve ta cave sur ton iPhone et ton ordinateur.</p>
      <Field label="E-mail" htmlFor="email">
        <Input id="email" required type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Mot de passe" htmlFor="password" error={error}>
        <Input id="password" required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" variant="outline" disabled={busy}>Se connecter</Button>
    </form>
  )
}
