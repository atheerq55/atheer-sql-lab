import { safeStorage } from '../lib/storage'
import { PGliteWorker } from '@electric-sql/pglite/worker'
import { PGlite } from '@electric-sql/pglite'
import wasmUrl from 'pglite-asset/wasm?url'
import dataUrl from 'pglite-asset/data?url'
import seedSql from './seed.sql?raw'
import { BOOT_CHANNEL, type BootProgress } from './boot-channel'
import { execResultsToIndexed, type IndexedResult } from '../lib/resultModel'

export type { IndexedResult } from '../lib/resultModel'

const bootChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(BOOT_CHANNEL) : null
const reportBoot = (p: BootProgress) => bootChannel?.postMessage(p)

// Plain OPFS directory name; the worker builds the filesystem itself so it can
// size the access-handle pool. See src/db/pglite-worker.ts.
const DATA_DIR = 'pg-sandbox'
// v2: starter seed data added in 0.9.0; existing empty databases (seeded with
// the previous placeholder) are re-checked and seeded, non-empty ones untouched.
const SEEDED_KEY = 'pgs.seeded.v2'
// Set once the starter students/classes tables have been guaranteed (or the
// user deliberately emptied the database). After that, deleting those tables
// is respected across reloads instead of being undone on every boot.
const CURRICULUM_KEY = 'pgs.curriculum-tables.v1'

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

// ---------------------------------------------------------------------------
// One engine per browser profile — the "Leader changed" fix.
//
// PGlite's worker client elects a single leader per data directory across
// tabs. Every extra instance that joins the election (a second lab tab, or
// the hidden verification iframe that levels.html / feedback.html embed)
// can steal or lose leadership mid-operation, and the loser fails with
// "Leader changed, pending operation in indeterminate state".
//
// Three layers prevent that:
//  1. The verification iframe is loaded with ?engine=memory, so it boots a
//     private in-memory engine (same deterministic seed) and never joins
//     the persistent election at all.
//  2. A Web Lock is held for the page's lifetime by the one instance that
//     uses persistent storage. Any other tab that finds the lock taken
//     boots a private memory engine instead of fighting over leadership.
//  3. If a leader-change error still slips through (e.g. a stale tab
//     running an older build), the engine is torn down, rebooted once and
//     the failed operation retried — see withRecovery().
// ---------------------------------------------------------------------------
const EMBED_MEMORY = (() => {
  try { return new URLSearchParams(window.location.search).get('engine') === 'memory' } catch { return false }
})()
let forceMemory = EMBED_MEMORY
// Set for the one automatic memory-mode retry after a failed boot:
// engine assets are then fetched bypassing the HTTP cache, so a stale
// or half-downloaded wasm/data pair cannot fail the retry the same way.
let freshAssetsOnMemory = false
let rebootingForCancel = false

const ENGINE_LOCK = 'atheer-sql-lab-engine-v1'
let engineLockRelease: (() => void) | null = null
let engineLockPromise: Promise<boolean> | null = null
/** Resolves true when this page owns the persistent engine (or Web Locks
 *  are unavailable, in which case we keep the legacy behaviour). The lock
 *  itself is held until releaseEngineLock() resolves the hold promise or
 *  the page closes — Web Locks are released automatically when the tab
 *  dies, so a refresh or a closed tab can never leave the lock stuck.
 *
 *  ATH-FOCUSED-FIX (2026-12-29): the previous request combined
 *  { ifAvailable: true } with an AbortSignal — a combination the Web
 *  Locks spec forbids, so Chrome rejected every request with
 *  NotSupportedError and every tab (even a lone one) was told the lab
 *  was open in another tab. The options are now spec-valid on their own:
 *  ifAvailable alone decides instantly, and release is an explicit
 *  promise resolution instead of an abort. */
function acquireEngineLock(): Promise<boolean> {
  if (engineLockPromise) return engineLockPromise
  engineLockPromise = (async () => {
    if (typeof navigator === 'undefined' || typeof navigator.locks?.request !== 'function') return true
    let grant!: () => void
    const granted = new Promise<void>(r => { grant = r })
    let held = false
    const request = navigator.locks.request(
      ENGINE_LOCK,
      { ifAvailable: true },
      async (lock) => {
        if (!lock) return // another tab already owns the persistent engine
        held = true
        grant()
        // Never settling on its own is what keeps the lock for the page
        // lifetime; releaseEngineLock() resolves this promise, and the
        // browser drops the lock automatically if the tab goes away.
        await new Promise<void>(resolve => { engineLockRelease = resolve })
      },
    )
    const available = await Promise.race([
      granted.then(() => true),
      request.then(() => held, () => held),
    ])
    return available
  })()
  return engineLockPromise
}
function releaseEngineLock(): void {
  try { engineLockRelease?.() } catch { /* already released */ }
  engineLockRelease = null
  engineLockPromise = null
}

const LEADER_ERROR_RE = /leader changed|indeterminate state/i
export function isLeaderError(e: unknown): boolean {
  return e instanceof Error && LEADER_ERROR_RE.test(e.message)
}

// ATH-EXT-FIX (2026-12-29): a second tab must never silently boot a
// private memory engine — students mistook the temporary mode for the
// real lab and lost their tables on close. Losing the engine lock is
// therefore a hard, visible stop: getDb() rethrows this error untouched
// and App.tsx renders the duplicate-tab card. No engine starts in the
// blocked tab at all, and no stored data is touched.
export class DuplicateTabError extends Error {
  constructor() {
    super('المعمل مفتوح في تبويب آخر')
    this.name = 'DuplicateTabError'
  }
}
export function isDuplicateTabError(e: unknown): boolean {
  return e instanceof DuplicateTabError
}
const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const locks = typeof navigator.locks?.request === 'function'
function deadline<T>(promise: Promise<T>, ms = 12000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('انتهت مهلة تشغيل PostgreSQL')), ms)
    promise.then(v => { clearTimeout(timer); resolve(v) }, e => { clearTimeout(timer); reject(e) })
  })
}
async function openWorker(dataDir: string, file?: File): Promise<{ db: PGliteWorker; worker: Worker }> {
  const w = spawn()
  try {
    // 60s, not 12s: on a slow phone/network the ~5MB engine download plus
    // WASM compile legitimately takes longer, and the old short deadline
    // killed healthy boots (the boot-error card Atheer saw on her device).
    const db = await deadline((async () => {
      const instance = await PGliteWorker.create(w, { dataDir, ...(file ? { loadDataDir: file } : {}) })
      await instance.waitReady
      return instance
    })(), 60000)
    return { db, worker: w }
  } catch (e) { w.terminate(); throw e }
}
async function createMemory(file?: File): Promise<PGlite> {
  const init: RequestInit | undefined = freshAssetsOnMemory ? { cache: 'reload' } : undefined
  const [pgliteWasmModule, fsBundle] = await deadline(Promise.all([
    fetch(wasmUrl, init).then(async r => { if (!r.ok) throw new Error('WASM download failed'); return WebAssembly.compile(await r.arrayBuffer()) }),
    fetch(dataUrl, init).then(r => { if (!r.ok) throw new Error('Data download failed'); return r.blob() }),
  ]), 60000)
  return new PGlite({ dataDir: 'memory://', pgliteWasmModule, fsBundle, ...(file ? { loadDataDir: file } : {}) })
}
async function openPersistent(): Promise<{ db: Db; mode: string; worker: Worker }> {
  // Keep the original desktop data directory intact. Alternate storage never deletes it.
  if (locks && typeof BroadcastChannel !== 'undefined' && !mobile && typeof navigator.storage?.getDirectory === 'function') {
    try { const r = await openWorker(DATA_DIR); return { ...r, mode: 'OPFS' } } catch { /* try compatible storage */ }
  }
  if (locks && typeof BroadcastChannel !== 'undefined' && typeof indexedDB !== 'undefined') {
    const r = await openWorker('idb://pg-sandbox-mobile'); return { ...r, mode: 'IndexedDB' }
  }
  throw new Error('persistent storage unavailable')
}
async function openMemory(): Promise<Db> {
  reportBoot({ phase: 'starting' })
  const db = await createMemory()
  try { await deadline(db.waitReady, 60000); return db } catch (e) { void db.close().catch(() => {}); throw e }
}
async function openDb(): Promise<Db> {
  // Embedded verification instances and tabs that lost the engine lock get
  // a private memory engine: they must never join the persistent leader
  // election (see the note at the top of this section).
  if (forceMemory) {
    storageMode = 'Memory'
    return openMemory()
  }
  if (!(await acquireEngineLock())) {
    // Another tab already hosts the persistent engine. ATH-EXT-FIX
    // (2026-12-29): do NOT boot a private memory engine in this tab —
    // the temporary mode looked like the real lab and students lost
    // their tables on close. Block instead; App.tsx shows the
    // duplicate-tab card and this tab runs no engine at all.
    throw new DuplicateTabError()
  }
  // Persistent storage gets a head start. If it stalls (slow OPFS /
  // IndexedDB), race a memory engine so Run never stays disabled for the
  // full sequential timeouts; first ready wins and the loser is closed
  // gracefully (awaited close, then terminate of that exact worker) so a
  // half-dead leader is never yanked away mid-operation. Persistent data
  // on disk is never deleted.
  const persistent = openPersistent()
  const winner = await deadline(new Promise<{ db: Db; mode: string; worker: Worker | null }>((resolve, reject) => {
    let settled = false
    let failures = 0
    let memoryStarted = false
    const win = (v: { db: Db; mode: string; worker: Worker | null }) => { if (!settled) { settled = true; resolve(v) } }
    const fail = (e: unknown) => { if (!settled && ++failures >= 2) { settled = true; reject(e instanceof Error ? e : new Error('تعذّر تشغيل محرك SQL')) } }
    const memory = () => { if (memoryStarted) return; memoryStarted = true; openMemory().then(db => {
      if (settled) { void db.close().catch(() => {}); return }
      win({ db, mode: 'Memory', worker: null })
      persistent.then(async ({ db: late, worker: lateWorker }) => {
        try { await deadline(late.close(), 3000) } catch { /* close best-effort */ }
        if (activeWorker === lateWorker) activeWorker = null
        lateWorker.terminate()
      }, () => {})
    }, fail) }
    persistent.then(v => win({ ...v }), () => { if (!settled) memory() })
    // 15s head start for persistent storage (was 3s): racing a second engine
    // almost immediately doubled the 5MB download + WASM compile on slow
    // phones and starved both engines past their deadlines. Persistent
    // failure still starts memory at once via the handler above.
    setTimeout(() => { if (!settled) memory() }, 15000)
  }), 80000)
  storageMode = winner.mode
  activeWorker = winner.worker
  if (winner.mode === 'Memory') {
    // We hold the engine lock but ended up on a memory engine (persistent
    // storage lost the race). Free the lock so another tab can still host
    // the persistent engine instead of everyone degrading to memory.
    releaseEngineLock()
  }
  return winner.db
}

/** Tears the current engine down (worker included) so getDb() reboots. */
async function teardownEngine(): Promise<void> {
  const pending = dbPromise
  dbPromise = null
  if (pending) {
    try {
      const db = await pending
      try { await deadline(db.close(), 2500) } catch { /* close best-effort */ }
    } catch { /* boot had failed; nothing to close */ }
  }
  activeWorker?.terminate()
  activeWorker = null
}

/**
 * Runs an operation against the shared engine. If PGlite reports a leader
 * change ("Leader changed, pending operation in indeterminate state") the
 * engine session is considered poisoned: it is torn down, rebooted once,
 * and the operation retried exactly once on the fresh session.
 */
export async function withRecovery<T>(op: (db: Db) => Promise<T>): Promise<T> {
  const db = await getDb()
  try {
    return await op(db)
  } catch (e) {
    // A deliberate cancel/timeout reboot must not retry the heavy query.
    if (!isLeaderError(e) || rebootingForCancel) throw e
    await teardownEngine()
    const fresh = await getDb()
    return op(fresh)
  }
}

function spawn() {
  return new Worker(new URL('./pglite-worker.ts', import.meta.url), {
    type: 'module',
  })
}

const CURRICULUM_SQL = `
CREATE TABLE IF NOT EXISTS classes (
  id   INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS students (
  id       INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  name     TEXT NOT NULL,
  grade    INTEGER NOT NULL CHECK (grade BETWEEN 0 AND 100),
  class    TEXT NOT NULL,
  class_id INTEGER NOT NULL REFERENCES classes (id)
);
INSERT INTO classes (id, name)
SELECT * FROM (VALUES (1, 'الأول الثانوي'), (2, 'الثاني الثانوي'), (3, 'الثالث الثانوي')) AS v(id, name)
WHERE NOT EXISTS (SELECT 1 FROM classes);
INSERT INTO students (id, name, grade, class, class_id)
SELECT * FROM (VALUES
  (1, 'أحمد الغامدي', 95, 'الثالث الثانوي', 3),
  (2, 'سارة العمري', 88, 'الثالث الثانوي', 3),
  (3, 'محمد الشهري', 72, 'الثاني الثانوي', 2),
  (4, 'نورة الدوسري', 60, 'الأول الثانوي', 1),
  (5, 'خالد القحطاني', 59, 'الأول الثانوي', 1),
  (6, 'ريم الحربي', 91, 'الثاني الثانوي', 2),
  (7, 'فيصل المطيري', 45, 'الأول الثانوي', 1),
  (8, 'هند العتيبي', 77, 'الثالث الثانوي', 3),
  (9, 'عمر الزهراني', 83, 'الثاني الثانوي', 2),
  (10, 'ليان الشمري', 100, 'الثالث الثانوي', 3)) AS v(id, name, grade, class, class_id)
WHERE NOT EXISTS (SELECT 1 FROM students);
SELECT setval(pg_get_serial_sequence('classes', 'id'),
              COALESCE((SELECT max(id) FROM classes), 1),
              (SELECT max(id) FROM classes) IS NOT NULL);
SELECT setval(pg_get_serial_sequence('students', 'id'),
              COALESCE((SELECT max(id) FROM students), 1),
              (SELECT max(id) FROM students) IS NOT NULL);
`
async function ensureCurriculumTables(db: Db): Promise<void> {
  // Leveled exercises and instant feedback query students/classes. Databases
  // created before those tables existed in the seed never re-run the seed,
  // so guarantee the tables (and their fixed rows) once, then record that
  // with CURRICULUM_KEY: a later deliberate DROP TABLE or an emptied
  // "new project" database must stay deleted/empty across reloads. The
  // reset button (seed.sql) is how the starter tables come back. Memory
  // engines are seeded fresh from seed.sql, which already has the tables.
  if (storageMode !== 'Memory' && safeStorage.getItem(CURRICULUM_KEY)) return
  try {
    await db.exec(CURRICULUM_SQL)
    safeStorage.setItem(CURRICULUM_KEY, '1')
  } catch { /* exercises degrade, lab still runs; retried next boot */ }
}

async function bootOnce(): Promise<Db> {
  const db = await deadline(openDb(), 100000)
  {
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
      await ensureCurriculumTables(db)
      reportBoot({ phase: 'ready' })
      return db
  }
}

export function getDb(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        return await bootOnce()
      } catch (e) {
        // A duplicate tab is a deliberate block, not a boot failure:
        // never degrade it into the memory-engine fallback below.
        if (isDuplicateTabError(e)) throw e
        // Automatic safe recovery, once: whatever stopped the first boot
        // (contested leadership from a stale tab, locked/corrupt OPFS or
        // IndexedDB, a stale or half-downloaded engine asset, a slow
        // device), reboot on a private memory engine with freshly fetched
        // assets so the lab still runs. Persistent data on disk is never
        // deleted or touched; the UI shows the temporary-mode notice
        // («الجداول القديمة لم تُحذف»). If even this fails, App.tsx clears
        // only the asset caches and reloads once (sessionStorage guard).
        // (No teardownEngine() here: it would await this very promise.)
        activeWorker?.terminate()
        activeWorker = null
        forceMemory = true
        freshAssetsOnMemory = true
        releaseEngineLock()
        return bootOnce()
      }
    })()
    // A failed boot must not stay cached, or retrying is impossible.
    dbPromise.catch(() => {
      dbPromise = null
    })
  }
  return dbPromise
}

// ---------------------------------------------------------------------------
// Execution timeout + cancel (no frozen lab).
//
// PGlite does not enforce statement_timeout (verified: pg_sleep and a heavy
// aggregate both run past it), and a heavy query in the worker leaves Run
// disabled forever with no way out. So the cap is enforced here: after
// RUN_TIMEOUT_MS the engine is torn down and rebooted (persistent data on
// disk is untouched; a memory-mode database is reseeded) and the run fails
// with an Arabic explanation. cancelRunningQuery() does the same on demand
// from the «إيقاف التنفيذ» button shown while a query runs.
// ---------------------------------------------------------------------------
export const RUN_TIMEOUT_MS = 30000
let cancelCurrentRun: (() => Promise<void>) | null = null

async function cancellable<T>(op: () => Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  let rejectRun!: (e: Error) => void
  const cancelled = new Promise<never>((_, reject) => { rejectRun = reject })
  const stop = async (message: string) => {
    rebootingForCancel = true
    try {
      await teardownEngine()
      await getDb()
    } finally {
      rebootingForCancel = false
    }
    rejectRun(new Error(message))
  }
  const timer = setTimeout(() => { void stop(timeoutMessage) }, timeoutMs)
  cancelCurrentRun = () => stop('تم إيقاف التنفيذ بناءً على طلبك، وأُعيد تشغيل محرك SQL. يمكنك تعديل الاستعلام وتشغيله من جديد.')
  try {
    return await Promise.race([op(), cancelled])
  } finally {
    clearTimeout(timer)
    cancelCurrentRun = null
  }
}

/** Stops the currently running query, if any, by rebooting the engine. */
export async function cancelRunningQuery(): Promise<void> {
  if (cancelCurrentRun) await cancelCurrentRun()
}

/**
 * Runs one or more statements. Returns one INDEXED result set per statement
 * (ATH-REVIEW2): exec is asked for rowMode:'array' so rows arrive as
 * unknown[][] addressed by column index — with PGlite's default object rows,
 * duplicate column names (SELECT 1 AS x, 2 AS x) collapse into one key and
 * render (2, 2) instead of (1, 2). execResultsToIndexed normalises the raw
 * output once; callers replace their whole result state with its return.
 */
export async function runSql(sql: string): Promise<IndexedResult[]> {
  const raw = await cancellable(
    () => withRecovery(db => db.exec(sql, { rowMode: 'array' })),
    RUN_TIMEOUT_MS,
    `أُلغي التنفيذ لأنه تجاوز ${RUN_TIMEOUT_MS / 1000} ثانية، وأُعيد تشغيل محرك SQL حتى لا يتجمد المعمل. جرّب استعلامًا أخف: صفِّ بـ WHERE أو حدّد الصفوف بـ LIMIT، وتجنّب الربط دون شرط ON.`,
  )
  return execResultsToIndexed(raw as unknown as Parameters<typeof execResultsToIndexed>[0])
}

/**
 * Runs a single query and returns rows as arrays. Used by the verification
 * bridge (levels.html / feedback.html) so leader-change recovery applies
 * to grading queries too, not just the editor's Run button.
 */
export async function queryRowsArray(sql: string): Promise<unknown[][]> {
  return cancellable(() => withRecovery(async db => {
    const q = db as unknown as {
      query: (s: string, params?: unknown[], opts?: { rowMode: string }) => Promise<{ rows: unknown[][] }>
    }
    const r = await q.query(sql, [], { rowMode: 'array' })
    return r.rows
  }), 15000, 'أُلغي استعلام التحقق لأنه تجاوز 15 ثانية، وأُعيد تشغيل محرك SQL. جرّب استعلامًا أخف.')
}

/** Drops every user schema, leaving an empty public schema. */
export async function clearDb(): Promise<void> {
  return withRecovery(async db => {
  const { rows } = await db.query<{ nspname: string }>(
    `SELECT nspname FROM pg_namespace
      WHERE nspname NOT IN ('information_schema','pg_catalog','pg_toast')
        AND nspname NOT LIKE 'pg_temp%' AND nspname NOT LIKE 'pg_toast_temp%'`,
  )
  for (const { nspname } of rows) {
    await db.exec(`DROP SCHEMA IF EXISTS "${nspname}" CASCADE`)
  }
  await db.exec(`CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO public;`)
  // Keep the flags set so an empty database survives a reload instead of
  // reseeding or regaining the starter students/classes tables.
  safeStorage.setItem(SEEDED_KEY, '1')
  safeStorage.setItem(CURRICULUM_KEY, '1')
  })
}

/** Wipes every user schema and restores the starter dataset. */
export async function resetDb(): Promise<void> {
  await clearDb()
  await withRecovery(db => db.exec(seedSql))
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
  const { rows } = await withRecovery(db => db.query<SchemaRow>(SCHEMA_SQL))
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
    const r = await openWorker('memory://', file)
    restored = r.db
    activeWorker = r.worker
  } else {
    restored = await createMemory(file)
    await deadline(restored.waitReady, 60000)
    activeWorker = null
  }
  // The restored project lives in memory; the persistent engine (if any)
  // is being replaced, so free the engine lock for other tabs.
  releaseEngineLock()
  dbPromise = Promise.resolve(restored)
  storageMode = 'Memory'
  // The previous database remains on disk. Imported projects are temporary until exported.
  try { await deadline(previous.close(), 3000) } catch { /* release old worker below */ }
  oldWorker?.terminate()
}
