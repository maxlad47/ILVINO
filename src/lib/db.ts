import { openDB, type DBSchema } from "idb"

export type Kind = "cellar" | "wine" | "tasting" | "photo"

export type LocalRecord = {
  id: string
  kind: Kind
  data: unknown
  updatedAt: number
  deleted: boolean
  /** 1 tant que la modification n'est pas envoyée (indexable, contrairement à un booléen). */
  dirty: 0 | 1
}

interface Schema extends DBSchema {
  records: { key: string; value: LocalRecord; indexes: { dirty: number; kind: string } }
  meta: { key: string; value: unknown }
}

const db = openDB<Schema>("ilvino", 1, {
  upgrade(d) {
    const s = d.createObjectStore("records", { keyPath: "id" })
    s.createIndex("dirty", "dirty")
    s.createIndex("kind", "kind")
    d.createObjectStore("meta")
  },
})

export const local = {
  ofKind: async (kind: Kind) => (await db).getAllFromIndex("records", "kind", kind),
  get: async (id: string) => (await db).get("records", id),
  dirty: async () => (await db).getAllFromIndex("records", "dirty", 1),

  /** Écrit plusieurs changements d'un bloc ; `data: null` supprime. */
  async write(changes: { id: string; kind: Kind; data: unknown }[]) {
    const tx = (await db).transaction("records", "readwrite")
    for (const c of changes) {
      const old = await tx.store.get(c.id)
      await tx.store.put({
        ...c,
        deleted: c.data === null,
        updatedAt: Math.max(Date.now(), (old?.updatedAt ?? 0) + 1),
        dirty: 1,
      })
    }
    await tx.done
  },

  /** Relit et remplace dans la même transaction, pour ne pas perdre une saisie en cours. */
  async update(ids: string[], fn: (id: string, old: LocalRecord | undefined) => LocalRecord | undefined) {
    const tx = (await db).transaction("records", "readwrite")
    for (const id of ids) {
      const next = fn(id, await tx.store.get(id))
      if (next) await tx.store.put(next)
    }
    await tx.done
  },

  async markAllDirty() {
    const tx = (await db).transaction("records", "readwrite")
    for (const r of await tx.store.getAll()) await tx.store.put({ ...r, dirty: 1 })
    await tx.done
  },

  meta: async <T>(key: string) => (await db).get("meta", key) as Promise<T | undefined>,
  setMeta: async (key: string, value: unknown) => void (await (await db).put("meta", value, key)),
}
