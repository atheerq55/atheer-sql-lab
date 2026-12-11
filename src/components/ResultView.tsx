import { useEffect, useState } from 'react'
import type { Results } from '@electric-sql/pglite'
import { cellText, toCsv, download } from '../lib/sql'

const RENDER_CAP = 1000

type Props = {
  results: Results[] | null
  error: string | null
  ms: number
  running: boolean
}

/** The last statement that returned rows — that's what a script is usually for. */
function preferredTab(results: Results[] | null): number {
  if (!results?.length) return 0
  for (let i = results.length - 1; i >= 0; i--) {
    if ((results[i].fields?.length ?? 0) > 0) return i
  }
  return results.length - 1
}

export function ResultView({ results, error, ms, running }: Props) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    setActive(preferredTab(results))
  }, [results])

  if (error) {
    return (
      <div className="pane-body">
        <pre className="error">{error}</pre>
      </div>
    )
  }
  if (running && !results) return <div className="pane-body muted">Running…</div>
  if (!results) return <div className="pane-body muted">Run a query to see results.</div>
  if (results.length === 0) {
    return <div className="pane-body muted">Statement completed in {ms} ms. No result set.</div>
  }

  const idx = Math.min(active, results.length - 1)
  const res = results[idx]
  const fields = res.fields ?? []
  const rows = (res.rows ?? []) as Record<string, unknown>[]
  const shown = rows.slice(0, RENDER_CAP)

  return (
    <div className="pane-body result">
      <div className="result-bar">
        {results.length > 1 && (
          <div className="tabs">
            {results.map((_, i) => (
              <button
                key={i}
                className={i === idx ? 'tab active' : 'tab'}
                onClick={() => setActive(i)}
              >
                #{i + 1}
              </button>
            ))}
          </div>
        )}
        <span className="muted">
          {fields.length
            ? `${rows.length} row${rows.length === 1 ? '' : 's'}`
            : `${res.affectedRows ?? 0} row${res.affectedRows === 1 ? '' : 's'} affected`}
          {' · '}
          {ms} ms
          {rows.length > RENDER_CAP && ` · showing first ${RENDER_CAP}`}
        </span>
        <span className="spacer" />
        {fields.length > 0 && rows.length > 0 && (
          <button className="btn ghost sm" onClick={() => download('result.csv', toCsv(fields, rows))}>
            Export CSV
          </button>
        )}
      </div>

      {fields.length === 0 ? (
        <div className="muted pad">Command OK — {res.affectedRows ?? 0} row(s) affected.</div>
      ) : (
        <div className="grid-scroll">
          <table className="grid">
            <thead>
              <tr>
                <th className="rownum" />
                {fields.map((f) => (
                  <th key={f.name}>{f.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((row, i) => (
                <tr key={i}>
                  <td className="rownum">{i + 1}</td>
                  {fields.map((f) => {
                    const v = row[f.name]
                    return (
                      <td key={f.name} className={v === null ? 'null' : undefined}>
                        {cellText(v)}
                      </td>
                    )
                  })}
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td className="rownum" />
                  <td colSpan={fields.length} className="muted">
                    no rows
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
