import { format } from 'sql-formatter'

export function formatSql(sql: string): string {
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

export function toCsv(fields: { name: string }[], rows: Record<string, unknown>[]): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  const head = fields.map((f) => esc(f.name)).join(',')
  const body = rows.map((r) => fields.map((f) => esc(cellText(r[f.name]))).join(',')).join('\n')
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
