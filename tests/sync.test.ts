import { expect, test } from "vitest"
import type { LocalRecord } from "@/lib/db"
import { exchange, type LocalStore, type Remote, type RemoteRow } from "@/lib/sync"

function device() {
  const map = new Map<string, LocalRecord>()
  let cursor: string | null = null
  const store: LocalStore = {
    dirty: async () => [...map.values()].filter((r) => r.dirty),
    update: async (ids, fn) => ids.forEach((id) => { const r = fn(id, map.get(id)); if (r) map.set(id, r) }),
  }
  return {
    map,
    write: (id: string, data: unknown, updatedAt: number, kind: LocalRecord["kind"] = "wine") =>
      map.set(id, { id, kind, data, updatedAt, deleted: data === null, dirty: 1 }),
    sync: async (r: Remote) => { cursor = (await exchange(store, r, cursor)).cursor },
  }
}

function server(page = 2): Remote {
  const rows = new Map<string, RemoteRow & { seq: number }>()
  let seq = 0
  return {
    async pull(cursor) {
      const all = [...rows.values()].filter((r) => r.seq > Number(cursor ?? 0)).sort((a, b) => a.seq - b.seq)
      const got = all.slice(0, page)
      return { rows: got, cursor: got.length ? String(got[got.length - 1].seq) : null, more: got.length === page }
    },
    async push(list) {
      for (const r of list) if ((rows.get(r.id)?.updated_at ?? 0) <= r.updated_at) rows.set(r.id, { ...r, seq: ++seq })
    },
  }
}

test("deux appareils convergent, la modification la plus récente gagne", async () => {
  const [a, b, s] = [device(), device(), server()]
  for (let i = 0; i < 15; i++) a.write(`w${i}`, i, 10)
  await a.sync(s); await b.sync(s)
  expect(b.map.size).toBe(15)
  a.write("w1", "a", 20); b.write("w1", "b", 30); b.write("w2", null, 25)
  await a.sync(s); await b.sync(s); await a.sync(s)
  expect(a.map.get("w1")!.data).toBe("b")
  expect(a.map.get("w2")!.deleted).toBe(true)
  expect([...a.map.values(), ...b.map.values()].some((r) => r.dirty)).toBe(false)
})

test("un nouvel appareil adopte la cave en ligne et garde ses propres vins", async () => {
  const [a, b, s] = [device(), device(), server()]
  a.write("cellar", "maison", 10, "cellar"); await a.sync(s)
  b.write("cellar", "neuve", 99, "cellar"); b.write("w", "vin", 99); await b.sync(s); await a.sync(s)
  expect(b.map.get("cellar")!.data).toBe("maison")
  expect(a.map.get("cellar")!.data).toBe("maison")
  expect(a.map.get("w")!.data).toBe("vin")
})

test("une saisie faite pendant l'envoi reste à envoyer", async () => {
  const [a, s] = [device(), server()]
  a.write("w", 1, 10)
  await a.sync({ ...s, push: async (r) => { await s.push(r); a.write("w", 2, 11) } })
  expect(a.map.get("w")).toMatchObject({ data: 2, dirty: 1 })
})
