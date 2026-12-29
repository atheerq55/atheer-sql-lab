/**
 * Formats SQL with sql-formatter, loaded on first use so the formatter
 * (a large chunk) never delays the lab's first paint or engine boot.
 */
export async function formatSql(sql: string): Promise<string> {
  const { format } = await import('sql-formatter')
  return format(sql, {
    language: 'postgresql',
    keywordCase: 'upper',
    tabWidth: 2,
    linesBetweenQueries: 2,
  })
}

/** Cell values from Postgres arrive as JS values; render them printably. */
export function cellText(v: unknown): string {
  if (v === null || v === undefined) return 'NULL'
  if (v instanceof Date) return v.toISOString()
  if (v instanceof Uint8Array) return `\\x${[...v].map((b) => b.toString(16).padStart(2, '0')).join('')}`
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

/**
 * ATH-REVIEW2: CSV export is index-based like the grid — columns is a plain
 * string[] (duplicates kept) and each row is read by column INDEX, never by
 * column name, so duplicate names export their distinct values.
 */
/** ATH-AUDIT29: display-only shortening of long decimal strings (PGlite numeric
    values such as "6.5000000000000000" render as "6.5"). Stored/computed values
    and CSV export (cellText/toCsv) are untouched. */
export function cellTextShort(v: unknown): string {
  if (typeof v === 'string' && /^-?\d+\.\d+$/.test(v)) {
    const t = v.replace(/0+$/, '').replace(/\.$/, '')
    return t === '-0' ? '0' : t
  }
  if (typeof v === 'number' && Number.isFinite(v) && !Number.isInteger(v)) {
    const s = String(v)
    if (s.includes('.') && s.length > 12) return String(Math.round(v * 1e10) / 1e10)
    return s
  }
  return cellText(v)
}

export function toCsv(columns: string[], rows: unknown[][]): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  const head = columns.map((name) => esc(name)).join(',')
  const body = rows.map((r) => columns.map((_, ci) => esc(cellText(r[ci]))).join(',')).join('\n')
  return rows.length ? `${head}\n${body}` : head
}

export function download(name: string, text: string, mime = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

const enc = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const dec = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)))
}

export function shareUrl(sql: string): string {
  return `${location.origin}${location.pathname}#q=${enc(sql)}`
}

export function queryFromUrl(): string | null {
  const m = location.hash.match(/[#&]q=([^&]+)/)
  if (!m) return null
  try {
    return dec(m[1])
  } catch {
    return null
  }
}

export type ExerciseInstructions = { title: string; body: string }

/** Instructions carried by an exercise link (`&ex=` next to `#q=`), so
 *  opening an exercise shows its existing instructions in a visible panel
 *  instead of only a `-- تمرين:` comment in the editor. Older links that
 *  carry just the comment still surface that title. */
export function exerciseFromUrl(): ExerciseInstructions | null {
  const m = location.hash.match(/[#&]ex=([^&]+)/)
  if (m) {
    try {
      const text = dec(m[1]).trim()
      if (text) {
        const lines = text.split('\n')
        return { title: lines[0].trim(), body: lines.slice(1).join('\n').trim() }
      }
    } catch {
      /* fall through to the comment title */
    }
  }
  const q = queryFromUrl()
  if (q) {
    const first = q.split('\n').find((l) => l.trim())
    const comment = first?.trim().match(/^--\s*(تمرين:.*)$/)
    if (comment) return { title: comment[1].trim(), body: '' }
  }
  return null
}
