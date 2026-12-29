import { useSyncExternalStore } from "react"
import { ANY_FREE, parseAnswer, pickModels, QUESTION, type Model } from "./ask"
import { local } from "./db"
import type { Reading } from "./label"

/** L'IA de l'utilisateur, reliée par son compte OpenRouter gratuit. L'accès reste sur l'appareil. */
const SITE = "https://openrouter.ai"

let key: string | null = null
const listeners = new Set<() => void>()
function setKey(next: string | null) {
  key = next
  listeners.forEach((l) => l())
  return local.setMeta("ai", next)
}
export const useAi = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => key !== null,
  )
export const aiReady = () => key !== null && navigator.onLine
export const disconnectAi = () => setKey(null)

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

type Pending = { verifier: string; route: string; at: number }

/** Part demander l'accord de l'utilisateur, puis revient sur le même écran. */
export async function connectAi() {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)))
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))))
  await local.setMeta("ai-pending", { verifier, route: location.hash, at: Date.now() } satisfies Pending)
  const url = new URL("/auth", SITE)
  url.searchParams.set("callback_url", location.origin + location.pathname)
  url.searchParams.set("code_challenge", challenge)
  url.searchParams.set("code_challenge_method", "S256")
  location.assign(url)
}

/** Au démarrage : retrouve l'accès, ou termine la connexion au retour d'OpenRouter. */
export async function startAi(): Promise<"connected" | "failed" | null> {
  key = (await local.meta<string | null>("ai")) ?? null
  const code = new URLSearchParams(location.search).get("code")
  if (!code) return null
  const pending = await local.meta<Pending | null>("ai-pending")
  await local.setMeta("ai-pending", null)
  history.replaceState(null, "", location.pathname + (pending?.route || "#/"))
  if (!pending || Date.now() - pending.at > 1_800_000) return "failed"
  try {
    const res = await fetch(`${SITE}/api/v1/auth/keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, code_verifier: pending.verifier, code_challenge_method: "S256" }),
      signal: AbortSignal.timeout(15_000),
    })
    const got = res.ok ? ((await res.json()) as { key?: unknown }).key : null
    if (typeof got !== "string" || !got) return "failed"
    await setKey(got)
    return "connected"
  } catch {
    return "failed"
  }
}


/** Les modèles gratuits changent souvent : on prend ceux du moment qui savent lire une image. */
let models: Promise<string[]> | null = null
const freeModels = () =>
  (models ??= fetch(`${SITE}/api/v1/models`, { signal: AbortSignal.timeout(8_000) })
    .then(async (r) => pickModels(((await r.json()) as { data: Model[] }).data))
    .catch(() => {
      models = null
      return [ANY_FREE]
    }))

/** Raison lisible par l'utilisateur. */
export class AiError extends Error {}

type Answer = { choices?: { message?: { content?: unknown } }[]; error?: { message?: string } }

/** Interroge un seul modèle. `null` : pas de réponse utilisable, un autre peut réussir. */
async function askOne(model: string, photos: string[]): Promise<Reading | null> {
  let res: Response
  let body: Answer | null
  try {
    res = await fetch(`${SITE}/api/v1/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [{ role: "user", content: [{ type: "text", text: QUESTION }, ...photos.map((url) => ({ type: "image_url", image_url: { url } }))] }],
      }),
      signal: AbortSignal.timeout(30_000),
    })
    body = (await res.json().catch(() => null)) as Answer | null
  } catch {
    return null
  }
  if (res.status === 401) {
    await disconnectAi()
    throw new AiError("L'IA n'est plus reliée. Reconnecte-la.")
  }
  // La limite du compte vaut pour tous les modèles ; un modèle saturé ne concerne que lui.
  if (res.status === 429 && /per-day/.test(body?.error?.message ?? "")) throw new AiError("Limite gratuite du jour atteinte. L'IA revient demain.")
  if (res.status === 404 && /data policy|privacy/i.test(body?.error?.message ?? ""))
    throw new AiError("Autorise les modèles gratuits dans les réglages de confidentialité d'OpenRouter.")
  const answer = body?.choices?.[0]?.message?.content
  return typeof answer === "string" ? parseAnswer(answer) : null
}

/** Essaie les modèles l'un après l'autre jusqu'à une vraie réponse. */
export async function askAi(photos: string[]): Promise<Reading> {
  for (const model of await freeModels()) {
    const reading = await askOne(model, photos)
    if (reading) return reading
  }
  throw new AiError("Les IA gratuites sont saturées pour le moment.")
}
