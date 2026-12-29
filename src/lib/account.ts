import type { SupabaseClient } from "@supabase/supabase-js"
import { useSyncExternalStore } from "react"
import { SUPABASE_KEY, SUPABASE_URL } from "@/config"
import { local } from "./db"
import { onWrite, placeHomeless, reload } from "./store"
import { exchange, type Remote, type RemoteRow } from "./sync"

export type Account = {
  available: boolean
  email: string | null
  status: "idle" | "syncing" | "error"
  lastSync: number | null
}

let account: Account = {
  available: Boolean(SUPABASE_URL && SUPABASE_KEY),
  email: null,
  status: "idle",
  lastSync: null,
}
const listeners = new Set<() => void>()
const set = (patch: Partial<Account>) => {
  account = { ...account, ...patch }
  listeners.forEach((fn) => fn())
}

export const useAccount = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => account,
  )

// Chargé seulement si la synchronisation est configurée.
let clientPromise: Promise<SupabaseClient> | null = null
const client = () =>
  (clientPromise ??= import("@supabase/supabase-js").then((m) => m.createClient(SUPABASE_URL, SUPABASE_KEY)))

const PAGE = 50

function remoteFor(sb: SupabaseClient): Remote {
  return {
    async pull(cursor) {
      let q = sb.from("records").select("id,kind,data,updated_at,deleted,synced_at").order("synced_at").limit(PAGE)
      if (cursor) q = q.gt("synced_at", cursor)
      const { data, error } = await q
      if (error) throw error
      return {
        rows: data as unknown as RemoteRow[],
        cursor: data.length ? (data[data.length - 1].synced_at as string) : null,
        more: data.length === PAGE,
      }
    },
    async push(rows) {
      const { error } = await sb.from("records").upsert(rows, { onConflict: "user_id,id" })
      if (error) throw error
    },
  }
}

let running: Promise<void> | null = null
let again = false

export function syncNow(): Promise<void> {
  if (!account.available || !account.email) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  running = run().finally(() => {
    running = null
    if (again) {
      again = false
      void syncNow()
    }
  })
  return running
}

async function run() {
  set({ status: "syncing" })
  try {
    const sb = await client()
    const { data } = await sb.auth.getSession()
    if (!data.session) return set({ status: "idle", email: null })
    const user = data.session.user.id
    if ((await local.meta<string>("user")) !== user) {
      await local.setMeta("cursor", null)
      await local.markAllDirty()
      await local.setMeta("user", user)
    }
    const start = (await local.meta<string | null>("cursor")) ?? null
    const { cursor, received } = await exchange(local, remoteFor(sb), start)
    await local.setMeta("cursor", cursor)
    if (received) await reload()
    set({ status: "idle", lastSync: Date.now() })
    if (start === null) await placeHomeless()
  } catch (e) {
    console.warn("Synchronisation impossible", e)
    set({ status: "error" })
  }
}

export async function sendCode(email: string) {
  const { error } = await (await client()).auth.signInWithOtp({ email })
  if (error) throw error
}

export async function verifyCode(email: string, token: string) {
  const { error } = await (await client()).auth.verifyOtp({ email, token, type: "email" })
  if (error) throw error
  set({ email })
  await syncNow()
}

export async function signOut() {
  await (await client()).auth.signOut({ scope: "local" })
  set({ email: null, status: "idle", lastSync: null })
}

export async function startAccount() {
  if (!account.available) return
  let timer: ReturnType<typeof setTimeout>
  onWrite(() => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 800)
  })
  window.addEventListener("online", () => void syncNow())
  document.addEventListener("visibilitychange", () => void syncNow())
  const { data } = await (await client()).auth.getSession()
  if (data.session) {
    set({ email: data.session.user.email ?? "" })
    await syncNow()
  }
}

/** L'IA passe par le compte : c'est lui qui protège la clé. */
export const canAsk = () => account.available && Boolean(account.email) && navigator.onLine

export async function askLabel(photos: string[]): Promise<unknown> {
  const { data, error } = await (await client()).functions.invoke("lire-etiquette", {
    body: { photos: photos.map((p) => p.slice(p.indexOf(",") + 1)) },
    signal: AbortSignal.timeout(45_000),
  })
  if (error) throw error
  return data
}
