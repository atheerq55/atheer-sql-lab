/**
 * ATH-REVIEW2 (2026-12-28) — index-based result model.
 *
 * Bug: result rows used to be consumed as objects keyed by column NAME
 * (PGlite's default object row mode, the same collapse sql.js-style
 * {columns, values} consumers hit when they rebuild objects from names).
 * `SELECT 1 AS x, 2 AS x` therefore rendered (2, 2): the second `x`
 * overwrote the first, and React keys keyed by column name collided too.
 *
 * Fix: every result is normalised ONCE, here, into
 *   { columns: string[], rows: unknown[][], affectedRows?: number }
 * where a cell is addressed ONLY by its column INDEX (row[colIndex]).
 * Duplicate column names are kept verbatim in `columns` (header shows
 * x, x) while their values stay distinct by position (1, 2).
 *
 * Accepted inputs (both engine shapes used by this lab):
 *  - sql.js style:      { columns: string[], values: unknown[][] }
 *  - PGlite array mode: { fields: {name}[], rows: unknown[][] }
 *  - PGlite object mode (legacy fallback only): rows are read by field
 *    order via the fields list; duplicates already collapsed upstream
 *    cannot be recovered, which is why runSql requests rowMode:'array'.
 *
 * Every call returns brand-new arrays/objects: callers REPLACE the whole
 * previous result with the returned value, so no column or row from an
 * earlier query can survive into a later result.
 */
export interface IndexedResult {
  columns: string[]
  rows: unknown[][]
  affectedRows?: number
}

type ExecLike =
  | { columns?: unknown; values?: unknown; fields?: unknown; rows?: unknown; affectedRows?: unknown }
  | null
  | undefined

function columnNames(raw: ExecLike): string[] {
  if (!raw) return []
  if (Array.isArray(raw.columns)) return raw.columns.map((c) => String(c))
  if (Array.isArray(raw.fields)) {
    return raw.fields.map((f) =>
      f && typeof f === 'object' && 'name' in f ? String((f as { name: unknown }).name) : String(f),
    )
  }
  return []
}

function indexedRows(raw: ExecLike, columns: string[]): unknown[][] {
  if (!raw) return []
  const source: unknown = Array.isArray(raw.values) ? raw.values : raw.rows
  if (!Array.isArray(source)) return []
  return source.map((row) => {
    if (Array.isArray(row)) return row.slice(0, columns.length)
    if (row && typeof row === 'object') {
      const obj = row as Record<string, unknown>
      return columns.map((name) => obj[name])
    }
    return columns.map(() => row)
  })
}

/** Normalise ONE exec result (sql.js or PGlite shape) to the indexed model. */
export function execResultToIndexed(raw: ExecLike): IndexedResult {
  const columns = columnNames(raw)
  const out: IndexedResult = { columns, rows: indexedRows(raw, columns) }
  if (typeof raw?.affectedRows === 'number') out.affectedRows = raw.affectedRows
  return out
}

/** Normalise a whole exec() output (one entry per statement) at once. */
export function execResultsToIndexed(rawList: readonly ExecLike[]): IndexedResult[] {
  return (rawList ?? []).map((r) => execResultToIndexed(r))
}
