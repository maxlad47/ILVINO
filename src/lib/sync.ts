import type { Kind, LocalRecord } from "./db"

export type RemoteRow = { id: string; kind: Kind; data: unknown; updated_at: number; deleted: boolean }

export type Remote = {
  pull(cursor: string | null): Promise<{ rows: RemoteRow[]; cursor: string | null; more: boolean }>
  push(rows: RemoteRow[]): Promise<void>
}

export type LocalStore = {
  dirty(): Promise<LocalRecord[]>
  update(ids: string[], fn: (id: string, old: LocalRecord | undefined) => LocalRecord | undefined): Promise<void>
}

/**
 * Récupère puis envoie. La modification la plus récente gagne, sauf au premier
 * échange d'un appareil : la cave déjà en ligne remplace celle de l'appareil.
 */
export async function exchange(local: LocalStore, remote: Remote, start: string | null) {
  let cursor = start
  let received = 0
  for (;;) {
    const page = await remote.pull(cursor)
    const byId = new Map(page.rows.map((r) => [r.id, r]))
    await local.update([...byId.keys()], (id, old) => {
      const r = byId.get(id)!
      const forced = start === null && r.kind === "cellar"
      if (old && !forced && old.updatedAt > r.updated_at) return undefined
      if (old && old.updatedAt === r.updated_at && !old.dirty) return undefined
      received++
      return { id, kind: r.kind, data: r.data, updatedAt: r.updated_at, deleted: r.deleted, dirty: 0 }
    })
    cursor = page.cursor ?? cursor
    if (!page.more) break
  }

  const dirty = await local.dirty()
  // Petits lots : les photos pèsent lourd.
  for (let i = 0; i < dirty.length; i += 10) {
    const batch = dirty.slice(i, i + 10)
    await remote.push(
      batch.map((r) => ({ id: r.id, kind: r.kind, data: r.data, updated_at: r.updatedAt, deleted: r.deleted })),
    )
    const sent = new Map(batch.map((r) => [r.id, r.updatedAt]))
    await local.update([...sent.keys()], (id, old) =>
      old && old.updatedAt === sent.get(id) ? { ...old, dirty: 0 } : undefined,
    )
  }
  return { cursor, received }
}
