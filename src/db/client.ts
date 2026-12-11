import { PGliteWorker } from '@electric-sql/pglite/worker'
import type { Results } from '@electric-sql/pglite'
import seedSql from './seed.sql?raw'
import { BOOT_CHANNEL, type BootProgress } from './boot-channel'

const bootChannel = new BroadcastChannel(BOOT_CHANNEL)
const reportBoot = (p: BootProgress) => bootChannel.postMessage(p)

// Plain OPFS directory name; the worker builds the filesystem itself so it can
// size the access-handle pool. See src/db/pglite-worker.ts.
const DATA_DIR = 'pg-sandbox'
const SEEDED_KEY = 'pgs.seeded'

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

let dbPromise: Promise<PGliteWorker> | null = null

async function removeOpfsDir() {
  try {
    const root = await navigator.storage?.getDirectory?.()
    await root?.removeEntry('pg-sandbox', { recursive: true })
  } catch {
    /* no OPFS dir, or no OPFS at all */
  }
}

/** Deletes every trace of the sandbox database so the next boot starts clean. */
export async function purgeStorage(): Promise<void> {
  await removeOpfsDir()
  try {
    const dbs = (await indexedDB.databases?.()) ?? []
    await Promise.all(
      dbs
        .map((d) => d.name)
        .filter((n): n is string => !!n && n.includes('pg-sandbox'))
        .map(
          (n) =>
            new Promise<void>((resolve) => {
              const req = indexedDB.deleteDatabase(n)
              req.onsuccess = req.onerror = req.onblocked = () => resolve()
            }),
        ),
    )
  } catch {
    /* nothing to delete */
  }
  localStorage.removeItem(SEEDED_KEY)
}

function spawn() {
  return new Worker(new URL('./pglite-worker.ts', import.meta.url), {
    type: 'module',
  })
}

export function getDb(): Promise<PGliteWorker> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await PGliteWorker.create(spawn(), { dataDir: DATA_DIR })
      await db.waitReady
      if (!localStorage.getItem(SEEDED_KEY)) {
        const { rows } = await db.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM pg_class c
             JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m')`,
        )
        if (rows[0].n === 0) {
          reportBoot({ phase: 'seeding' })
          await db.exec(seedSql)
        }
        localStorage.setItem(SEEDED_KEY, '1')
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
  return db.exec(sql)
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
  localStorage.setItem(SEEDED_KEY, '1')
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
  const restoredDb = await PGliteWorker.create(spawn(), {
    dataDir: 'atheer-project-' + crypto.randomUUID(),
    loadDataDir: file
  })

  await restoredDb.waitReady
  dbPromise = Promise.resolve(restoredDb)
}