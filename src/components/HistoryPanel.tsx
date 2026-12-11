import type { HistoryEntry } from '../lib/history'

type Props = {
  entries: HistoryEntry[]
  onLoad: (sql: string) => void
  onRerun: (sql: string) => void
  onClear: () => void
}

const when = (t: number) => new Date(t).toLocaleTimeString()

export function HistoryPanel({ entries, onLoad, onRerun, onClear }: Props) {
  if (entries.length === 0) {
    return <div className="pane-body muted pad">Queries you run show up here.</div>
  }
  return (
    <div className="pane-body history">
      <div className="result-bar">
        <span className="muted">{entries.length} saved</span>
        <span className="spacer" />
        <button className="btn ghost sm" onClick={onClear}>
          Clear
        </button>
      </div>
      <ul>
        {entries.map((h) => (
          <li key={h.id} className={h.ok ? 'hist' : 'hist failed'}>
            <div className="hist-head">
              <span className={h.ok ? 'dot ok' : 'dot bad'} />
              <span className="muted sm">
                {when(h.ranAt)} · {h.ok ? `${h.rowCount} rows` : 'error'} · {h.ms} ms
              </span>
              <span className="spacer" />
              <button className="btn ghost sm" onClick={() => onRerun(h.sql)}>
                rerun
              </button>
            </div>
            <button className="hist-sql" title="Load into editor" onClick={() => onLoad(h.sql)}>
              {h.sql}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
