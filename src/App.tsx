import { safeStorage } from './lib/storage'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Results } from '@electric-sql/pglite'
import { clearDb, getDb, loadSchema, resetDb, runSql, type Relation } from './db/client'
import { SqlEditor } from './components/SqlEditor'
import { ResultView } from './components/ResultView'
import { SchemaPanel } from './components/SchemaPanel'
import { HistoryPanel } from './components/HistoryPanel'
import { clamp, Splitter, useSplit } from './components/Splitter'
import { clearHistory, loadHistory, pushHistory, type HistoryEntry } from './lib/history'
import { formatSql, queryFromUrl, shareUrl } from './lib/sql'
import { BOOT_CHANNEL, type BootProgress } from './db/boot-channel'
import { restoreProject, storageMode } from './db/client'
const DRAFT_KEY = 'pgs.draft'
const THEME_KEY = 'pgs.theme'
const STARTER = ''

function describeError(e: unknown): string {
  const err = e as { message?: string; hint?: string; detail?: string; position?: string }
  const parts = [err?.message ?? String(e)]
  if (err?.detail) parts.push(`DETAIL: ${err.detail}`)
  if (err?.hint) parts.push(`HINT: ${err.hint}`)
  if (err?.position) parts.push(`POSITION: ${err.position}`)
  return parts.join('\n')
}

export default function App() {
  const [sql, setSql] = useState(() => queryFromUrl() ?? safeStorage.getItem(DRAFT_KEY) ?? STARTER)
  const [results, setResults] = useState<Results[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ms, setMs] = useState(0)
  const [running, setRunning] = useState(false)
  const [ready, setReady] = useState(false)
  const [schema, setSchema] = useState<Relation[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [tab, setTab] = useState<'schema' | 'history'>('schema')
  const [dark, setDark] = useState(() => safeStorage.getItem(THEME_KEY) === 'dark')
  const [expanded, setExpanded] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [bootError, setBootError] = useState<string | null>(null)
  const [boot, setBoot] = useState<BootProgress | null>(null)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    safeStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    safeStorage.setItem(DRAFT_KEY, sql)
  }, [sql])

  const refreshSchema = useCallback(() => {
    loadSchema().then(setSchema).catch(() => {})
  }, [])

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(BOOT_CHANNEL)
    ch.onmessage = (e) => setBoot(e.data as BootProgress)
    return () => ch.close()
  }, [])

  useEffect(() => {
    getDb()
      .then(() => {
        setReady(true)
        setBootError(null)
        refreshSchema()
      })
      .catch((e) => setBootError(describeError(e)))
  }, [refreshSchema])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2000)
    return () => clearTimeout(t)
  }, [toast])

  const run = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || !ready || running) return
      setRunning(true)
      setError(null)
      const t0 = performance.now()
      try {
        const res = await runSql(trimmed)
        const elapsed = Math.round(performance.now() - t0)
        setResults(res)
        setMs(elapsed)
        setHistory(
          pushHistory({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            sql: trimmed,
            ranAt: Date.now(),
            ok: true,
            ms: elapsed,
            rowCount: res.reduce((n, r) => n + (r.rows?.length ?? 0), 0),
          }),
        )
      } catch (e) {
        const elapsed = Math.round(performance.now() - t0)
        const msg = describeError(e)
        setResults(null)
        setError(msg)
        setMs(elapsed)
        setHistory(
          pushHistory({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            sql: trimmed,
            ranAt: Date.now(),
            ok: false,
            ms: elapsed,
            rowCount: 0,
            error: msg,
          }),
        )
      } finally {
        setRunning(false)
        refreshSchema()
      }
    },
    [ready, running, refreshSchema],
  )

  const onRun = useCallback(() => run(sql), [run, sql])

  const onFormat = useCallback(() => {
    setSql((cur) => {
      try {
        return formatSql(cur)
      } catch {
        return cur
      }
    })
  }, [])

  const onReset = useCallback(async () => {
    if (!confirm('Reset the database?\n\nEvery table you created is dropped and the starter dataset is restored. Query history is kept.')) return
    setRunning(true)
    try {
      await resetDb()
      setResults(null)
      setError(null)
      setToast('Database reset')
    } catch (e) {
      setError(describeError(e))
    } finally {
      setRunning(false)
      refreshSchema()
    }
  }, [refreshSchema])

  const onClear = useCallback(async () => {
    if (!confirm('Clear the database?\n\nEvery schema and table is dropped, including the starter dataset, leaving an empty database. This cannot be undone.')) return
    setRunning(true)
    try {
      await clearDb()
      setResults(null)
      setError(null)
      setToast('Database cleared')
    } catch (e) {
      setError(describeError(e))
    } finally {
      setRunning(false)
      refreshSchema()
    }
  }, [refreshSchema])

  const onShare = useCallback(async () => {
    const url = shareUrl(sql)
    history_replace(url)
    try {
      await navigator.clipboard.writeText(url)
      setToast('Share link copied')
    } catch {
      setToast(url)
    }
  }, [sql])

  const insert = useCallback((snippet: string) => {
    setSql((cur) => (cur.trim() ? `${cur.replace(/\s*$/, '')}\n${snippet}` : snippet))
  }, [])

  const layoutRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const side = useSplit('pgs.side-w', 360)
  const editorH = useSplit('pgs.editor-h', 60)

  // Measured off the container each move rather than tracking a delta, so the
  // handle can never drift away from the pointer.
  const dragSide = useCallback(
    ({ clientX }: { clientX: number }) => {
      const box = layoutRef.current?.getBoundingClientRect()
      if (!box) return
      side.save(clamp(box.right - clientX - 12, 220, box.width - 360))
    },
    [side],
  )

  const dragEditor = useCallback(
    ({ clientY }: { clientY: number }) => {
      const box = mainRef.current?.getBoundingClientRect()
      if (!box?.height) return
      editorH.save(clamp(((clientY - box.top) / box.height) * 100, 15, 85))
    },
    [editorH],
  )

  return (
    <div className="app">
      <header className="brand-banner" aria-label="Atheer Labs">
        <img className="brand-image" src={`${import.meta.env.BASE_URL}atheer-logo.webp`} alt="ATHEER LABS" />
        <div className="brand-copy">
          <h1>ATHEER SQL LAB</h1>
          <p dir="rtl">المعرفة • التطبيق • الابتكار</p>
          <p>Developed by Atheer Mohammed Qassem</p>
        </div>
      </header>
      <nav className="lab-nav" aria-label="روابط المعمل" dir="rtl">
        <button
          type="button"
          className="lab-nav-btn"
          aria-expanded={showHelp}
          onClick={() => setShowHelp((v) => !v)}
        >
          طريقة الاستخدام والمميزات
        </button>
        <a
          className="lab-nav-btn"
          href="https://github.com/atheerq55/atheer-sql-lab/blob/main/CURRICULUM.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          المنهج الشامل
        </a>
        <a
          className="lab-nav-btn"
          href="https://github.com/atheerq55/atheer-sql-lab/blob/main/EXERCISES.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          التمارين
        </a>
        <a className="lab-nav-btn lab-nav-feedback" href="feedback.html" target="_blank" rel="noopener noreferrer">
          التصحيح الفوري
        </a>
        <a className="lab-nav-btn" href="errors.html" target="_blank" rel="noopener noreferrer">
          شرح الأخطاء
        </a>
        <a className="lab-nav-btn" href="levels.html" target="_blank" rel="noopener noreferrer">
          التمارين المتدرجة
        </a>
        <a className="lab-nav-btn" href="datasets/" target="_blank" rel="noopener noreferrer">
          بيانات التدريب
        </a>
      </nav>
      {showHelp && (
        <section className="lab-help" dir="rtl" aria-label="طريقة الاستخدام والمميزات">
          <h2>طريقة الاستخدام والمميزات</h2>
          <h3>طريقة الاستخدام</h3>
          <ol>
            <li>اكتب أمر SQL في المحرر، مثل: <code dir="ltr">SELECT * FROM students;</code></li>
            <li>اضغط زر <strong>Run</strong> لتنفيذ الأمر، وستظهر النتيجة في قسم «نتائج التنفيذ».</li>
            <li>قسم «الجداول» يعرض الجداول المتاحة وأعمدتها، و«سجل الأوامر» يحفظ أوامرك السابقة.</li>
            <li>زر «تنسيق الكود» يرتب الأمر، وزر «مشاركة» ينسخ رابطًا فيه كودك.</li>
            <li>للتعلم المنظم اضغط «المنهج الشامل» (12 وحدة، دون تسجيل ودون فصل)، وللتدرب اضغط «التمارين» أو «التمارين المتدرجة»، وللتحقق فورًا «التصحيح الفوري»، وإذا ظهر خطأ اضغط «شرح الأخطاء»، وللتدرب على بيانات واقعية اضغط «بيانات التدريب».</li>
          </ol>
          <h3>المميزات</h3>
          <ul>
            <li>قاعدة بيانات PostgreSQL حقيقية تعمل داخل متصفحك دون خادم أو حساب.</li>
            <li>محرر SQL مع إكمال تلقائي، وتنسيق للكود، وسجل أوامر، وعرض للجداول وأعمدتها.</li>
            <li>حفظ ملف SQL وفتحه، وحفظ نسخة من المشروع، ومشاركة رابط فيه كودك.</li>
            <li>تصحيح فوري للتمارين، وشرح الأخطاء بالعربية، وتمارين متدرجة بنجوم وحفظ تقدم، وبيانات تدريب سعودية افتراضية.</li>
          </ul>
          <button type="button" className="btn" onClick={() => setShowHelp(false)}>
            إغلاق
          </button>
        </section>
      )}
      <header className="toolbar">
        <h2 className="workspace-title" dir="rtl">معمل قواعد البيانات</h2>
        <button className="btn primary" onClick={onRun} disabled={!ready || running}>
          {ready ? (running ? '…' : '▶') : '⏳'} {ready ? 'Run' : 'جارٍ التحميل'} <kbd>⌘↵</kbd>
        </button>
        <button className="btn" onClick={onFormat}>
          تنسيق الكود
        </button>
        <button className="btn" onClick={() => setExpanded((v) => !v)} aria-pressed={expanded}>
          {expanded ? 'Restore' : 'Expand ⛶'}
        </button>
        <details className="tools-menu">
          <summary className="btn">Files &amp; Tools ▾</summary>
          <div className="tools-actions">
        <button className="btn" onClick={() => {
  const blob = new Blob([sql], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'My_SQL_Project.sql'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}}>
  حفظ SQL
</button>
<button className="btn" onClick={() => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.sql'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (file) {
      const content = await file.text()
      if (sql.trim() && !window.confirm('استبدال الكود الحالي؟')) return
      setSql(content)
    }
  }
  input.click()
}}>
  فتح ملف SQL
</button>
<button className="btn"
  disabled={!ready || running}
  onClick={async () => {
    try {
      const db = await getDb()
      const blob = await db.dumpDataDir('gzip')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'Atheer_SQL_Project.tar.gz'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      alert('تعذر تصدير المشروع: ' + String(error))
    }
  }}>
  حفظ نسخة المشروع
</button>
<button className="btn"
  disabled={!ready || running}
  onClick={() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.tar.gz'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      setRunning(true)
      try {
        await restoreProject(file)
        setSchema(await loadSchema())
        setResults(null)
        setError(null)
        alert('تم استعادة المشروع مؤقتاً. احفظ نسخة قبل إغلاق الصفحة.')
      } catch (error) {
        alert('تعذر استعادة المشروع: ' + String(error))
      } finally { setRunning(false) }
    }
    input.click()
  }}>
  فتح مشروع محفوظ
</button>
        <button className="btn" onClick={onShare}>
          مشاركة
        </button>
        <button className="btn danger" onClick={onReset} disabled={!ready || running}>
          استعادة البيانات الاصلية
        </button>
        <button
          className="btn outline-danger"
          onClick={onClear}
          disabled={!ready || running}
          title="Drop every schema, including the starter tables"
        >
          بدء مشروع جديد
        </button>
          </div>
        </details>
        {!ready && !bootError && <BootBar progress={boot} />}
        <span className="spacer" />
        <button className="btn ghost" onClick={() => setDark((d) => !d)} title="Toggle theme">
          {dark ? '☀' : '☾'}
        </button>
      </header>

      {ready && storageMode !== 'OPFS' && <div className="storage-notice" role="status" dir="rtl">{storageMode === 'Memory' ? 'وضع مؤقت: احفظي نسخة المشروع قبل إغلاق الصفحة. الجداول القديمة لم تُحذف.' : 'وضع توافق الجوال: تخزين منفصل محلياً. احفظي نسخة المشروع احتياطياً. الجداول القديمة لم تُحذف.'}</div>}
      <main
        className="layout"
        ref={layoutRef}
        style={
          {
            '--side-w': `${side.size}px`,
            '--editor-h': `${editorH.size}%`,
          } as React.CSSProperties
        }
      >
        <section className="col main" ref={mainRef}>
          <div id="sql-editor" className={`pane editor-pane${expanded ? ' expanded' : ''}`}>
           <div className="pane-head" dir="rtl">محرر أوامر SQL <span className="pane-subtitle">PostgreSQL</span></div>
            <div className="pane-body editor">
              <SqlEditor
                value={sql}
                onChange={setSql}
                onRun={onRun}
                onFormat={onFormat}
                schema={schema}
                dark={dark}
              />
            </div>
            <div className="workspace-nav"><a href="#" onClick={(e) => { e.preventDefault(); document.getElementById('sql-output')?.scrollIntoView({ block: 'start' }) }}>Output ↓</a><span className="pane-subtitle">SQL</span></div>
          </div>
          <Splitter
            orientation="row"
            label="Editor height"
            onMove={dragEditor}
            onNudge={(d) => editorH.save(clamp(editorH.size + d * 2, 15, 85))}
            onReset={editorH.reset}
          />
          <div id="sql-output" className="pane result-pane">
            <div className="pane-head" dir="rtl">نتائج التنفيذ <span className="pane-subtitle">Output</span></div>
            <ResultView results={results} error={error} ms={ms} running={running} />
            <div className="workspace-nav"><a href="#" onClick={(e) => { e.preventDefault(); document.getElementById('sql-editor')?.scrollIntoView({ block: 'start' }) }}>Editor ↑</a></div>
          </div>
        </section>

        <Splitter
          orientation="col"
          label="Sidebar width"
          onMove={dragSide}
          onNudge={(d) => side.save(clamp(side.size - d * 16, 220, 720))}
          onReset={side.reset}
        />

        <aside className="col side">
          <div className="pane">
            <div className="pane-head tabsbar">
              <button
                className={tab === 'schema' ? 'tab active' : 'tab'}
                onClick={() => setTab('schema')}
              >
                الجداول
              </button>
              <button
                className={tab === 'history' ? 'tab active' : 'tab'}
                onClick={() => setTab('history')}
              >
                سجل الأوامر
              </button>
            </div>
            {tab === 'schema' ? (
              <SchemaPanel schema={schema} onInsert={insert} />
            ) : (
              <HistoryPanel
                entries={history}
                onLoad={setSql}
                onRerun={(s) => {
                  setSql(s)
                  run(s)
                }}
                onClear={() => setHistory(clearHistory())}
              />
            )}
          </div>
        </aside>
      </main>

      {bootError && (
        <div className="boot-error" role="alert">
          <div className="boot-card">
            <h2>تعذر تشغيل PostgreSQL</h2>
            <pre>{bootError}</pre>
            <p className="muted">
              قد تكون المشكلة في توافق المتصفح أو التخزين أو الاتصال. لم تُحذف بياناتك. جرب إعادة التحميل أو متصفحاً آخر. يمكنك إغلاق الرسالة وحفظ الكود.
            </p>
            <div className="boot-actions">
              <button className="btn" onClick={() => location.reload()}>
                إعادة المحاولة
              </button>
              <button className="btn" onClick={() => setBootError(null)}>إغلاق وحفظ الكود</button>
            </div>
          </div>
        </div>
      )}

      <footer className="brand-footer" dir="rtl">© 2026 أثير محمد عبدالله قاسم — ATHEER LABS<br />Developed by Atheer Mohammed Qassem</footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function BootBar({ progress }: { progress: BootProgress | null }) {
  const downloading = progress?.phase === 'downloading'
  const pct = downloading ? Math.min(100, (progress.loaded / progress.total) * 100) : null
  // Deliberately no byte counts: progress is measured in decoded bytes, but the
  // server sends this gzipped, so any MB figure shown here would overstate the
  // actual download by ~3x.
  const label = downloading
    ? 'تحميل محرك PostgreSQL'
    : progress?.phase === 'seeding'
      ? 'تهيئة الجداول'
      : progress?.phase === 'starting'
        ? 'تشغيل PostgreSQL'
        : 'جارٍ التحميل'

  return (
    <div className="boot-bar" title="First visit downloads the Postgres WebAssembly build; it is cached afterwards.">
      <div className="boot-label">
        <span>{label}…</span>
        {pct !== null && <span className="boot-pct">{Math.round(pct)}%</span>}
      </div>
      <div className="boot-track">
        <div
          className={pct === null ? 'boot-fill indeterminate' : 'boot-fill'}
          style={pct === null ? undefined : { width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function history_replace(url: string) {
  window.history.replaceState(null, '', url)
}
