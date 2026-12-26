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
  if (err?.detail) parts.push(`التفاصيل: ${err.detail}`)
  if (err?.hint) parts.push(`تلميح: ${err.hint}`)
  if (err?.position) parts.push(`الموضع: ${err.position}`)
  return parts.join('\n')
}


type SqlErrorExplanation = {
  title: string
  meaning: string
  cause: string
  fix: string[]
}

const SQL_ERROR_EXPLANATIONS: Array<SqlErrorExplanation & { patterns: RegExp[] }> = [
  {
    title: 'خطأ في صياغة أمر SQL',
    patterns: [/syntax error at or near/i, /syntax error at end of input/i],
    meaning: 'قاعدة البيانات لم تفهم صياغة الأمر، وتوقفت عند الكلمة المذكورة في الرسالة.',
    cause: 'غالبًا فاصلة ناقصة أو زائدة، أو كلمة محجوزة، أو ترتيب خاطئ لأجزاء الأمر، أو قوس غير مغلق.',
    fix: [
      'انظر إلى الكلمة بعد at or near، فالخطأ عندها أو قبلها مباشرة.',
      'راجع ترتيب الأمر: SELECT ثم FROM ثم WHERE ثم GROUP BY ثم ORDER BY.',
      'تأكد من الفواصل بين أسماء الأعمدة وإغلاق الأقواس.',
    ],
  },
  {
    title: 'الجدول غير موجود',
    patterns: [/relation "[^"]+" does not exist/i, /table .* does not exist/i],
    meaning: 'اسم الجدول الذي كتبته بعد FROM غير موجود في قاعدة البيانات الحالية.',
    cause: 'إملاء اسم الجدول خطأ، أو لم تنشئ الجدول بعد، أو أنت في قاعدة بيانات أخرى.',
    fix: [
      'اعرض الجداول الموجودة في قسم «الجداول» وراجع أسماءها بدقة.',
      'طابق الإملاء وحالة الأحرف.',
      'إن لم يكن الجدول موجودًا أنشئه بـ CREATE TABLE أولًا.',
    ],
  },
  {
    title: 'العمود غير موجود',
    patterns: [/column "[^"]+" does not exist/i, /column .* does not exist/i, /invalid column name/i],
    meaning: 'اسم العمود الذي طلبته غير موجود في الجدول.',
    cause: 'إملاء اسم العمود خطأ، أو العمود في جدول آخر، أو نسيت علامات التنصيص حول نص فظنته عمودًا.',
    fix: [
      'اعرض بنية الجدول في قسم «الجداول» وراجع أسماء الأعمدة.',
      'طابق الإملاء بدقة.',
      "النصوص توضع بين علامتي تنصيص مفردتين '...' وليست أسماء أعمدة.",
    ],
  },
  {
    title: 'خطأ التجميع GROUP BY / HAVING',
    patterns: [/must appear in the GROUP BY clause/i, /aggregate functions are not allowed in WHERE/i, /column .* must appear in/i],
    meaning: 'خلطت بين الأعمدة العادية ودوال التجميع مثل COUNT وAVG، أو وضعت شرط تجميع في WHERE بدل HAVING.',
    cause: 'كل عمود في SELECT ليس داخل دالة تجميع يجب أن يظهر في GROUP BY، وWHERE تُنفذ قبل التجميع فلا تقبل دواله.',
    fix: [
      'أضف كل عمود عادي في SELECT إلى GROUP BY.',
      'انقل شروط دوال التجميع من WHERE إلى HAVING بعد GROUP BY.',
      'اترك في WHERE شروط الصفوف العادية فقط.',
    ],
  },
  {
    title: 'قيمة مكررة في مفتاح فريد',
    patterns: [/duplicate key value violates unique constraint/i, /violates unique constraint/i, /already exists.*key/i],
    meaning: 'حاولت إدخال قيمة موجودة أصلًا في عمود يجب أن تكون قيمه فريدة، مثل المفتاح الأساسي.',
    cause: 'إدخال نفس الرقم الجامعي أو البريد مرتين، أو إعادة تشغيل أمر INSERT نفسه.',
    fix: [
      'ابحث عن القيمة الموجودة بـ SELECT قبل الإدخال.',
      'غيّر القيمة المكررة أو حدّث الصف الموجود بـ UPDATE.',
      'راجع أي عمود عليه قيد UNIQUE في رسالة الخطأ.',
    ],
  },
  {
    title: 'قسمة على صفر في SQL',
    patterns: [/division by zero/i],
    meaning: 'قسمت على صفر داخل الاستعلام، فأوقفت قاعدة البيانات التنفيذ.',
    cause: 'المقام صفر في بعض الصفوف، مثل نسبة محسوبة على عدد قد يكون صفرًا.',
    fix: [
      'حوّل الصفر إلى NULL بـ NULLIF(المقام, 0) فتصبح النتيجة NULL بدل الخطأ.',
      'أو استخدم CASE WHEN المقام = 0 THEN 0 ELSE ... END.',
      'افحص الصفوف التي مقامها صفر.',
    ],
  },
]

function explainSqlError(message: string): SqlErrorExplanation {
  const found = SQL_ERROR_EXPLANATIONS.find((item) => item.patterns.some((pattern) => pattern.test(message)))
  if (found) return found
  return {
    title: 'لم أتعرف على هذا الخطأ بعد',
    meaning: 'رسالة الخطأ الأصلية أعلاه هي المرجع، وغالبًا يذكر أول سطر فيها نوع المشكلة وموضعها.',
    cause: 'قد يكون الخطأ في اسم جدول أو عمود، أو في صياغة الأمر، أو في نوع البيانات المدخلة.',
    fix: [
      'اقرأ أول سطر من الرسالة وحدد الكلمة أو الموضع المذكور فيها.',
      'راجع أسماء الجداول والأعمدة في قسم «الجداول».',
      'جرّب تنفيذ جزء أصغر من الأمر لتحديد موضع الخطأ، أو افتح «شرح الأخطاء» من الشريط العلوي.',
    ],
  }
}

function SqlErrorHelp({ message }: { message: string }) {
  const explanation = explainSqlError(message)
  return (
    <section className="sql-error-help" dir="rtl" role="note" aria-label="شرح الخطأ بالعربية">
      <h3>شرح الخطأ بالعربية: {explanation.title}</h3>
      <p><strong>معنى الخطأ:</strong> {explanation.meaning}</p>
      <p><strong>سببه المحتمل:</strong> {explanation.cause}</p>
      <p><strong>كيف تصلحه:</strong></p>
      <ol>
        {explanation.fix.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  )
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
  const [showTools, setShowTools] = useState(false)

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
    // Verification bridge for levels.html (same-origin iframe): run the
    // student's SQL and the reference SQL on the real engine and return the
    // actual rows, so grading compares results — not code substrings.
    const onVerify = async (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return
      const d = e.data as { type?: string; id?: string; sql?: string } | null
      if (!d || d.type !== 'atheer-verify-sql' || !d.id) return
      const src = e.source as Window | null
      const reply = (payload: Record<string, unknown>) =>
        src?.postMessage({ type: 'atheer-verify-result', id: d.id, ...payload }, window.location.origin)
      try {
        const db = await getDb()
        const q = db as unknown as {
          query: (sql: string, params?: unknown[], opts?: { rowMode: string }) => Promise<{ rows: unknown[][] }>
        }
        const r = await q.query(String(d.sql || ''), [], { rowMode: 'array' })
        reply({ ok: true, rows: r.rows })
      } catch (err) {
        reply({ ok: false, error: describeError(err) })
      }
    }
    window.addEventListener('message', onVerify)
    return () => window.removeEventListener('message', onVerify)
  }, [])

  useEffect(() => {
    getDb()
      .then(() => {
        ;(window as unknown as { __ATHEER_SQL_READY?: boolean }).__ATHEER_SQL_READY = true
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
    if (!confirm('إعادة تعيين قاعدة البيانات؟\n\nستُحذف كل الجداول التي أنشأتها وتُستعاد بيانات البداية. سجل الأوامر يبقى محفوظًا.')) return
    setRunning(true)
    try {
      await resetDb()
      setResults(null)
      setError(null)
      setToast('تمت استعادة بيانات البداية')
    } catch (e) {
      setError(describeError(e))
    } finally {
      setRunning(false)
      refreshSchema()
    }
  }, [refreshSchema])

  const onClear = useCallback(async () => {
    if (!confirm('بدء مشروع جديد؟\n\nستُحذف كل المخططات والجداول بما فيها بيانات البداية، وتبقى قاعدة البيانات فارغة. لا يمكن التراجع عن هذا الإجراء.')) return
    setRunning(true)
    try {
      await clearDb()
      setResults(null)
      setError(null)
      setToast('تم بدء مشروع جديد فارغ')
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
      setToast('تم نسخ رابط المشاركة')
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
      <header className="brand-banner" aria-label="معامل أثير">
        <img className="brand-image" src={`${import.meta.env.BASE_URL}atheer-logo.svg`} alt="ATHEER LABS" />
        <div className="brand-copy">
          <h1>ATHEER SQL LAB</h1>
          <p dir="rtl">المعرفة • التطبيق • الابتكار</p>
          <p>إعداد وتطوير: أثير محمد عبدالله قاسم</p>
        </div>
      </header>
      <nav className="lab-nav" aria-label="روابط المعمل" dir="rtl">
        <button
          type="button"
          className="lab-nav-btn lab-tools-toggle"
          aria-expanded={showTools}
          onClick={() => setShowTools((v) => !v)}
        >
          🧰 أدوات {showTools ? '▴' : '▾'}
        </button>
        {showTools && (
          <div className="lab-tools-menu">
            <button
              type="button"
              className="lab-nav-btn"
              aria-expanded={showHelp}
              onClick={() => { setShowHelp((v) => !v); setShowTools(false) }}
            >
              طريقة الاستخدام والمميزات
            </button>
            <a
              className="lab-nav-btn"
              href="curriculum.html"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setShowTools(false)}
            >
              المنهج الشامل
            </a>
            <a
              className="lab-nav-btn"
              href="exercises.html"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setShowTools(false)}
            >
              التمارين
            </a>
            <a className="lab-nav-btn lab-nav-feedback" href="feedback.html" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              التصحيح الفوري
            </a>
            <a className="lab-nav-btn" href="errors.html" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              شرح الأخطاء
            </a>
            <a className="lab-nav-btn" href="levels.html" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              التمارين المتدرجة
            </a>
            <a className="lab-nav-btn" href="datasets/" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              بيانات التدريب
            </a>
          </div>
        )}
      </nav>
      {showHelp && (
        <section className="lab-help" dir="rtl" aria-label="طريقة الاستخدام والمميزات">
          <h2>طريقة الاستخدام والمميزات</h2>
          <h3>طريقة الاستخدام</h3>
          <ol>
            <li>ادخل مباشرة وابدأ التعلم بنفسك: المعمل مفتوح للجميع، وقاعدة بياناتك واستعلاماتك محفوظة على جهازك. لا يُرسل أي سجل نشاط إلا إذا وُجدت جلسة طالب فصلي مسجلة على هذا النطاق، فيُرسل عندها اسم التمرين ونتيجته لمتابعة المعلمة.</li>
            <li>اكتب أمر SQL في المحرر، مثل: <code dir="ltr">SELECT * FROM students;</code></li>
            <li>اضغط زر <strong>تشغيل</strong> لتنفيذ الأمر، وستظهر النتيجة في قسم «نتائج التنفيذ».</li>
            <li>قسم «الجداول» يعرض الجداول المتاحة وأعمدتها، و«سجل الأوامر» يحفظ أوامرك السابقة.</li>
            <li>زر «تنسيق الكود» يرتب الأمر، وزر «مشاركة» ينسخ رابطًا فيه كودك.</li>
            <li>للتعلم المنظم اضغط «المنهج الشامل» (12 وحدة)، وللتدرب اضغط «التمارين» أو «التمارين المتدرجة»، وللتحقق فورًا «التصحيح الفوري»، وإذا ظهر خطأ اضغط «شرح الأخطاء»، وللتدرب على بيانات واقعية اضغط «بيانات التدريب».</li>
          </ol>
          <h3>المميزات</h3>
          <ul>
            <li>قاعدة بيانات PostgreSQL حقيقية تعمل داخل متصفحك دون خادم أو حساب.</li>
            <li>محرر SQL مع إكمال تلقائي، وتنسيق للكود، وسجل أوامر، وعرض للجداول وأعمدتها.</li>
            <li>حفظ ملف SQL وفتحه، وحفظ نسخة من المشروع، ومشاركة رابط فيه كودك.</li>
            <li>تصحيح فوري للتمارين، وشرح تلقائي للخطأ بالعربية عند فشل التشغيل، وشرح الأخطاء، وتمارين متدرجة بنجوم وحفظ تقدم، وبيانات تدريب سعودية افتراضية.</li>
          </ul>
          <button type="button" className="btn" onClick={() => setShowHelp(false)}>
            إغلاق
          </button>
        </section>
      )}
      <header className="toolbar">
        <h2 className="workspace-title" dir="rtl">معمل قواعد البيانات</h2>
        <button className="btn primary" onClick={onRun} disabled={!ready || running}>
          {ready ? (running ? '…' : '▶') : '⏳'} {ready ? 'تشغيل' : 'جارٍ التحميل'} <kbd>⌘↵</kbd>
        </button>
        <button className="btn" onClick={onFormat}>
          تنسيق الكود
        </button>
        <button className="btn" onClick={() => setExpanded((v) => !v)} aria-pressed={expanded}>
          {expanded ? 'تصغير' : 'توسيع ⛶'}
        </button>
        <details className="tools-menu">
          <summary className="btn">الملفات والأدوات ▾</summary>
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
          استعادة البيانات الأصلية
        </button>
        <button
          className="btn outline-danger"
          onClick={onClear}
          disabled={!ready || running}
          title="حذف كل الجداول وبدء مشروع فارغ"
        >
          بدء مشروع جديد
        </button>
          </div>
        </details>
        {!ready && !bootError && <BootBar progress={boot} />}
        <span className="spacer" />
        <button className="btn ghost" onClick={() => setDark((d) => !d)} title="تبديل المظهر الفاتح/الداكن" aria-label="تبديل المظهر الفاتح/الداكن">
          {dark ? '☀' : '☾'}
        </button>
      </header>

      {ready && storageMode !== 'OPFS' && <div className="storage-notice" role="status" dir="rtl">{storageMode === 'Memory' ? 'وضع مؤقت: احفظ نسخة المشروع قبل إغلاق الصفحة. الجداول القديمة لم تُحذف.' : 'وضع توافق الجوال: تخزين منفصل محلياً. احفظ نسخة المشروع احتياطياً. الجداول القديمة لم تُحذف.'}</div>}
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
            <div className="workspace-nav"><a href="#" onClick={(e) => { e.preventDefault(); document.getElementById('sql-output')?.scrollIntoView({ block: 'start' }) }}>النتائج ↓</a><span className="pane-subtitle">SQL</span></div>
          </div>
          <Splitter
            orientation="row"
            label="ارتفاع المحرر"
            onMove={dragEditor}
            onNudge={(d) => editorH.save(clamp(editorH.size + d * 2, 15, 85))}
            onReset={editorH.reset}
          />
          <div id="sql-output" className="pane result-pane">
            <div className="pane-head" dir="rtl">نتائج التنفيذ <span className="pane-subtitle">نتائج</span></div>
            <ResultView results={results} error={error} ms={ms} running={running} />
            {error && <SqlErrorHelp message={error} />}
            <div className="workspace-nav"><a href="#" onClick={(e) => { e.preventDefault(); document.getElementById('sql-editor')?.scrollIntoView({ block: 'start' }) }}>المحرر ↑</a></div>
          </div>
        </section>

        <Splitter
          orientation="col"
          label="عرض الشريط الجانبي"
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

      <footer className="brand-footer" dir="rtl">© 2026 أثير محمد عبدالله قاسم — ATHEER LABS<br />تطوير: Atheer Mohammed Abdullah Qassim</footer>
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
    <div className="boot-bar" title="أول زيارة تحمّل محرك PostgreSQL، وبعدها يعمل من ذاكرة جهازك دون اتصال.">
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
