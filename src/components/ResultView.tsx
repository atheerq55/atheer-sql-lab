import { useEffect, useState } from 'react'
import type { IndexedResult } from '../lib/resultModel'
import { cellTextShort, toCsv, download } from '../lib/sql'

const RENDER_CAP = 1000

type Props = {
  results: IndexedResult[] | null
  error: string | null
  ms: number
  running: boolean
}

/** The last statement that returned rows — that's what a script is usually for. */
function preferredTab(results: IndexedResult[] | null): number {
  if (!results?.length) return 0
  for (let i = results.length - 1; i >= 0; i--) {
    if ((results[i].columns?.length ?? 0) > 0) return i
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
        <p dir="rtl" role="alert"><strong>✗ فشل التنفيذ.</strong> شرح الخطأ بالعربية أسفل هذه الرسالة.</p>
        <pre className="error">{error}</pre>
      </div>
    )
  }
  if (running && !results) return <div className="pane-body muted" dir="rtl">جارٍ التشغيل…</div>
  if (!results) return <div className="pane-body muted" dir="rtl">شغّل استعلامًا لعرض النتائج.</div>
  if (results.length === 0) {
    return <div className="pane-body muted" dir="rtl">اكتمل التنفيذ في {ms} مللي ثانية. لا توجد مجموعة نتائج.</div>
  }

  // ATH-REVIEW2: full replacement + index addressing. `active` is clamped to
  // the CURRENT result set and every column/cell below is read by index, so
  // nothing from a previous result (columns or tab position) can leak in.
  const idx = Math.min(active, results.length - 1)
  const res = results[idx]
  const columns = res.columns ?? []
  const rows = (res.rows ?? []) as unknown[][]
  const shown = rows.slice(0, RENDER_CAP)

  return (
    <div className="pane-body result">
      <div className="result-bar">
        {results.length > 1 && (
          <div
            className="tabs"
            role="tablist"
            aria-label="مجموعات النتائج"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              const delta = e.key === 'ArrowLeft' ? 1 : -1
              const next = (idx + delta + results.length) % results.length
              setActive(next)
              requestAnimationFrame(() =>
                document.getElementById(`result-tab-${next}`)?.focus(),
              )
            }}
          >
            {results.map((_, i) => (
              <button
                type="button"
                key={i}
                id={`result-tab-${i}`}
                role="tab"
                aria-selected={i === idx}
                tabIndex={i === idx ? 0 : -1}
                className={i === idx ? 'tab active' : 'tab'}
                onClick={() => setActive(i)}
              >
                #{i + 1}
              </button>
            ))}
          </div>
        )}
        <span className="muted" role="status" aria-live="polite">
          {columns.length
            ? `${rows.length} صف`
            : `${res.affectedRows ?? 0} صف تأثر`}
          {' · '}
          {ms} مللي ثانية
          {rows.length > RENDER_CAP && ` · يُعرض أول ${RENDER_CAP}`}
        </span>
        <span className="spacer" />
        {columns.length > 0 && rows.length > 0 && (
          <button className="btn ghost sm" onClick={() => download('result.csv', toCsv(columns, rows))}>
            تصدير CSV
          </button>
        )}
      </div>

      {columns.length === 0 ? (
        <div className="muted pad" dir="rtl">✓ تم التنفيذ بنجاح — تأثر {res.affectedRows ?? 0} صف.</div>
      ) : (
        <div className="grid-scroll">
          <table className="grid">
            <thead>
              <tr>
                <th className="rownum" />
                {columns.map((name, ci) => (
                  <th key={ci}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((row, i) => (
                <tr key={i}>
                  <td className="rownum">{i + 1}</td>
                  {columns.map((_, ci) => {
                    const v = row[ci]
                    return (
                      <td key={ci} className={v === null ? 'null' : undefined}>
                        {cellTextShort(v)}
                      </td>
                    )
                  })}
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td className="rownum" />
                  <td colSpan={columns.length} className="muted">
                    لا توجد صفوف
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
