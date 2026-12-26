import { safeStorage } from '../lib/storage'
import { PGliteWorker } from '@electric-sql/pglite/worker'
import { PGlite, type Results } from '@electric-sql/pglite'
import wasmUrl from 'pglite-asset/wasm?url'
import dataUrl from 'pglite-asset/data?url'
import seedSql from './seed.sql?raw'
import { BOOT_CHANNEL, type BootProgress } from './boot-channel'

const bootChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(BOOT_CHANNEL) : null
const reportBoot = (p: BootProgress) => bootChannel?.postMessage(p)

// Plain OPFS directory name; the worker builds the filesystem itself so it can
// size the access-handle pool. See src/db/pglite-worker.ts.
const DATA_DIR = 'pg-sandbox'
// v2: starter seed data added in 0.9.0; existing empty databases (seeded with
// the previous placeholder) are re-checked and seeded, non-empty ones untouched.
const SEEDED_KEY = 'pgs.seeded.v2'

export type Column = {
  name: string
  type: string
  nullable: boolean
  default: string | null
  isPrimaryKey: boolean
  references: string | null
}

export type Relation = {
  schema: string
  name: string
  kind: 'table' | 'view' | 'matview'
  columns: Column[]
}

type Db = PGliteWorker | PGlite
let dbPromise: Promise<Db> | null = null
let activeWorker: Worker | null = null
export let storageMode = 'OPFS'
const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const locks = typeof navigator.locks?.request === 'function'
function deadline<T>(promise: Promise<T>, ms = 20000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('انتهت مهلة تشغيل PostgreSQL')), ms)
    promise.then(v => { clearTimeout(timer); resolve(v) }, e => { clearTimeout(timer); reject(e) })
  })
}
async function openWorker(dataDir: string, file?: File): Promise<PGliteWorker> {
  const w = spawn()
  try {
    const db = await deadline((async () => {
      const instance = await PGliteWorker.create(w, { dataDir, ...(file ? { loadDataDir: file } : {}) })
      await instance.waitReady
      return instance
    })())
    activeWorker = w
    return db
  } catch (e) { w.terminate(); throw e }
}
async function createMemory(file?: File): Promise<PGlite> {
  const [pgliteWasmModule, fsBundle] = await deadline(Promise.all([
    fetch(wasmUrl).then(async r => { if (!r.ok) throw new Error('WASM download failed'); return WebAssembly.compile(await r.arrayBuffer()) }),
    fetch(dataUrl).then(r => { if (!r.ok) throw new Error('Data download failed'); return r.blob() }),
  ]))
  return new PGlite({ dataDir: 'memory://', pgliteWasmModule, fsBundle, ...(file ? { loadDataDir: file } : {}) })
}
async function openPersistent(): Promise<{ db: Db; mode: string }> {
  // Keep the original desktop data directory intact. Alternate storage never deletes it.
  if (locks && typeof BroadcastChannel !== 'undefined' && !mobile && typeof navigator.storage?.getDirectory === 'function') {
    try { return { db: await openWorker(DATA_DIR), mode: 'OPFS' } } catch { /* try compatible storage */ }
  }
  if (locks && typeof BroadcastChannel !== 'undefined' && typeof indexedDB !== 'undefined') {
    return { db: await openWorker('idb://pg-sandbox-mobile'), mode: 'IndexedDB' }
  }
  throw new Error('persistent storage unavailable')
}
async function openMemory(): Promise<Db> {
  reportBoot({ phase: 'starting' })
  const db = await createMemory()
  try { await deadline(db.waitReady); return db } catch (e) { void db.close().catch(() => {}); throw e }
}
async function openDb(): Promise<Db> {
  // Persistent storage gets a head start. If it stalls (locked by another
  // tab, slow OPFS/IndexedDB), race a memory engine so Run never stays
  // disabled for the full sequential timeouts; first ready wins and the
  // loser is closed. Persistent data on disk is never deleted.
  const persistent = openPersistent()
  const winner = await deadline(new Promise<{ db: Db; mode: string }>((resolve, reject) => {
    let settled = false
    let failures = 0
    const win = (v: { db: Db; mode: string }) => { if (!settled) { settled = true; resolve(v) } }
    const fail = (e: unknown) => { if (!settled && ++failures >= 2) { settled = true; reject(e instanceof Error ? e : new Error('تعذّر تشغيل محرك SQL')) } }
    const memory = () => openMemory().then(db => {
      if (settled) { void db.close().catch(() => {}); return }
      win({ db, mode: 'Memory' })
      persistent.then(({ db: late }) => { void late.close().catch(() => {}); activeWorker?.terminate() }, () => {})
    }, fail)
    persistent.then(win, () => { if (!settled) memory() })
    setTimeout(() => { if (!settled) memory() }, 4000)
  }), 40000)
  storageMode = winner.mode
  return winner.db
}

function spawn() {
  return new Worker(new URL('./pglite-worker.ts', import.meta.url), {
    type: 'module',
  })
}

export function getDb(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await deadline(openDb(), 45000)
      if (storageMode === 'Memory' || !safeStorage.getItem(SEEDED_KEY)) {
        const { rows } = await db.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM pg_class c
             JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m')`,
        )
        if (rows[0].n === 0) {
          reportBoot({ phase: 'seeding' })
          await db.exec(seedSql)
        }
        safeStorage.setItem(SEEDED_KEY, '1')
      }
      reportBoot({ phase: 'ready' })
      return db
    })()
    // A failed boot must not stay cached, or retrying is impossible.
    dbPromise.catch(() => {
      dbPromise = null
    })
  }
  return dbPromise
}

/** Runs one or more statements. Returns one result set per statement. */
export async function runSql(sql: string): Promise<Results[]> {
  const db = await getDb()
  const results = await db.exec(sql)
  return results
}

/** Drops every user schema, leaving an empty public schema. */
export async function clearDb(): Promise<void> {
  const db = await getDb()
  const { rows } = await db.query<{ nspname: string }>(
    `SELECT nspname FROM pg_namespace
      WHERE nspname NOT IN ('information_schema','pg_catalog','pg_toast')
        AND nspname NOT LIKE 'pg_temp%' AND nspname NOT LIKE 'pg_toast_temp%'`,
  )
  for (const { nspname } of rows) {
    await db.exec(`DROP SCHEMA IF EXISTS "${nspname}" CASCADE`)
  }
  await db.exec(`CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO public;`)
  // Keep the flag set so an empty database survives a reload instead of reseeding.
  safeStorage.setItem(SEEDED_KEY, '1')
}

/** Wipes every user schema and restores the starter dataset. */
export async function resetDb(): Promise<void> {
  const db = await getDb()
  await clearDb()
  await db.exec(seedSql)
}

const SCHEMA_SQL = `
SELECT
  n.nspname AS schema,
  c.relname AS name,
  c.relkind AS relkind,
  a.attname AS column,
  format_type(a.atttypid, a.atttypmod) AS type,
  NOT a.attnotnull AS nullable,
  pg_get_expr(d.adbin, d.adrelid) AS "default",
  a.attnum AS ordinal,
  EXISTS (
    SELECT 1 FROM pg_constraint pk
     WHERE pk.conrelid = c.oid AND pk.contype = 'p' AND a.attnum = ANY (pk.conkey)
  ) AS is_pk,
  (
    SELECT cf.relname || '.' || af.attname
      FROM pg_constraint fk
      JOIN pg_class cf ON cf.oid = fk.confrelid
      JOIN pg_attribute af ON af.attrelid = fk.confrelid AND af.attnum = fk.confkey[1]
     WHERE fk.conrelid = c.oid AND fk.contype = 'f' AND a.attnum = ANY (fk.conkey)
     LIMIT 1
  ) AS refs
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
WHERE c.relkind IN ('r','p','v','m')
  AND n.nspname NOT IN ('pg_catalog','information_schema')
  AND n.nspname NOT LIKE 'pg_toast%'
ORDER BY n.nspname, c.relname, a.attnum
`

type SchemaRow = {
  schema: string
  name: string
  relkind: string
  column: string
  type: string
  nullable: boolean
  default: string | null
  is_pk: boolean
  refs: string | null
}

export async function loadSchema(): Promise<Relation[]> {
  const db = await getDb()
  const { rows } = await db.query<SchemaRow>(SCHEMA_SQL)
  const byKey = new Map<string, Relation>()
  for (const r of rows) {
    const key = `${r.schema}.${r.name}`
    let rel = byKey.get(key)
    if (!rel) {
      rel = {
        schema: r.schema,
        name: r.name,
        kind: r.relkind === 'v' ? 'view' : r.relkind === 'm' ? 'matview' : 'table',
        columns: [],
      }
      byKey.set(key, rel)
    }
    rel.columns.push({
      name: r.column,
      type: r.type,
      nullable: r.nullable,
      default: r.default,
      isPrimaryKey: r.is_pk,
      references: r.refs,
    })
  }
  return [...byKey.values()]
}
export async function restoreProject(file: File): Promise<void> {
  const previous = await getDb()
  const oldWorker = activeWorker
  let restored: Db
  if (locks && typeof BroadcastChannel !== 'undefined') {
    restored = await openWorker('memory://', file)
  } else {
    restored = await createMemory(file)
    await deadline(restored.waitReady)
    activeWorker = null
  }
  dbPromise = Promise.resolve(restored)
  storageMode = 'Memory'
  // The previous database remains on disk. Imported projects are temporary until exported.
  try { await deadline(previous.close(), 3000) } catch { /* release old worker below */ }
  oldWorker?.terminate()
}
