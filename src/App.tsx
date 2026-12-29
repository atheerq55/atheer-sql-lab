import { safeStorage } from './lib/storage'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import type { IndexedResult } from './lib/resultModel'
import { cancelRunningQuery, clearDb, getDb, loadSchema, queryRowsArray, resetDb, runSql, type Relation } from './db/client'
// CodeMirror is the heaviest UI chunk: load it lazily so the app shell
// (banner, navigation, boot progress) paints first. Until it arrives an
// editable plain textarea holds the same draft, so nothing is blocked.
const SqlEditor = lazy(() =>
  import('./components/SqlEditor').then((m) => ({ default: m.SqlEditor })),
)
import { ResultView } from './components/ResultView'
import { SchemaPanel } from './components/SchemaPanel'
import { HistoryPanel } from './components/HistoryPanel'
import { clamp, Splitter, useSplit } from './components/Splitter'
import { clearHistory, loadHistory, pushHistory, type HistoryEntry } from './lib/history'
import { exerciseFromUrl, formatSql, queryFromUrl, shareUrl } from './lib/sql'
import { BOOT_CHANNEL, type BootProgress } from './db/boot-channel'
import { isDuplicateTabError, restoreProject, storageMode } from './db/client'
const DRAFT_KEY = 'pgs.draft'
const THEME_KEY = 'pgs.theme'
const STARTER = ''

// One automatic asset-cache recovery per browser session: if PostgreSQL
// still cannot boot after client.ts already retried in memory mode, the
// likeliest remaining cause is a stale service-worker asset cache from the
// many same-day deploys. Clear ONLY this lab's asset caches (atheer-sql-*)
// and its service-worker registration, then reload once. OPFS/IndexedDB
// databases and localStorage are never touched. The sessionStorage guard
// prevents a reload loop; it is cleared on the next successful boot.
const BOOT_RECOVERY_KEY = 'atheer-sql-boot-recovery-v1'
async function clearAssetCachesAndReload(): Promise<void> {
  const jobs: Promise<unknown>[] = []
  try {
    const here = window.location.pathname.replace(/[^/]*$/, '')
    if ('serviceWorker' in navigator) {
      jobs.push(navigator.serviceWorker.getRegistrations().then((rs) =>
        Promise.all(rs.filter((r) => {
          try { const p = new URL(r.scope).pathname; return p === here || p.includes('atheer-sql') } catch { return false }
        }).map((r) => r.unregister()))))
    }
    if (window.caches) {
      jobs.push(caches.keys().then((ns) =>
        Promise.all(ns.filter((n) => n.startsWith('atheer-sql-')).map((n) => caches.delete(n)))))
    }
  } catch { /* fall through to reload */ }
  try { await Promise.all(jobs) } catch { /* reload anyway */ }
  window.location.reload()
}
function claimAutoBootRecovery(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get('engine') === 'memory') return false
    if (sessionStorage.getItem(BOOT_RECOVERY_KEY)) return false
    sessionStorage.setItem(BOOT_RECOVERY_KEY, '1')
    return true
  } catch { return false }
}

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
    cause: 'كل عمود في SELECT ليس داخل دالة تجميع يجب أن يظهر في GROUP BY (إلا ما يعتمد وظيفيًا على مفتاح أساسي مجمّع به)، وWHERE تُنفذ قبل التجميع فلا تقبل دواله.',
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

const TIMEOUT_EXPLANATION: SqlErrorExplanation = {
  title: 'أُلغي التنفيذ لطوله أو بإيقافك له',
  meaning: 'الاستعلام استغرق وقتًا طويلًا (أكثر من 30 ثانية) أو أوقفته بزر «إيقاف التنفيذ»، فأُعيد تشغيل محرك SQL حتى لا يتجمد المعمل.',
  cause: 'غالبًا ربط جداول دون شرط ON (جداء ديكارتي)، أو توليد صفوف كثيرة جدًا، أو تجميع على بيانات ضخمة دون تصفية.',
  fix: [
    'أضف شرط ربط ON بين الجداول، وصفِّ الصفوف بـ WHERE قبل التجميع.',
    'حدّد عدد الصفوف المعروضة بـ LIMIT أثناء التجربة.',
    'بياناتك المحفوظة على جهازك لم تُحذف؛ عدّل الاستعلام وشغّله من جديد.',
  ],
}

function explainSqlError(message: string): SqlErrorExplanation {
  if (/أُلغي التنفيذ|تم إيقاف التنفيذ/.test(message)) return TIMEOUT_EXPLANATION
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
  const [results, setResults] = useState<IndexedResult[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ms, setMs] = useState(0)
  const [running, setRunning] = useState(false)
  const [ready, setReady] = useState(false)
  const [prepStatus, setPrepStatus] = useState('')
  const [schema, setSchema] = useState<Relation[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [tab, setTab] = useState<'schema' | 'history'>('schema')
  const [dark, setDark] = useState(() => safeStorage.getItem(THEME_KEY) === 'dark')
  const [expanded, setExpanded] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [bootError, setBootError] = useState<string | null>(null)
  const [duplicateTab, setDuplicateTab] = useState(false)
  const [bootRecovering, setBootRecovering] = useState(false)
  const [boot, setBoot] = useState<BootProgress | null>(null)
  const [showHelp, setShowHelp] = useState(false)
  const [showTools, setShowTools] = useState(false)
  const [exercise, setExercise] = useState(() => exerciseFromUrl())
  const [cancelling, setCancelling] = useState(false)
  // ATH-SQL-UI-REWORK: elapsed seconds while the engine boots, shown in the
  // full-width boot strip under the toolbar (never inside the toolbar, where
  // it used to squeeze the buttons into overlapping rows).
  const [bootSecs, setBootSecs] = useState(0)
  /* ATH-AUDIT29: تجهيز المعمل للعمل دون إنترنت — يحفظ الصفحات وأصول البناء والمحرك في كاش sw فعليًا */
  const prepareOffline = async () => {
    if (!('caches' in window)) { setPrepStatus('المتصفح الحالي لا يدعم العمل دون إنترنت'); return }
    setPrepStatus('جارٍ التجهيز…')
    try {
      const swText = await (await fetch('./sw.js')).text()
      const cacheName = (/var CACHE\s*=\s*'([^']+)'/.exec(swText) || [])[1] || 'atheer-sql-v34'
      const cache = await caches.open(cacheName)
      const pages = ['./', './index.html', './curriculum.html', './exercises.html', './levels.html', './feedback.html', './errors.html', './atheer-sync.js']
      const put = async (u: string) => {
        try {
          const r = await fetch(u, { cache: 'reload' })
          if (r && r.ok) await cache.put(new URL(u, location.href).href, r)
        } catch { /* ملف غير متاح على هذا النطاق: يُتخطى */ }
      }
      await Promise.all(pages.map(put))
      const html = await (await fetch('./index.html')).text().catch(() => '')
      const assets = new Set<string>()
      const re = /(?:src|href)="(\.\/assets\/[^"]+)"/g
      let m: RegExpExecArray | null
      while ((m = re.exec(html))) assets.add(m[1])
      await Promise.all([...assets].map(put))
      const extra = new Set<string>()
      await Promise.all([...assets].filter((a) => a.endsWith('.js')).map(async (a) => {
        const js = await cache.match(new URL(a, location.href).href).then((r) => (r ? r.text() : '')).catch(() => '')
        const re2 = /([A-Za-z0-9_.-]+\.(?:wasm|data|js|css))/g
        let mm: RegExpExecArray | null
        while ((mm = re2.exec(js || ''))) extra.add('./assets/' + mm[1])
      }))
      await Promise.all([...extra].filter((u) => !assets.has(u)).map(put))
      const hit = await cache.match(new URL('./index.html', location.href).href, { ignoreSearch: true })
      if (hit) {
        try { localStorage.setItem('atheer-sql-offline-ready', new Date().toLocaleDateString('ar-SA')) } catch { /* ignore */ }
        setPrepStatus('✓ جاهز: يعمل هذا المعمل الآن دون إنترنت')
      } else setPrepStatus('تعذّر إكمال التجهيز — تحقق من الاتصال وحاول مجددًا')
    } catch { setPrepStatus('تعذّر إكمال التجهيز — تحقق من الاتصال وحاول مجددًا') }
  }
  useEffect(() => {
    try {
      const w = localStorage.getItem('atheer-sql-offline-ready')
      if (w) setPrepStatus('✓ جاهز للعمل دون إنترنت (آخر تجهيز: ' + w + ')')
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    if (ready || bootError || duplicateTab) return
    const t0 = Date.now()
    const id = setInterval(() => setBootSecs(Math.floor((Date.now() - t0) / 1000)), 250)
    return () => clearInterval(id)
  }, [ready, bootError, duplicateTab])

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
    ch.onmessage = (e) => {
      ;(window as unknown as { __ATHEER_SQL_LAST_BOOT?: number }).__ATHEER_SQL_LAST_BOOT = Date.now()
      setBoot(e.data as BootProgress)
    }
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
        const rows = await queryRowsArray(String(d.sql || ''))
        reply({ ok: true, rows })
      } catch (err) {
        reply({ ok: false, error: describeError(err) })
      }
    }
    window.addEventListener('message', onVerify)
    return () => window.removeEventListener('message', onVerify)
  }, [])

  useEffect(() => {
    ;(window as unknown as { __ATHEER_SQL_LAST_BOOT?: number }).__ATHEER_SQL_LAST_BOOT = Date.now()
    getDb()
      .then(() => {
        ;(window as unknown as { __ATHEER_SQL_READY?: boolean }).__ATHEER_SQL_READY = true
        try { sessionStorage.removeItem(BOOT_RECOVERY_KEY) } catch { /* ignore */ }
        setReady(true)
        setBootError(null)
        refreshSchema()
      })
      .catch((e) => {
        if (isDuplicateTabError(e)) {
          setDuplicateTab(true)
          return
        }
        if (claimAutoBootRecovery()) {
          setBootRecovering(true)
          void clearAssetCachesAndReload()
          return
        }
        setBootError(describeError(e))
      })
  }, [refreshSchema])

  useEffect(() => {
    if (!showHelp) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setShowHelp(false); return }
      if (e.key !== 'Tab') return
      const dialog = document.querySelector('.lab-guide')
      if (!dialog) return
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => !el.hasAttribute('disabled'))
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    document.getElementById('lab-guide-close')?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      previouslyFocused?.focus?.()
    }
  }, [showHelp])

  useEffect(() => {
    if (!showTools) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowTools(false)
        document.querySelector<HTMLElement>('.lab-tools-toggle')?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showTools])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2000)
    return () => clearTimeout(t)
  }, [toast])

  const run = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || !ready || running) return
      // The «بياناتي وتقدّمي» panel must never cover results or the error
      // explanation: collapse it the moment a run starts (it also lives in
      // normal flow below the app, at a lower layer — see styles.css).
      document.getElementById('atheerMyData')?.dispatchEvent(new CustomEvent('atheer-collapse-mydata'))
      setRunning(true)
      setError(null)
      // ATH-REVIEW2: clear the previous result the moment a new run starts,
      // then REPLACE it wholesale on success (setResults(res) below) or with
      // null on error — never merge, so no column from an earlier query can
      // stay visible inside a later result table.
      setResults(null)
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

  const onCancelRun = useCallback(async () => {
    if (cancelling) return
    if (storageMode === 'Memory' && !confirm('إيقاف التنفيذ؟\n\nسيُعاد تشغيل محرك SQL. في الوضع المؤقت الحالي قد تُفقد جداولك غير المحفوظة وتعود بيانات البداية.')) return
    setCancelling(true)
    try {
      await cancelRunningQuery()
      setToast('تم إيقاف التنفيذ وإعادة تشغيل المحرك')
    } finally {
      setCancelling(false)
      refreshSchema()
    }
  }, [cancelling, refreshSchema])

  const onFormat = useCallback(() => {
    // sql-formatter loads on first use only (see lib/sql.ts).
    void formatSql(sql)
      .then((formatted) => setSql(formatted))
      .catch(() => { /* keep the draft exactly as written */ })
  }, [sql])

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
      <a className="skip-link" href="#sql-editor">تخطَّ إلى محرر SQL</a>
      <header className="brand-banner" aria-label="معامل أثير">
        <img className="brand-image" src={`${import.meta.env.BASE_URL}atheer-logo.svg`} alt="شعار ATHEER LABS — معامل أثير" width={96} height={96} />
        <div className="brand-copy">
          <h1>ATHEER SQL LAB</h1>
          <p dir="rtl">المعرفة • التطبيق • الابتكار</p>
        </div>
      </header>
      <nav className="lab-nav" aria-label="التعلم: الأدوات والدليل والمنهج" dir="rtl">
        <button
          type="button"
          className="lab-nav-btn lab-tools-toggle"
          aria-haspopup="menu"
          aria-controls="lab-tools-menu"
          aria-expanded={showTools}
          onClick={() => setShowTools((v) => !v)}
        >
          <span className="lab-nav-icon" aria-hidden="true">🧰</span> أدوات {showTools ? '▴' : '▾'}
        </button>
        <button
          type="button"
          className="lab-nav-btn lab-guide-btn"
          aria-haspopup="dialog"
          aria-expanded={showHelp}
          onClick={() => { setShowHelp(true); setShowTools(false) }}
        >
          <span className="lab-nav-icon" aria-hidden="true">📖</span> دليل الاستخدام والمميزات
        </button>
        <a
          className="lab-nav-btn lab-curriculum-btn"
          href="curriculum.html"
          target="_blank"
          rel="noopener noreferrer"
        >
<span className="lab-nav-icon" aria-hidden="true">📚</span> المنهج الشامل
        </a>
        <button
          type="button"
          className="lab-nav-btn lab-prep-btn"
          onClick={prepareOffline}
        >
          <span className="lab-nav-icon" aria-hidden="true">📥</span> تجهيز دون إنترنت
        </button>
        {prepStatus && (
          <span className="lab-nav-status" role="status">{prepStatus}</span>
        )}
        {showTools && (
          <div className="lab-tools-menu" id="lab-tools-menu" role="menu" aria-label="أدوات التعلم">
            <a
              className="lab-nav-btn"
              href="exercises.html"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setShowTools(false)}
            >
              <span className="lab-nav-icon" aria-hidden="true">📝</span> التمارين
            </a>
            <a className="lab-nav-btn lab-nav-feedback" href="feedback.html" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              <span className="lab-nav-icon" aria-hidden="true">✓</span> التصحيح الفوري
            </a>
            <a className="lab-nav-btn" href="errors.html" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              <span className="lab-nav-icon" aria-hidden="true">🩹</span> شرح الأخطاء
            </a>
            <a className="lab-nav-btn" href="levels.html" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              <span className="lab-nav-icon" aria-hidden="true">⭐</span> التمارين المتدرجة
            </a>
            <a className="lab-nav-btn" href="datasets/" target="_blank" rel="noopener noreferrer" onClick={() => setShowTools(false)}>
              <span className="lab-nav-icon" aria-hidden="true">🗂️</span> بيانات التدريب
            </a>
          </div>
        )}
      </nav>
      {showHelp && (
        <div className="lab-guide-overlay" onClick={() => setShowHelp(false)}>
          <section
            className="lab-guide"
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="دليل الاستخدام والمميزات"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lab-guide-head">
              <h2>📖 دليل الاستخدام والمميزات</h2>
              <button id="lab-guide-close" type="button" className="btn lab-guide-close" onClick={() => setShowHelp(false)}>
                إغلاق ✕
              </button>
            </div>
            <p className="lab-guide-note">يمكنك إغلاق هذا الدليل بزر «إغلاق» أو بمفتاح Escape أو بالضغط خارج اللوحة.</p>

            <h3>١) خطوات البدء</h3>
            <ol>
              <li>ادخل مباشرة وابدأ التعلم بنفسك: المعمل مفتوح للجميع دون تسجيل ودون فصل، ولا حاجة لحساب.</li>
              <li>انتظر حتى يصبح زر <strong dir="ltr">▶ Run</strong> مفعّلًا (أثناء تحميل محرك PostgreSQL يظهر «جارٍ التحميل…»).</li>
              <li>اكتب أمر SQL في «محرر أوامر SQL»، مثل: <code dir="ltr">SELECT * FROM students;</code></li>
              <li>اضغط <strong dir="ltr">▶ Run</strong> لتنفيذ الأمر، أو اضغط <kbd dir="ltr">Ctrl/⌘ + Enter</kbd> وأنت داخل المحرر. أثناء التنفيذ يتعطّل الزر ويعرض «جارٍ التشغيل…» ثم يعود كما كان.</li>
              <li>تظهر النتيجة في «نتائج التنفيذ» مع عدد الصفوف وزمن التنفيذ بالمللي ثانية. إذا نفّذت عدة أوامر معًا تظهر تبويبات مرقّمة <span dir="ltr">#1</span>، <span dir="ltr">#2</span>… لكل نتيجة.</li>
            </ol>

            <h3>٢) الأزرار الرئيسية ووظيفتها</h3>
            <ul>
              <li><strong dir="ltr">▶ Run</strong>: تنفيذ أمر SQL المكتوب في المحرر (الاختصار: <kbd dir="ltr">Ctrl/⌘ + Enter</kbd>).</li>
              <li><strong>تنسيق الكود</strong>: ترتيب صياغة الأمر لتسهيل قراءته (الاختصار: <kbd dir="ltr">Shift + Ctrl/⌘ + F</kbd>)، دون تغيير معناه.</li>
              <li><strong>توسيع ⛶ / تصغير</strong>: تكبير مساحة المحرر أو إعادتها.</li>
              <li><strong>الجداول</strong>: عرض جداول قاعدة بياناتك وأعمدتها وأنواعها والمفاتيح، مع خانة «تصفية الجداول والأعمدة…». زر «استعلام» بجانب أي جدول يدرج أمر <code dir="ltr">SELECT</code> جاهزًا له في المحرر، والضغط على اسم عمود يدرج اسمه.</li>
              <li><strong>سجل الأوامر</strong>: أوامرك المنفذة سابقًا (حتى 200 أمر) مع وقتها ونتيجتها؛ اضغط الأمر لتحميله في المحرر، أو «إعادة تشغيل» لتنفيذه فورًا، أو «مسح السجل» لحذفه.</li>
              <li><strong>تصدير CSV</strong>: يظهر في شريط النتائج بعد تنفيذ استعلام أعاد صفوفًا، وينزّل النتيجة ملف <code dir="ltr">result.csv</code>.</li>
              <li><strong>الملفات والأدوات ▾</strong>: «حفظ SQL» و«فتح ملف SQL» لملف الكود، و«حفظ نسخة المشروع» و«فتح مشروع محفوظ» لنسخة قاعدة البيانات كاملة، و«مشاركة» لنسخ رابط فيه كودك الحالي.</li>
              <li><strong>استعادة البيانات الأصلية</strong> (داخل «الملفات والأدوات»): حذف جداولك واستعادة جداول البداية السبعة كما كانت؛ يبقى سجل الأوامر محفوظًا. يطلب تأكيدًا قبل التنفيذ.</li>
              <li><strong>بدء مشروع جديد</strong> (داخل «الملفات والأدوات»): حذف كل الجداول بما فيها بيانات البداية والبدء بقاعدة فارغة؛ لا يمكن التراجع، ويطلب تأكيدًا.</li>
              <li><strong>المنهج الشامل</strong>: فتح منهج SQL الكامل (انظر القسم ٤).</li>
              <li><strong>🧰 أدوات</strong>: قائمة فيها «التمارين»، و«التصحيح الفوري»، و«شرح الأخطاء»، و«التمارين المتدرجة»، و«بيانات التدريب».</li>
              <li><strong>☾ / ☀</strong> (أعلى شريط الأدوات): تبديل المظهر الفاتح والداكن داخل المعمل، ويُحفظ اختيارك على جهازك.</li>
              <li><strong>⏹ إيقاف التنفيذ</strong>: يظهر أثناء تشغيل استعلام طويل لإيقافه وإعادة تشغيل المحرك. وإن تجاوز أي تنفيذ 30 ثانية يُلغى تلقائيًا برسالة عربية حتى لا يتجمد المعمل، وتبقى بياناتك المحفوظة كما هي.</li>
              <li><strong>☰ أدوات سريعة</strong> (زر عائم واحد أسفل الصفحة): قائمة واحدة فيها «أدواتي» للبحث والمفضلة وأخطائك وخطة يومك والطباعة، و«اسأل واشرح لي»، وتكبير الخط <span dir="ltr">A+ / A−</span>، و«بياناتي وتقدّمي» لتصدير تقدمك واستيراده. تُغلق القائمة بمفتاح <kbd dir="ltr">Escape</kbd>.</li>
            </ul>

            <h3>٣) تنفيذ الاستعلامات وتصحيح الأخطاء</h3>
            <ul>
              <li>يمكنك تنفيذ أمر واحد أو عدة أوامر مفصولة بفاصلة منقوطة <code dir="ltr">;</code> في ضغطة <strong dir="ltr">Run</strong> واحدة.</li>
              <li>المحرر يقترح أسماء جداولك وأعمدتها أثناء الكتابة (إكمال تلقائي)، ويُكتب كلمات SQL المفتاحية بأحرف كبيرة.</li>
              <li>إذا فشل التنفيذ تظهر رسالة الخطأ الأصلية من PostgreSQL، وتحتها «شرح الخطأ بالعربية»: معنى الخطأ وسببه المحتمل وخطوات إصلاحه. ولشرح أوسع افتح «شرح الأخطاء» من قائمة «🧰 أدوات».</li>
              <li>نصيحة عند الخطأ: راجع أسماء الجداول والأعمدة من قسم «الجداول»، وجرّب تنفيذ جزء أصغر من الأمر لتحديد موضع المشكلة.</li>
            </ul>

            <h3>٤) المنهج والتمارين</h3>
            <ul>
              <li><strong>المنهج الشامل</strong>: 12 وحدة (الوحدات 1–6 مسار أساسي، و7–12 مسار متقدم)، في كل وحدة تمرينان وسؤال تقويم — أي 24 تمرينًا و12 سؤال تقويم — إضافة إلى بنك 120 مهارة فرعية وبنك 60 تحديًا قصيرًا متدرجًا.</li>
              <li><strong>التمارين</strong>: تمارين تطبيقية عربية على جداول البداية تُحل داخل المعمل.</li>
              <li><strong>التمارين المتدرجة</strong>: تمارين مرتبة بالمستوى تُصحَّح بمقارنة نتيجتك الفعلية بالنتيجة المرجعية على محرك PostgreSQL نفسه، وتُمنح نجمة عن كل تمرين منجز، ويُحفظ تقدمك ومسوداتك على جهازك.</li>
              <li><strong>التصحيح الفوري</strong>: صفحة للتحقق الفوري من إجاباتك.</li>
              <li><strong>بيانات التدريب</strong>: ثلاث مجموعات بيانات افتراضية للتدريب (درجات الطلاب، مبيعات المتجر، الموظفون) بصيغة CSV.</li>
            </ul>

            <h3>٥) الحفظ والتقدم والتصدير</h3>
            <ul>
              <li>مسودة الكود في المحرر، وسجل الأوامر، واختيار المظهر، وتقدم التمارين المتدرجة: كلها تُحفظ تلقائيًا في متصفحك على جهازك.</li>
              <li>قاعدة بياناتك (جداولك وبياناتك) تُحفظ محليًا على جهازك أيضًا، فتبقى بعد إغلاق الصفحة وإعادة فتحها في المتصفح نفسه. إذا ظهر تنبيه «وضع مؤقت» أو «وضع توافق الجوال» فاحفظ نسخة المشروع احتياطيًا قبل الإغلاق.</li>
              <li>للتصدير والنسخ الاحتياطي: «حفظ SQL» لملف الكود، و«حفظ نسخة المشروع» لنسخة قاعدة البيانات كاملة (تُفتح لاحقًا بـ«فتح مشروع محفوظ»)، و«تصدير CSV» لنتيجة استعلام، و«مشاركة» لرابط فيه كودك. ولتقدمك: «بياناتي وتقدّمي» من قائمة «☰ أدوات سريعة» تصدّر ملف تقدم هذا المعمل فقط، واستيراده يتحقق من الملف أولًا ويطلب تأكيدًا قبل استبدال تقدمك.</li>
              <li>حدّ مهم: الحفظ المحلي مرتبط بهذا المتصفح وهذا الجهاز؛ مسح بيانات المتصفح أو تغيير الجهاز يفقد المحفوظ ما لم تكن قد صدّرت نسخة.</li>
            </ul>

            <h3>٦) الدخول والخصوصية</h3>
            <p>المعمل مفتوح للجميع: تدخل مباشرة وتتعلم بنفسك وبسرعتك، دون تسجيل ودون فصل ودون حساب، وقاعدة بياناتك واستعلاماتك محفوظة على جهازك. لا يُرسل أي سجل نشاط إلا إذا وُجدت جلسة طالب فصلي مسجلة على هذا النطاق، فيُرسل عندها اسم التمرين ونتيجته لمتابعة المعلمة.</p>

            <h3>٧) المميزات</h3>
            <ul>
              <li>قاعدة بيانات PostgreSQL حقيقية تعمل داخل متصفحك (PGlite)، دون خادم قاعدة بيانات ودون حساب.</li>
              <li>سبعة جداول بداية جاهزة للتدريب: <code dir="ltr">cities</code>، <code dir="ltr">users</code>، <code dir="ltr">photos</code>، <code dir="ltr">comments</code>، <code dir="ltr">likes</code>، <code dir="ltr">classes</code>، <code dir="ltr">students</code> — بياناتها افتراضية للتعليم، وتُستعاد كما هي بزر «استعادة البيانات الأصلية».</li>
              <li>محرر SQL بإكمال تلقائي من جداولك وأعمدتها، وتنسيق للكود، واختصار تنفيذ <kbd dir="ltr">Ctrl/⌘ + Enter</kbd>.</li>
              <li>متصفح جداول وأعمدة، وسجل أوامر قابل لإعادة التشغيل، وتصدير النتائج CSV.</li>
              <li>شرح تلقائي للخطأ بالعربية عند فشل التنفيذ، وصفحة «شرح الأخطاء».</li>
              <li>منهج شامل من 12 وحدة و120 مهارة فرعية و60 تحديًا، وتمارين متدرجة بنجوم وحفظ تقدم محلي.</li>
              <li>حفظ وفتح ملفات SQL، ونسخ احتياطي للمشروع واستعادته، ومشاركة رابط فيه الكود.</li>
              <li>بعد أول زيارة ناجحة وتحميل المحرك، يمكن فتح المعمل وتنفيذ SQL دون اتصال بالإنترنت، ما دام متصفحك يدعم التخزين المحلي ولم تُمسح بياناته.</li>
              <li>مظهر فاتح وداكن من زر ☾ / ☀ في شريط الأدوات، وقائمة عائمة واحدة «☰ أدوات سريعة» أسفل الصفحة لتكبير الخط وتصغيره و«اسأل واشرح لي» و«أدواتي» و«بياناتي وتقدّمي».</li>
            </ul>

            <h3>٨) روابط المنصة وبقية المعامل</h3>
            <div className="lab-guide-links">
              <a href="https://atheer-labs.com/" target="_blank" rel="noopener noreferrer">منصة معامل أثير</a>
              <a href="https://atheer-labs.com/python.html" target="_blank" rel="noopener noreferrer">معمل Python</a>
              <a href="https://atheer-labs.com/sql.html" target="_blank" rel="noopener noreferrer">معمل SQL</a>
              <a href="https://atheer-labs.com/qudrat.html" target="_blank" rel="noopener noreferrer">تدريب القدرات</a>
              <a href="https://atheer-labs.com/tachseeli.html" target="_blank" rel="noopener noreferrer">تدريب التحصيلي</a>
            </div>
          </section>
        </div>
      )}
      <header className="toolbar">
        <h2 className="workspace-title" dir="rtl">معمل قواعد البيانات</h2>
        <div className="toolbar-group" role="group" aria-label="التنفيذ">
        <button
          type="button"
          className="btn primary run-btn"
          dir="ltr"
          onClick={onRun}
          disabled={!ready || running}
          aria-label={running ? 'جارٍ التشغيل' : 'Run — تنفيذ أمر SQL'}
          title="تنفيذ أمر SQL (Ctrl/⌘ + Enter)"
        >
          {!ready ? '⏳ جارٍ التحميل…' : running ? '⏳ جارٍ التشغيل…' : '▶ Run'}
          {ready && !running && <kbd>Ctrl/⌘+Enter</kbd>}
        </button>
        {running && (
          <button type="button" className="btn outline-danger cancel-run-btn" onClick={onCancelRun} disabled={cancelling}>
            {cancelling ? '⏳ جارٍ الإيقاف…' : '⏹ إيقاف التنفيذ'}
          </button>
        )}
        <button className="btn" onClick={onFormat}>
          تنسيق الكود
        </button>
        <button className="btn" onClick={() => setExpanded((v) => !v)} aria-pressed={expanded}>
          {expanded ? 'تصغير' : 'توسيع ⛶'}
        </button>
        </div>
        <div className="toolbar-group" role="group" aria-label="الملفات">
        <details className="tools-menu">
          <summary className="btn">الملفات والأدوات ▾</summary>
          <div
            className="tools-actions"
            onClick={(e) => {
              // ATH-SQL-UI-REWORK: choosing any file action closes the
              // dropdown, so its panel can never stay open over the editor.
              if ((e.target as HTMLElement).closest('button')) {
                e.currentTarget.closest('details')?.removeAttribute('open')
              }
            }}
          >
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
        </div>
        <span className="spacer" />
        <div className="toolbar-group" role="group" aria-label="الإعدادات">
        <button className="btn ghost theme-btn" onClick={() => setDark((d) => !d)} title="تبديل المظهر الفاتح/الداكن" aria-label="تبديل المظهر الفاتح/الداكن">
          {dark ? '☀' : '☾'}
        </button>
        </div>
      </header>

      {!ready && !bootError && !duplicateTab && (
        <div className="boot-strip" dir="rtl" role="status" aria-live="polite">
          <BootBar progress={boot} secs={bootSecs} />
          <p className="boot-strip-note">الواجهة جاهزة للكتابة الآن — اكتب الكود أثناء تجهيز المحرك، وسيُفعَّل زر Run فور اكتمال التشغيل.</p>
        </div>
      )}

      {ready && storageMode !== 'OPFS' && <div className="storage-notice" role="status" dir="rtl">{storageMode === 'Memory' ? '⚠️ وضع مؤقت (ذاكرة): التخزين الدائم غير متاح في هذا التبويب، فكل جدول تنشئه هنا سيختفي عند إغلاق الصفحة. بياناتك وجداولك المحفوظة سابقًا لم تُحذف. لا تبدأ عملًا مهمًا هنا: أغلق أي تبويب آخر للمعمل ثم أعد تحميل الصفحة ليعمل الحفظ الدائم، أو احفظ نسخة المشروع قبل الإغلاق.' : 'وضع توافق الجوال: تخزين منفصل محلياً. احفظ نسخة المشروع احتياطياً. الجداول القديمة لم تُحذف.'}</div>}
      {exercise && (
        <section className="exercise-instructions" dir="rtl" aria-label="تعليمات التمرين">
          <div className="exercise-instructions-head">
            <h2>📝 {exercise.title}</h2>
            <button type="button" className="btn" onClick={() => setExercise(null)}>
              إغلاق ✕
            </button>
          </div>
          {exercise.body && (
            <div className="exercise-instructions-body">
              {exercise.body.split('\n').filter((l) => l.trim()).map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          )}
        </section>
      )}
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
           <div className="pane-head" dir="rtl"><span><span className="pane-icon" aria-hidden="true">🗄️</span> محرر أوامر SQL</span> <span className="pane-subtitle">PostgreSQL</span></div>
            <div className="pane-body editor">
              <Suspense
                fallback={
                  <textarea
                    className="editor-fallback"
                    dir="ltr"
                    value={sql}
                    onChange={(e) => setSql(e.target.value)}
                    placeholder="SELECT * FROM students;"
                    aria-label="محرر أوامر SQL — جارٍ تجهيز المحرر المتقدم"
                    spellCheck={false}
                  />
                }
              >
                <SqlEditor
                  value={sql}
                  onChange={setSql}
                  onRun={onRun}
                  onFormat={onFormat}
                  schema={schema}
                  dark={dark}
                />
              </Suspense>
            </div>
            <div className="workspace-nav"><a href="#" onClick={(e) => { e.preventDefault(); document.getElementById('sql-output')?.scrollIntoView({ block: 'start' }) }}>النتائج ↓</a><span className="pane-subtitle">SQL</span></div>
          </div>
          <Splitter
            orientation="row"
            label="ارتفاع المحرر"
            onMove={dragEditor}
            onNudge={(d) => editorH.save(clamp(editorH.size + d * 2, 15, 85))}
            onReset={editorH.reset}
            value={editorH.size}
            min={15}
            max={85}
          />
          <div id="sql-output" className="pane result-pane">
            <div className="pane-head" dir="rtl"><span><span className="pane-icon" aria-hidden="true">📊</span> نتائج التنفيذ</span> <span className="pane-subtitle">نتائج</span></div>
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
          value={side.size}
          min={220}
          max={720}
        />

        <aside className="col side">
          <div className="pane">
            <div
              className="pane-head tabsbar"
              role="tablist"
              aria-label="الجداول وسجل الأوامر"
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                e.preventDefault()
                const next = tab === 'schema' ? 'history' : 'schema'
                setTab(next)
                requestAnimationFrame(() =>
                  document.getElementById(`side-tab-${next}`)?.focus(),
                )
              }}
            >
              <button
                type="button"
                id="side-tab-schema"
                role="tab"
                aria-selected={tab === 'schema'}
                tabIndex={tab === 'schema' ? 0 : -1}
                className={tab === 'schema' ? 'tab active' : 'tab'}
                onClick={() => setTab('schema')}
              >
                <span className="pane-icon" aria-hidden="true">🗂️</span> الجداول
              </button>
              <button
                type="button"
                id="side-tab-history"
                role="tab"
                aria-selected={tab === 'history'}
                tabIndex={tab === 'history' ? 0 : -1}
                className={tab === 'history' ? 'tab active' : 'tab'}
                onClick={() => setTab('history')}
              >
                <span className="pane-icon" aria-hidden="true">🕘</span> سجل الأوامر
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

      {bootRecovering && (
        <div className="boot-error" role="status" dir="rtl">
          <div className="boot-card">
            <h2>جارٍ التعافي تلقائيًا…</h2>
            <p>تعذّر تشغيل PostgreSQL، فسنمسح نسخة ملفات المعمل القديمة المحفوظة في المتصفح فقط ونعيد التحميل مرة واحدة. بياناتك وجداولك المحفوظة لم تُحذف ولن تُمس.</p>
          </div>
        </div>
      )}
      {duplicateTab && (
        <div className="boot-error" role="alert" dir="rtl">
          <div className="boot-card">
            <h2>المعمل مفتوح في تبويب آخر</h2>
            <p>
              معمل SQL مفتوح في تبويب آخر في هذا المتصفح، ولا يعمل إلا في تبويب واحد حتى لا تتعارض الجداول المحفوظة. أغلق التبويب الآخر وارجع هنا، أو أغلق هذا التبويب وتابع عملك في التبويب الآخر.
            </p>
            <p className="muted">
              لم يبدأ هذا التبويب بأي وضع مؤقت، ولم تُحذف أي بيانات أو جداول محفوظة.
            </p>
            <div className="boot-actions">
              <button className="btn" onClick={() => location.reload()}>
                أعد التحميل بعد إغلاق التبويب الآخر
              </button>
            </div>
          </div>
        </div>
      )}
      {bootError && (
        <div className="boot-error" role="alert" dir="rtl">
          <div className="boot-card">
            <h2>تعذر تشغيل PostgreSQL</h2>
            <pre dir="ltr">{bootError}</pre>
            <p className="muted">
              حاول المعمل تلقائيًا بوضع الذاكرة المؤقت ثم بمسح نسخة الملفات القديمة وإعادة التحميل، ولم ينجح بعد. قد تكون المشكلة في توافق المتصفح أو التخزين أو الاتصال. لم تُحذف بياناتك. جرّب إعادة التحميل أو متصفحًا آخر، أو أغلق الرسالة واحفظ الكود.
            </p>
            <div className="boot-actions">
              <button className="btn" onClick={() => location.reload()}>
                إعادة المحاولة
              </button>
              <button className="btn" onClick={() => { try { sessionStorage.setItem(BOOT_RECOVERY_KEY, '1') } catch { /* ignore */ } void clearAssetCachesAndReload() }}>
                مسح نسخة الملفات القديمة وإعادة التحميل
              </button>
              <button className="btn" onClick={() => setBootError(null)}>إغلاق وحفظ الكود</button>
            </div>
          </div>
        </div>
      )}

      <footer className="brand-footer" dir="rtl">
        <span>© 2026 أثير محمد عبدالله قاسم — ATHEER LABS<br />إعداد وتطوير: أثير محمد عبدالله قاسم — Atheer Mohammed Abdullah Qassim</span>
        <span className="brand-footer-credit">مبني على مشروع <a href="https://github.com/aviv-rs/pg-sandbox" target="_blank" rel="noopener noreferrer" dir="ltr">pg-sandbox</a> مفتوح المصدر، مع الحفاظ على حقوق مطوّره الأصلي وترخيصه</span>
        <span className="brand-footer-links">
          <a href="https://docs.google.com/forms/d/e/1FAIpQLSfmLWEpFYng74PyprCIosic6tGOwONxQQQKO4GBvPZ3vxKb-g/viewform" target="_blank" rel="noopener noreferrer">⭐ قيّم تجربتك</a>
          <a href="https://docs.google.com/forms/d/e/1FAIpQLSfWdUsWNTLD7cZsQrUNhcI9ItoeFKHpCIb0ivrY433_2s7qdA/viewform" target="_blank" rel="noopener noreferrer">🛠️ الإبلاغ عن مشكلة أو تقديم اقتراح</a>
        </span>
      </footer>
      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  )
}

function BootBar({ progress, secs }: { progress: BootProgress | null; secs: number }) {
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
        <span className="boot-secs">{secs} ث</span>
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
