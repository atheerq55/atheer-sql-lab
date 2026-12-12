import { safeStorage } from './storage'
const KEY = 'pgs.history'
const LIMIT = 200

export type HistoryEntry = {
  id: string
  sql: string
  ranAt: number
  ok: boolean
  ms: number
  rowCount: number
  error?: string
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = safeStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : []
  } catch {
    return []
  }
}

export function saveHistory(entries: HistoryEntry[]) {
  try {
    safeStorage.setItem(KEY, JSON.stringify(entries.slice(0, LIMIT)))
  } catch {
    /* quota — history is disposable */
  }
}

export function pushHistory(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...loadHistory().filter((h) => h.sql !== entry.sql)]
  saveHistory(next)
  return next.slice(0, LIMIT)
}

export function clearHistory(): HistoryEntry[] {
  safeStorage.removeItem(KEY)
  return []
}
