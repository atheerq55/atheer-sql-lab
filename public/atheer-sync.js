/* ATHEER LABS progress sync - local-first, public open without registration.
   Sends log_activity only for a registered (فصلي) student session.
   English digits are preserved; existing links and rights are untouched. */
(function () {
  var SUPABASE_URL = 'https://pvzsaiqtrirbnmadazsq.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2enNhaXF0cmlyYm5tYWRhenNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxMzEwNjcsImV4cCI6MjExMzcwNzA2N30.KLyDZkIZsL_6BmesMxdGqprZGJ5lPWJQbpXMBk2OgOk';
  function normalizeExerciseName(name) {
    return String(name == null ? '' : name)
      .replace(/[\u2713\u2714\u2705\u2B50\u2605\u2611]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  window.atheerSyncProgress = function (lab, exercise, score) {
    var cleanName = normalizeExerciseName(exercise);
    var rec = { lab: lab, exercise: cleanName, score: score, at: new Date().toISOString() };
    var isDuplicate = false;
    try {
      var progKey = 'atheer-' + String(lab).toLowerCase() + '-progress-log-v1';
      var log = JSON.parse(localStorage.getItem(progKey)) || [];
      /* Unified completion registry — ONE completion, ONE record.
         A single completion can be reported by two sources: the exercise
         page's explicit call (clean title, score 100) and this file's DOM
         observer (title derived from the card heading, which carries a
         trailing tick, and often a null score). The old guard only compared
         log[0] by exact title within 4s, so the pair slipped through as two
         attempts (counter jumped by 2). Now: any report for the same lab +
         same NORMALIZED exercise within 30 seconds, anywhere in the log,
         is the same completion. It is merged (a missing score is filled
         from the richer report) and never appended twice. A completion
         after that window is a genuine new attempt and is recorded.
         Failed attempts (score < 100) are recorded too, with their actual
         score, and are never merged with a success — see the outcome-aware
         check inside the loop below. */
      var now = Date.now(), dup = null;
      /* The log is newest-first: only the MOST RECENT record for this same
         exercise inside the window can be the same attempt. Outcome-aware:
         a FAILED attempt (score < 100) and a SUCCESS (100) are two different
         attempts, never one — both are recorded with their actual scores.
         Reports merge only when their scores are compatible (equal, or
         either has none: the DOM observer often reports no score for the
         same event). */
      for (var i = 0; i < log.length; i++) {
        var e = log[i];
        if (!e || e.lab !== rec.lab) continue;
        if (normalizeExerciseName(e.exercise) !== cleanName) continue;
        if (now - new Date(e.at).getTime() >= 30000) continue;
        if (e.score == null || rec.score == null || e.score === rec.score) dup = e;
        break;
      }
      if (dup) {
        isDuplicate = true;
        if (dup.score == null && rec.score != null) {
          dup.score = rec.score; dup.exercise = cleanName;
          localStorage.setItem(progKey, JSON.stringify(log.slice(0, 200)));
        }
      } else {
        log.unshift(rec);
        log = log.slice(0, 200);
        localStorage.setItem(progKey, JSON.stringify(log));
      }
      /* Live counter: refresh any visible attempts counter immediately —
         no page refresh needed. */
      try {
        var els = document.querySelectorAll('[data-atheer-progress-count]');
        for (var j = 0; j < els.length; j++) els[j].textContent = String(log.length);
        window.dispatchEvent(new CustomEvent('atheer-progress-updated', { detail: { lab: lab, count: log.length } }));
      } catch (e2) {}
    } catch (e) {}
    if (isDuplicate) return;
    var session = null;
    try { session = JSON.parse(sessionStorage.getItem('atheer-cloud-session-v1')); } catch (e) {}
    if (!session || session.role !== 'student' || !session.token) return;
    fetch(SUPABASE_URL + '/rest/v1/rpc/log_activity', {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_session_token: session.token,
        p_event: (score != null && score < 100 ? 'محاولة تمرين ' : 'إكمال تمرين ') + lab,
        p_detail: (score != null && score < 100
          ? 'حاول تمرين «' + cleanName + '» بنتيجة ' + score + '%'
          : 'أكملت تمرين «' + cleanName + '»' + (score != null ? ' بنتيجة ' + score + '%' : ''))
      })
    }).catch(function () {});
  };
  var script = document.currentScript;
  var lab = (script && script.getAttribute('data-lab')) || ({python:'Python',sql:'SQL',qudrat:'qudrat',tachseeli:'tachseeli'}[(document.documentElement.getAttribute('data-lab-id')||'').toLowerCase()]) || 'Python';
  var armedUntil = 0, lastKey = '', lastAt = 0;
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest && ev.target.closest('button,a,[role="button"]');
    if (!btn) return;
    var t = (btn.textContent || '').trim();
    if (/تشغيل|تحقق|فحص|إرسال|Run|Check|Submit/i.test(t)) armedUntil = Date.now() + 20000;
  }, true);
  var success = /أحسنت|إجابة صحيحة|الإجابة صحيحة|تم إكمال|اكتمل التمرين|نجحت|Correct|Well done/i;
  function exerciseName(node) {
    /* Climb from the feedback node to the SMALLEST ancestor that carries a
       heading, so each exercise is logged under its own title. The old code
       stopped at the nearest div (the feedback box itself, which has no
       heading) and fell back to the page title — merging every exercise on
       the page into one identical log identity. */
    var cur = (node && node.nodeType === 1) ? node : (node && node.parentElement);
    while (cur && cur !== document.body) {
      var h = cur.querySelector && cur.querySelector('h1,h2,h3');
      if (h) {
        var name = h.textContent.trim();
        if (name && name.length <= 120) return name;
      }
      cur = cur.parentElement;
    }
    return document.title || ('تمرين ' + lab);
  }
  function check(node) {
    if (Date.now() > armedUntil || !node) return;
    var text = (node.textContent || '').trim();
    if (!text || text.length > 500 || !success.test(text)) return;
    var m = text.match(/(\d{1,3})\s*%/);
    var score = m ? Number(m[1]) : null;
    var name = exerciseName(node);
    var key = lab + '|' + name + '|' + text.slice(0, 80);
    if (key === lastKey && Date.now() - lastAt < 8000) return;
    lastKey = key; lastAt = Date.now(); armedUntil = 0;
    window.atheerSyncProgress(lab, name, score);
  }
  function start() {
    if (!document.body || !window.MutationObserver) return;
    new MutationObserver(function (muts) {
      if (Date.now() > armedUntil) return;
      muts.forEach(function (mu) {
        if (mu.type === 'characterData') check(mu.target.parentElement);
        mu.addedNodes && mu.addedNodes.forEach(function (n) { if (n.nodeType === 1) check(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* ATHEER LABS offline: register same-scope service worker after first load. */
(function(){try{if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){});});}}catch(e){}})();

/* ATHEER LABS: written + spoken explanation in Python/SQL labs. */
(function(){
  if(window.__atheerExplain) return; window.__atheerExplain=true;
  var isSql=((document.currentScript&&document.currentScript.getAttribute('data-lab'))||document.documentElement.getAttribute('data-lab-id')||'').toLowerCase()==='sql';
  var topics=isSql?[
    [/select|استعلام|عرض/i,'SELECT تعرض الأعمدة المطلوبة من الجدول. اكتب أسماء الأعمدة بعد SELECT، ثم FROM واسم الجدول.'],
    [/where|شرط|تصفية/i,'WHERE تصفّي الصفوف بشرط، فلا تظهر إلا الصفوف التي تحقق الشرط.'],
    [/join|ربط|جدولين/i,'JOIN يربط جدولين بعمود مشترك، وغالبًا نكتب شرط الربط بعد ON.'],
    [/group|تجميع|count|sum|avg/i,'GROUP BY تجمّع الصفوف المتشابهة، ودوال مثل COUNT وSUM وAVG تحسب نتيجة لكل مجموعة.'],
    [/order|ترتيب/i,'ORDER BY ترتّب النتائج تصاعديًا ASC أو تنازليًا DESC.'],
    [/insert|إضافة|إدخال/i,'INSERT INTO تضيف صفًا جديدًا: حدّد الجدول والأعمدة ثم القيم بعد VALUES.'],
    [/update|تحديث|تعديل/i,'UPDATE تعدّل بيانات موجودة، ولا تنسَ WHERE حتى لا تعدّل كل الصفوف.'],
    [/delete|حذف/i,'DELETE تحذف صفوفًا، وWHERE تحدد الصفوف المقصودة بدقة.'],
    [/primary|مفتاح|أساسي/i,'المفتاح الأساسي يعرّف كل صف تعريفًا فريدًا ولا يتكرر.']
  ]:[
    [/print|طباعة|إخراج/i,'print تعرض النتيجة على الشاشة. ما بين القوسين هو ما سيظهر للمستخدم.'],
    [/input|إدخال|مستخدم/i,'input تأخذ قيمة من المستخدم كنص، وحوّلها بـ int أو float عند الحاجة لحساب.'],
    [/for|تكرار|حلقة/i,'حلقة for تكرر تنفيذ الأسطر عددًا معروفًا أو على عناصر قائمة، وانتبه للمسافة البادئة.'],
    [/while|بينما/i,'حلقة while تكرر ما دام الشرط صحيحًا، وغيّر قيمة الشرط داخلها حتى لا تدور بلا نهاية.'],
    [/if|شرط|قرار/i,'if تنفّذ الأسطر التابعة إذا كان الشرط صحيحًا، وelse للحالة الأخرى.'],
    [/def|دالة/i,'def تعرّف دالة باسم ومدخلات، وreturn ترجع النتيجة لمن استدعاها.'],
    [/list|قائمة/i,'القائمة تجمع قيمًا مرتبة بين قوسين مربعين، وأول عنصر رقمه صفر.'],
    [/dict|قاموس/i,'القاموس يخزن أزواج مفتاح وقيمة، ونصل للقيمة باسم مفتاحها.'],
    [/متغير|variable/i,'المتغير اسم نخزن فيه قيمة لنستخدمها لاحقًا، وعلامة يساوي تعني التخزين لا المقارنة.'],
    [/خطأ|error|exception/i,'اقرأ آخر سطر في رسالة الخطأ أولًا: فيه نوع الخطأ وسببه، ثم راجع رقم السطر المذكور.']
  ];
  function explain(q){
    q=(q||'').trim();
    for(var i=0;i<topics.length;i++) if(topics[i][0].test(q)) return 'طيب، خلّنا نفهمها معًا على مهل، خطوة خطوة. '+topics[i][1]+' الآن جرّب بنفسك مثالًا صغيرًا واحدًا، ولاحظ النتيجة قبل ما تنتقل للخطوة اللي بعدها. إذا ضبطت معك، فأنت فهمت الفكرة.';
    var sel=(window.getSelection&&String(window.getSelection()).trim())||'';
    if(sel) return 'طيب، خلّنا نمشي على النص المحدد على مهل: «'+sel.slice(0,180)+'». أول خطوة: حدّد وش المطلوب بالضبط. ثاني خطوة: نفّذ جزءًا واحدًا صغيرًا فقط. ثالث خطوة: جرّب وشوف النتيجة، وإذا كانت صحيحة كمّل للجزء اللي بعده بنفس الطريقة.';
    return isSql?'اسأل عن أمر مثل SELECT أو WHERE أو JOIN، أو حدّد نصًا من الصفحة ثم اضغط اشرح لي. تذكّر ترتيب الاستعلام: SELECT ثم FROM ثم WHERE ثم GROUP BY ثم ORDER BY.'
                :'اسأل عن أمر مثل print أو for أو if أو الدوال، أو حدّد نصًا من الصفحة ثم اضغط اشرح لي. جرّب الكود خطوة خطوة ولاحظ النتيجة بعد كل تعديل.';
  }
  function build(){
    if(!document.body||document.getElementById('atheer-explain-btn')) return;
    var style=document.createElement('style');
    style.textContent='#atheer-explain-btn{position:fixed;bottom:calc(18px + env(safe-area-inset-bottom));left:calc(18px + env(safe-area-inset-left));z-index:99999;background:var(--lab-primary);color:#fff;border:2px solid var(--lab-accent);border-radius:999px;padding:12px 18px;font:700 16px system-ui;cursor:pointer;box-shadow:none}#atheer-explain-panel{position:fixed;bottom:calc(76px + env(safe-area-inset-bottom));left:calc(18px + env(safe-area-inset-left));max-height:calc(100dvh - 100px - env(safe-area-inset-bottom));overflow:auto;z-index:99999;width:min(92vw,380px);background:#fff;color:var(--lab-primary);border:2px solid var(--lab-accent);border-radius:16px;padding:14px;font:17px/1.85 system-ui;box-shadow:none;display:none}#atheer-explain-panel textarea{width:100%;box-sizing:border-box;border:1px solid #bbb;border-radius:10px;padding:9px;font:inherit}#atheer-explain-panel button{background:var(--lab-primary);color:#fff;border:0;border-radius:999px;padding:9px 14px;margin:6px 2px;font:700 15px system-ui;cursor:pointer}#atheer-explain-out{background:var(--lab-soft);border-radius:10px;padding:10px;min-height:52px}';
    document.head.appendChild(style);
    var btn=document.createElement('button'); btn.type='button'; btn.id='atheer-explain-btn'; btn.textContent='💬 اسأل واشرح لي'; btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','atheer-explain-panel');
    var panel=document.createElement('div'); panel.id='atheer-explain-panel';
    panel.innerHTML='<strong>اسأل واشرح لي</strong><textarea id="atheer-explain-q" rows="2" placeholder="اكتب سؤالك هنا"></textarea><div><button id="atheer-explain-go">✍️ اشرح لي مكتوبًا</button></div><div id="atheer-explain-out">اكتب سؤالك أو حدّد نصًا من الصفحة.</div>';
    document.body.appendChild(btn); document.body.appendChild(panel);
    var out=panel.querySelector('#atheer-explain-out'), q=panel.querySelector('#atheer-explain-q');
    btn.onclick=function(){panel.style.display=panel.style.display==='block'?'none':'block';if(panel.style.display==='block'&&getComputedStyle(panel).position==='static')panel.scrollIntoView({block:'nearest'});};
    panel.querySelector('#atheer-explain-go').onclick=function(){out.textContent=explain(q.value);};
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
})();

/* ATHEER LABS: 💡 اشرح لي عند كل تمرين — شرح مكتوب مفصل */
(function(){
  function detailed(text){
    var q=(text||'').replace(/\s+/g,' ').trim().slice(0,600);
    return '💡 شرح مفصل خطوة بخطوة:\n١) وش المطلوب؟ اقرأ نص التمرين: «'+q.slice(0,220)+'» وحدّد الناتج المطلوب بالضبط.\n٢) الفكرة: حدّد الأمر أو المفهوم الأساسي في التمرين، وراجع صيغته الصحيحة قبل الكتابة.\n٣) التنفيذ: اكتب جزءًا واحدًا صغيرًا في كل مرة، وشغّل أو تحقق بعد كل جزء.\n٤) التحقق: قارن ناتجك بالمطلوب؛ إذا اختلف، راجع أول سطر يختلف فيه الناتج عن توقعك.\n٥) خطأ شائع: تغيير أكثر من شيء دفعة واحدة؛ غيّر شيئًا واحدًا ثم جرّب.';
  }
  function scan(){
    document.querySelectorAll('section,article,.exercise,.task,.question,li').forEach(function(el){
      if(el.dataset.atheerExplainBtn) return;
      var btns=el.querySelectorAll('button');
      var hasRun=[].some.call(btns,function(b){return /تشغيل|تحقق|فحص|إرسال|Run|Check|Submit/i.test(b.textContent||'')});
      if(!hasRun) return;
      el.dataset.atheerExplainBtn='1';
      var b=document.createElement('button'); b.type='button'; b.textContent='💡 اشرح لي';
      b.style.cssText='background:var(--lab-primary);color:#fff;border:2px solid var(--lab-accent);border-radius:999px;padding:9px 16px;margin:8px 4px;font:700 15px system-ui;cursor:pointer';
      var out=document.createElement('div');
      out.style.cssText='display:none;white-space:pre-line;background:var(--lab-soft);color:var(--lab-primary);border-radius:12px;padding:12px;margin:8px 0;line-height:1.9;font:16px system-ui';
      b.onclick=function(){out.textContent=detailed(el.innerText);out.style.display=out.style.display==='block'?'none':'block';};
      el.appendChild(b); el.appendChild(out);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan);else scan();
  var _scanT=null;function queueScan(){clearTimeout(_scanT);_scanT=setTimeout(scan,700)}
  if(window.MutationObserver&&document.body)new MutationObserver(queueScan).observe(document.body,{childList:true,subtree:true});
  setInterval(function(){if(!document.hidden)scan()},15000);
})();

/* ATHEER TOOLS v1 for Python/SQL labs */
(function(){var h=document.createElement('div');h.innerHTML="<!-- ATHEER TOOLS v1: font + dark + speed -->\n<script>try{var _t=localStorage.getItem('atheer-theme');if(_t==='dark'||(!_t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.setAttribute('data-atheer-theme','dark');}catch(e){}</script>\n<style id=\"atheer-readability\">\nhtml{font-size:18px;-webkit-text-size-adjust:100%}\nbody{font-size:1.05rem;line-height:1.9}\np,li,label,td,th{font-size:1.02rem}\nbutton,.btn,input,select,textarea{font-size:1.02rem}\nbutton,.btn{min-height:48px}\ninput,select,textarea{font-size:17px;min-height:48px}\nsmall,.note{font-size:.95rem}\nimg{max-width:100%}\n.atheer-tools-bar{position:fixed;bottom:calc(12px + env(safe-area-inset-bottom));left:12px;z-index:900;display:flex;gap:8px}\n.atheer-tools-bar button{background:var(--lab-primary);color:#fff;border:2px solid var(--lab-accent);border-radius:999px;padding:10px 16px;font:700 16px system-ui;cursor:pointer;box-shadow:none;min-height:48px}\n.atheer-panel{position:fixed;bottom:calc(76px + env(safe-area-inset-bottom));left:12px;z-index:901;max-height:min(78vh,640px);width:min(94vw,430px);max-height:82vh;overflow:auto;background:#fff;color:var(--lab-primary);border:2px solid var(--lab-accent);border-radius:18px;padding:14px;font:17px/1.8 system-ui;box-shadow:none;display:none}\n.atheer-panel.open{display:block}\n.atheer-panel h3{margin:4px 0 8px;font-size:1.15rem}\n.atheer-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}\n.atheer-tabs button{background:var(--lab-soft);color:var(--lab-primary);border:1.5px solid var(--lab-border);border-radius:999px;padding:8px 12px;font:700 15px system-ui;cursor:pointer;min-height:44px}\n.atheer-tabs button.on{background:var(--lab-primary);color:#fff}\n.atheer-panel input[type=search],.atheer-panel input[type=text]{width:100%;box-sizing:border-box;border:1.5px solid var(--lab-border);border-radius:12px;padding:11px;font:inherit;background:#fff;color:var(--lab-primary)}\n.atheer-item{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;border:1px solid var(--lab-soft);border-radius:12px;padding:10px 12px;margin:8px 0;background:var(--lab-soft)}\n.atheer-item button{background:var(--lab-primary);color:#fff;border:0;border-radius:999px;padding:7px 12px;font:700 14px system-ui;cursor:pointer;min-height:40px;flex:none}\n.atheer-item .star{background:#fff;color:var(--lab-accent);border:1.5px solid var(--lab-accent)}\n.atheer-panel .act{background:var(--lab-primary);color:#fff;border:0;border-radius:999px;padding:10px 16px;margin:6px 2px;font:700 15px system-ui;cursor:pointer;min-height:46px}\n.atheer-panel details{border:1px dashed var(--lab-border);border-radius:12px;padding:9px 12px;margin:8px 0;background:var(--lab-soft)}\n.atheer-panel summary{cursor:pointer;font-weight:700}\n.atheer-check{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--lab-soft);border-radius:12px;padding:10px 12px;margin:8px 0;background:var(--lab-soft)}\n.atheer-check input{width:24px;height:24px;flex:none;margin-top:4px}\n.atheer-resume{position:fixed;bottom:calc(76px + env(safe-area-inset-bottom));right:18px;z-index:900;background:var(--lab-primary);color:#fff;border:2px solid var(--lab-accent);border-radius:999px;padding:11px 16px;font:700 15px system-ui;cursor:pointer;box-shadow:none;display:none;min-height:48px}\n.atheer-flash{outline:4px solid var(--lab-accent)!important;outline-offset:3px;border-radius:12px}\nhtml[data-atheer-theme=dark] body{background:var(--lab-dark)!important;color:var(--lab-soft)!important}\nhtml[data-atheer-theme=dark] .card,html[data-atheer-theme=dark] section,html[data-atheer-theme=dark] article,html[data-atheer-theme=dark] .ex,html[data-atheer-theme=dark] .fr-q,html[data-atheer-theme=dark] .simple-box{background:var(--lab-dark)!important;color:var(--lab-soft)!important;border-color:var(--lab-primary)!important}\nhtml[data-atheer-theme=dark] h1,html[data-atheer-theme=dark] h2,html[data-atheer-theme=dark] h3,html[data-atheer-theme=dark] h4{color:var(--lab-soft)!important}\nhtml[data-atheer-theme=dark] p,html[data-atheer-theme=dark] li,html[data-atheer-theme=dark] label,html[data-atheer-theme=dark] td,html[data-atheer-theme=dark] th,html[data-atheer-theme=dark] .note,html[data-atheer-theme=dark] small{color:var(--lab-soft)!important}\nhtml[data-atheer-theme=dark]:not([data-theme=light]) a{color:#93c5fd!important}\nhtml[data-atheer-theme=dark] input,html[data-atheer-theme=dark] select,html[data-atheer-theme=dark] textarea{background:var(--lab-dark)!important;color:var(--lab-soft)!important;border-color:var(--lab-primary)!important}\nhtml[data-atheer-theme=dark] table{background:var(--lab-dark)!important;color:var(--lab-soft)!important}\nhtml[data-atheer-theme=dark] .atheer-panel{background:var(--lab-dark);color:var(--lab-soft)}\nhtml[data-atheer-theme=dark] .atheer-item,html[data-atheer-theme=dark] .atheer-check{background:var(--lab-dark);border-color:var(--lab-primary)}\nhtml[data-atheer-theme=dark] .atheer-panel details{background:var(--lab-dark);border-color:var(--lab-primary)}\nhtml[data-atheer-theme=dark] .atheer-tabs button{background:var(--lab-dark);color:var(--lab-soft);border-color:var(--lab-primary)}\nhtml[data-atheer-theme=dark] .atheer-tabs button.on{background:var(--lab-accent);color:var(--lab-dark)}\nhtml[data-atheer-theme=dark] footer{color:var(--lab-border)!important}\n@media(max-width:640px){html{font-size:18.5px}.atheer-panel{left:3vw;width:94vw}}\n@media print{.atheer-tools-bar,.atheer-panel,.atheer-resume,#atheer-explain-btn,#atheer-explain-panel{display:none!important}body{background:#fff!important;color:#000!important;font-size:13pt}button{display:none!important}a{color:#000!important;text-decoration:none}}\n</style>\n";[].slice.call(h.children).forEach(function(n){if(n.tagName==='SCRIPT'){try{eval(n.textContent)}catch(e){}}else document.head.appendChild(n)});})();


(function(){
if(window.__atheerTools)return;window.__atheerTools=true;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function read(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function norm(s){return String(s||'').toLowerCase().replace(/[ً-ٰٟ]/g,'').replace(/[إأآا]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}).replace(/\s+/g,' ').trim()}
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
/* ---- saved progress / resume (scroll only, no personal data) ---- */
var PKEY='atheer-resume-v1:'+location.pathname, saveT=null;
function saveProgress(){clearTimeout(saveT);saveT=setTimeout(function(){write(PKEY,{y:Math.round(scrollY),at:Date.now(),title:document.title})},400)}
addEventListener('scroll',saveProgress,{passive:true});
document.addEventListener('visibilitychange',function(){if(document.hidden)write(PKEY,{y:Math.round(scrollY),at:Date.now(),title:document.title})});
/* ---- build UI ---- */
function build(){
 if(!document.body||$('atheerToolsBar'))return;
 var bar=document.createElement('div');bar.className='atheer-tools-bar';bar.id='atheerToolsBar';
 var isMainApp=!!document.getElementById('root');
 bar.innerHTML='<button type="button" id="atheerToolsBtn" aria-label="بحث ومفضلة وأخطائي وخطتي وطباعة">🔍 أدواتي</button>'+(isMainApp?'':'<button type="button" id="atheerThemeBtn" aria-label="الوضع الليلي"></button>');
 var panel=document.createElement('div');panel.className='atheer-panel';panel.id='atheerToolsPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','أدوات المعمل');
 panel.innerHTML='<h3>🧰 أدواتي في المعمل</h3><div class="atheer-tabs" id="atheerTabs">'
  +[['search','🔍 بحث'],['fav','⭐ مفضلة'],['mistakes','📒 أخطائي'],['plan','📅 خطتي اليوم'],['print','🖨️ طباعة']].map(function(t,i){return '<button type="button" data-tab="'+t[0]+'"'+(i?'':' class="on"')+'>'+t[1]+'</button>'}).join('')
  +'</div><div id="atheerTabBody"></div><p style="font-size:.9rem;opacity:.8">تقدمك ومفضلتك وأخطاؤك محفوظة على هذا الجهاز فقط.</p>';
 var resume=document.createElement('button');resume.type='button';resume.className='atheer-resume';resume.id='atheerResume';resume.textContent='↩ أكمل من حيث وقفت';
 document.body.appendChild(bar);document.body.appendChild(panel);document.body.appendChild(resume);
 var saved=read(PKEY,null);
 if(saved&&saved.y>700&&Date.now()-(saved.at||0)<30*864e5&&scrollY<200){resume.style.display='block';resume.onclick=function(){scrollTo({top:saved.y,behavior:'smooth'});resume.style.display='none'};setTimeout(function(){resume.style.display='none'},15000)}
 function themeBtn(){if(!$('atheerThemeBtn'))return;$('atheerThemeBtn').textContent=document.documentElement.getAttribute('data-atheer-theme')==='dark'?'☀️ نهاري':'🌙 ليلي'}
 themeBtn();
 if($('atheerThemeBtn'))$('atheerThemeBtn').onclick=function(){var dark=document.documentElement.getAttribute('data-atheer-theme')==='dark';if(dark){document.documentElement.removeAttribute('data-atheer-theme');try{localStorage.setItem('atheer-theme','light')}catch(e){}}else{document.documentElement.setAttribute('data-atheer-theme','dark');try{localStorage.setItem('atheer-theme','dark')}catch(e){}}themeBtn()};
 var tab='search';
 $('atheerToolsBtn').onclick=function(){panel.classList.toggle('open');if(panel.classList.contains('open')){render();if(getComputedStyle(panel).position==='static')panel.scrollIntoView({block:'nearest'})}};
 $('atheerTabs').addEventListener('click',function(e){var b=e.target.closest('[data-tab]');if(!b)return;tab=b.getAttribute('data-tab');[].forEach.call($('atheerTabs').children,function(x){x.classList.toggle('on',x===b)});render()});
 function go(el){panel.classList.remove('open');if(!el)return;el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('atheer-flash');setTimeout(function(){el.classList.remove('atheer-flash')},2200)}
 function favs(){var f=read('atheer-favorites-v1',[]);return Array.isArray(f)?f:[]}
 function addFav(title,url){var f=favs().filter(function(x){return x.url!==url});f.unshift({title:title.slice(0,120),url:url,at:today()});write('atheer-favorites-v1',f.slice(0,50))}
 function mistakes(){var m=read('atheer-mistakes-v1',[]);return Array.isArray(m)?m:[]}
 function render(){
  var body=$('atheerTabBody');
  if(tab==='search'){
   body.innerHTML='<input type="search" id="atheerSearch" placeholder="ابحث داخل المعمل: درس، مهارة، زر…" aria-label="بحث داخل المعمل"><div id="atheerResults"><p>اكتب كلمة وسأبحث في عناوين وأقسام وأزرار هذا المعمل.</p></div>';
   var inp=$('atheerSearch');inp.focus();
   inp.oninput=function(){
    var q=norm(inp.value),out=$('atheerResults');if(q.length<2){out.innerHTML='<p>اكتب حرفين فأكثر.</p>';return}
    var seen={},hits=[];
    document.querySelectorAll('h1,h2,h3,h4,.card h3,section[id],button,a').forEach(function(el){
     if(el.closest('.atheer-panel,.atheer-tools-bar'))return;
     var t=(el.innerText||el.textContent||'').replace(/\s+/g,' ').trim();if(!t||t.length>160)return;
     var key=norm(t);if(seen[key]||key.indexOf(q)<0)return;seen[key]=1;hits.push({el:el,t:t});
    });
    hits=hits.slice(0,20);
    out.innerHTML=hits.length?hits.map(function(h,i){return '<div class="atheer-item"><span>'+esc(h.t)+'</span><span><button type="button" data-go="'+i+'">اذهب</button> <button type="button" class="star" data-fav="'+i+'" aria-label="أضف للمفضلة">☆</button></span></div>'}).join(''):'<p>لا نتائج مطابقة هنا. جرّب كلمة أقصر.</p>';
    out.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){go(hits[+b.getAttribute('data-go')].el)}});
    out.querySelectorAll('[data-fav]').forEach(function(b){b.onclick=function(){var h=hits[+b.getAttribute('data-fav')];var id=h.el.id||(h.el.closest('[id]')||{}).id;addFav(h.t,location.pathname+(id?'#'+id:''));b.textContent='⭐'}});
   };
  }
  else if(tab==='fav'){
   var f=favs();
   body.innerHTML='<button type="button" class="act" id="atheerFavAdd">⭐ أضف هذا المكان للمفضلة</button>'
    +(f.length?f.map(function(x,i){return '<div class="atheer-item"><span>⭐ '+esc(x.title)+'</span><span><button type="button" data-open="'+i+'">افتح</button> <button type="button" data-del="'+i+'" aria-label="حذف">🗑</button></span></div>'}).join(''):'<p>لا مفضلة بعد. أضف درسًا أو قسمًا ترجع له كثيرًا.</p>');
   $('atheerFavAdd').onclick=function(){addFav(document.title,location.pathname+location.hash);render()};
   body.querySelectorAll('[data-open]').forEach(function(b){b.onclick=function(){location.href=f[+b.getAttribute('data-open')].url}});
   body.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){var g=favs();g.splice(+b.getAttribute('data-del'),1);write('atheer-favorites-v1',g);render()}});
  }
  else if(tab==='mistakes'){
   var m=mistakes().slice(0,20);
   body.innerHTML=(m.length?'<p>آخر '+m.length+' خطأ محفوظ على هذا الجهاز — راجعها بهدوء:</p>'+m.map(function(x){return '<details><summary>'+esc(String(x.q||'سؤال').slice(0,110))+(x.skill?' ('+esc(x.skill)+')':'')+'</summary><p>اختيارك: '+esc(x.chosen||'—')+'<br>الصحيحة: <b>'+esc(x.correct||'—')+'</b>'+(x.explain?'<br>الشرح: '+esc(x.explain):'')+'</p></details>'}).join('')
     +'<button type="button" class="act" id="atheerMistPrint">🖨️ اطبع أخطائي</button><button type="button" class="act" id="atheerMistClear">🗑 امسح أخطائي</button>'
    :'<p>لا أخطاء محفوظة بعد على هذا الجهاز. ابدأ التدريب، وستظهر أخطاؤك هنا لمراجعتها.</p>');
   var mp=$('atheerMistPrint');if(mp)mp.onclick=function(){printSummary('mistakes')};
   var mc=$('atheerMistClear');if(mc)mc.onclick=function(){if(confirm('مسح كل الأخطاء المحفوظة على هذا الجهاز؟')){write('atheer-mistakes-v1',[]);render()}};
  }
  else if(tab==='plan'){
   var m2=mistakes(),freq={};m2.forEach(function(x){if(x.skill)freq[x.skill]=(freq[x.skill]||0)+1});
   var weak=Object.keys(freq).sort(function(a,b){return freq[b]-freq[a]})[0];
   var key='atheer-daily-check:'+today(),done=read(key,{});
   var isSql=((document.currentScript&&document.currentScript.getAttribute('data-lab'))||document.documentElement.getAttribute('data-lab-id')||'').toLowerCase()==='sql';var tasks=isSql?['شغّل استعلام SELECT واحدًا وراجع نتيجته','جرّب WHERE مع ORDER BY على جدول تدريب','راجع آخر خطأ SQL وافهم سببه','اكتب استعلام JOIN أو GROUP BY واحدًا','صدّر نتيجة أو احفظ استعلامك المفضل']:['شغّل مثال Python واحدًا وغيّر قيمة فيه','جرّب دالة أو حلقة قصيرة بنفسك','راجع آخر خطأ وافهم سببه من الشرح','حلّل بيانات صغيرة بـpandas أو ارسم بـmatplotlib','احفظ مشروعك أو صدّر نتيجتك'];
   body.innerHTML='<p><b>خطة اليوم '+today()+'</b> — علّم على ما أنجزته، ويُحفظ تلقائيًا:</p>'
    +tasks.map(function(t,i){return '<label class="atheer-check"><input type="checkbox" data-task="'+i+'"'+(done[i]?' checked':'')+'><span>'+esc(t)+'</span></label>'}).join('')
    +'<div>'+(document.getElementById('dailyPlan')||document.getElementById('startDailyPlan')?'<button type="button" class="act" id="atheerGoPlan">📅 افتح خطة المعمل</button>':'')
    +(document.getElementById('atheerFriends')?'<button type="button" class="act" id="atheerGoFriends">👥 تحدي الأصدقاء</button>':'')
    +(document.getElementById('sugCertDownload')||document.getElementById('atheerSuggest')?'<button type="button" class="act" id="atheerGoCert">🏆 شهادة مستواي</button>':'')+'</div>';
   body.querySelectorAll('[data-task]').forEach(function(c){c.onchange=function(){var d=read(key,{});d[c.getAttribute('data-task')]=c.checked;write(key,d)}});
   var gp=$('atheerGoPlan');if(gp)gp.onclick=function(){go(document.getElementById('dailyPlan')||document.getElementById('startDailyPlan'))};
   var gf=$('atheerGoFriends');if(gf)gf.onclick=function(){go(document.getElementById('atheerFriends'))};
   var gc=$('atheerGoCert');if(gc)gc.onclick=function(){go(document.getElementById('atheerSuggest'))};
  }
  else if(tab==='print'){
   body.innerHTML='<p>اطبع الصفحة الحالية نظيفة، أو ملخصك (مفضلة + أخطاء + خطة اليوم):</p>'
    +'<button type="button" class="act" id="atheerPrintPage">🖨️ طباعة الصفحة</button>'
    +'<button type="button" class="act" id="atheerPrintSummary">🖨️ طباعة ملخصي</button>'
    +'<p>لطباعة واجب/اختبار بمفتاح إجابة، استخدم قسم الطباعة داخل المعمل إن وجد.</p>';
   $('atheerPrintPage').onclick=function(){panel.classList.remove('open');setTimeout(function(){print()},150)};
   $('atheerPrintSummary').onclick=function(){printSummary('all')};
  }
 }
 function printSummary(kind){
  var m=mistakes().slice(0,30),f=favs();
  var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ملخصي — ATHEER LABS</title><style>body{font-family:system-ui;line-height:1.9;font-size:15pt;color:#111}h1{color:var(--lab-primary)}.box{border:1px solid #999;border-radius:12px;padding:12px;margin:10px 0}</style></head><body>'
   +'<h1>📒 ملخصي — ATHEER LABS</h1><p>'+esc(document.title)+' • '+today()+'</p>';
  if(kind!=='mistakes'&&f.length)html+='<h2>⭐ مفضلتي</h2>'+f.map(function(x){return '<div class="box">'+esc(x.title)+'</div>'}).join('');
  html+='<h2>📒 أخطائي للمراجعة</h2>'+(m.length?m.map(function(x){return '<div class="box"><b>'+esc(x.q||'')+'</b>'+(x.skill?' ('+esc(x.skill)+')':'')+'<br>اختياري: '+esc(x.chosen||'—')+'<br>الصحيحة: <b>'+esc(x.correct||'—')+'</b>'+(x.explain?'<br>الشرح: '+esc(x.explain):'')+'</div>'}).join(''):'<p>لا أخطاء محفوظة.</p>');
  html+='<footer>© 2026 أثير محمد عبدالله قاسم — ATHEER LABS</footer>onload=function(){print()}<\/script></body></html>';
  var w=open('','_blank');if(w){w.document.write(html);w.document.close()}else alert('اسمح بالنوافذ المنبثقة للطباعة، أو استخدم طباعة الصفحة.');
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();



/* ATHEER BUTTON HINTS v1 */
(function(){var st=document.createElement('style');st.textContent=".atheer-btn-hint{display:block;font-size:.86rem;font-weight:400;opacity:.82;line-height:1.6;margin:3px 2px 8px;text-align:right}html[data-atheer-theme=dark] .atheer-btn-hint{color:var(--lab-border)}@media print{.atheer-btn-hint{display:none!important}}";document.head.appendChild(st)})();

(function(){
if(window.__atheerHints)return;window.__atheerHints=true;
var MAP=[
 [/تحديد المستوى|اختبار مستوى|مستواي/, 'يعرف مستواك الحالي ويقترح من أين تبدأ'],
 [/محاكاة/, 'اختبار تجريبي بمؤقت يشبه الاختبار الحقيقي، ونتيجته تقديرية'],
 [/خطة اليوم|خطة مذاكرة|ابدأ خطة/, 'أسئلة اليوم مركزة على أضعف مهاراتك'],
 [/سؤال اليوم/, 'سؤال واحد سريع يحافظ على استمرارك اليومي'],
 [/تحدي اليوم|تدريب سريع/, '10 أسئلة بمؤقت لقياس سرعتك ودقتك'],
 [/تحدي الأصدقاء|رمز تحدي|ابدأ التحدي/, 'نفس الأسئلة لصديقك بالرمز نفسه لمقارنة النقاط'],
 [/شهادة/, 'صورة شهادة تحفيزية بنتيجتك المحلية للمشاركة'],
 [/صوّر|تصوير|رفع صورة|اقرأ الصورة/, 'يقرأ نص السؤال من صورتك على جهازك ثم يشرحه'],
 [/اسأل واشرح|اشرح لي مكتوبًا|🧩 اشرح لي/, 'شرح مكتوب مبسط خطوة بخطوة'],
 [/الانضمام للفصل|دخول فصلي|فصلي/, 'لطلاب الفصل برمز من المعلمة فقط'],
 [/تدرّب|تدريب حسب|ابدأ التدريب|تدريب مفتوح/, 'أسئلة بتصحيح فوري وشرح لكل إجابة'],
 [/دروس|درس تأسيس|تأسيس/, 'شرح الفكرة قبل التدريب عليها'],
 [/مراجعة أخطائي|مساعد أخطائي|حدّث مراجعة/, 'يراجع أخطاءك المحفوظة ويقترح أضعف مهارة'],
 [/طباعة|اطبع/, 'نسخة نظيفة للطباعة أو الحفظ PDF'],
 [/تذكير|إشعارات|تقويم/, 'ينبهك كل يوم لوقت المذاكرة'],
 [/خريطة تقدم|حدّث الخريطة/, 'دقتك في كل مهارة من تدريبك على هذا الجهاز'],
 [/تشغيل|Run/, 'ينفّذ الكود ويعرض النتيجة فورًا'],
 [/تحقق|فحص|Check|Submit|إرسال الإجابة/, 'يصحّح إجابتك ويوضح الخطأ'],
 [/تلميح/, 'مساعدة صغيرة دون كشف الإجابة'],
 [/أدواتي/, 'بحث ومفضلة وأخطاء وخطة يوم وطباعة'],
 [/ليلي|نهاري/, 'يبدّل ألوان الصفحة ويريح العين']
];
function add(){
 var n=0;
 document.querySelectorAll('button').forEach(function(b){
  if(n>=45||b.dataset.atheerHint)return;
  if(b.closest('.atheer-panel,.atheer-tools-bar,.fr-opts')||b.classList.contains('fr-opt')||b.hasAttribute('data-i'))return;
  var t=(b.innerText||b.textContent||'').replace(/\s+/g,' ').trim();
  if(!t||t.length>60||/إغلاق|رجوع|التالي|السابق|إنهاء|حذف|مسح|نسخ/.test(t))return;
  for(var i=0;i<MAP.length;i++){
   if(MAP[i][0].test(t)){
    b.dataset.atheerHint='1';
    if(b.nextElementSibling&&b.nextElementSibling.classList.contains('atheer-btn-hint'))return;
    var s=document.createElement('span');s.className='atheer-btn-hint';s.textContent='💡 '+MAP[i][1];
    b.insertAdjacentElement('afterend',s);
    b.setAttribute('aria-label',t+' — '+MAP[i][1]);
    n++;return;
   }
  }
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
setTimeout(add,1200);setTimeout(add,3500);
})();



/* ATHEER FEEDBACK BUTTONS v1 */
(function(){var tries=0;function build(){if(!document.body||document.getElementById('atheerFeedbackBtns'))return;
if(/classroom|certificate/.test(location.pathname))return;
/* Main lab renders قيّم/إبلاغ inside its footer (.brand-footer-links);
   never inject a second floating copy over the copyright/editor. If the
   React app (#root) has not rendered its footer yet, wait briefly. */
if(document.querySelector('.brand-footer-links'))return;
if(document.getElementById('root')&&!document.querySelector('.brand-footer')){if(++tries<20)setTimeout(build,500);return;}
if(document.querySelector('.brand-footer'))return;
var d=document.createElement('div');d.id='atheerFeedbackBtns';d.dir='rtl';
d.style.cssText='position:static;clear:both;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px auto calc(104px + env(safe-area-inset-bottom));padding:8px 12px;max-width:720px';
d.innerHTML='<a href="https://docs.google.com/forms/d/e/1FAIpQLSfmLWEpFYng74PyprCIosic6tGOwONxQQQKO4GBvPZ3vxKb-g/viewform" target="_blank" rel="noopener" style="background:#D9B45B;color:#102A43;border:2px solid #102A43;border-radius:999px;padding:7px 14px;font:700 15px system-ui;text-decoration:none;min-height:44px;display:inline-flex;align-items:center">⭐ قيّم تجربتك</a>'
+'<a href="https://docs.google.com/forms/d/e/1FAIpQLSfWdUsWNTLD7cZsQrUNhcI9ItoeFKHpCIb0ivrY433_2s7qdA/viewform" target="_blank" rel="noopener" style="background:var(--lab-primary);color:#fff;border:2px solid var(--lab-accent);border-radius:999px;padding:7px 14px;font:700 15px system-ui;text-decoration:none;min-height:44px;display:inline-flex;align-items:center">🛠️ الإبلاغ عن مشكلة أو تقديم اقتراح</a>';
document.body.appendChild(d);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();setTimeout(build,1200);})();
/* ATHEER LABS details v1: home, how-to, font size, device progress */
(function(){if(document.getElementById('atheer-details-bar'))return;function ready(f){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',f):f()}
ready(function(){var bar=document.createElement('div');bar.id='atheer-details-bar';bar.dir='rtl';
bar.style.cssText='position:fixed;top:8px;inset-inline-start:8px;z-index:9998;display:flex;gap:6px;flex-wrap:wrap;font-family:inherit';
var fs=parseFloat(localStorage.getItem('atheer-font-scale')||'1');document.documentElement.style.fontSize=(16*fs)+'px';
var btnParent=bar;function btn(t,fn){var b=document.createElement('button');b.textContent=t;b.style.cssText='background:var(--lab-primary);color:#fff;border:2px solid var(--lab-accent);border-radius:999px;padding:8px 12px;cursor:pointer;font-size:14px';b.onclick=fn;btnParent.appendChild(b);return b}
btn('🏠 الرئيسية',function(){location.href='https://atheer-labs.com/'});
if(!document.getElementById('root'))btn('❓ كيف أستخدم المعمل؟',function(){alert('اختر درسًا أو تمرينًا، اكتب الحل أو الكود، اضغط تشغيل/تحقق، اقرأ الشرح المكتوب، ثم راجع أخطاءك وكرر التدريب. تقدمك محفوظ على هذا الجهاز.')});
var fsWrap=document.createElement('span');fsWrap.dir='ltr';fsWrap.style.cssText='display:inline-flex;gap:6px';bar.appendChild(fsWrap);btnParent=fsWrap;
btn('A-',function(){fs=Math.max(0.85,fs-0.1);localStorage.setItem('atheer-font-scale',fs);document.documentElement.style.fontSize=(16*fs)+'px'});
btn('A+',function(){fs=Math.min(1.4,fs+0.1);localStorage.setItem('atheer-font-scale',fs);document.documentElement.style.fontSize=(16*fs)+'px'});
btnParent=bar;
var p=document.createElement('span');p.style.cssText='background:var(--lab-soft);color:var(--lab-primary);border:2px solid var(--lab-accent);border-radius:999px;padding:8px 12px;font-size:14px';
var done=0;try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/progress|attempt|score|completed|done/i.test(k))done++}}catch(e){}
p.textContent='📈 تقدمي على هذا الجهاز: '+(done?done+' سجل تقدم':'ابدأ أول تمرين');if(!document.getElementById('root'))bar.appendChild(p);
document.body.appendChild(bar)})})();


/* atheer-sql-run-fix: removed the injected 3D lab icon that duplicated the approved ATHEER LABS logo above the header. */

/* ATHEER acceptance guard: errors, accessibility, editor autosave */
(function(){if(window.__atheerAcceptance)return;window.__atheerAcceptance=1;
var st=document.createElement('style');st.textContent=':focus-visible{outline:3px solid var(--lab-accent)!important;outline-offset:2px}html{scroll-padding-bottom:45vh}textarea,input,select{font-size:max(16px,1em)}@media(max-width:640px){textarea:focus,input:focus{scroll-margin-bottom:45vh}}';document.head.appendChild(st);
var live=document.createElement('div');live.setAttribute('aria-live','polite');live.setAttribute('role','status');live.style.cssText='position:fixed;inset-inline:12px;bottom:12px;z-index:100000;display:none;background:var(--lab-primary);color:#fff;border:2px solid var(--lab-accent);border-radius:14px;padding:12px 14px;font:700 16px system-ui;line-height:1.7;text-align:center;box-shadow:none';
function show(msg,retry){live.innerHTML='';var s=document.createElement('span');s.textContent=msg;live.appendChild(s);
 if(retry){var b=document.createElement('button');b.type='button';b.textContent='🔄 إعادة المحاولة';b.style.cssText='margin-inline-start:10px;min-height:44px;border:0;border-radius:999px;padding:8px 16px;font:800 15px system-ui;cursor:pointer';b.onclick=function(){location.reload()};live.appendChild(b)}
 var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','إغلاق التنبيه');x.textContent='✕';x.style.cssText='margin-inline-start:8px;min-height:44px;min-width:44px;border:2px solid #fff;background:transparent;color:#fff;border-radius:999px;cursor:pointer';x.onclick=function(){live.style.display='none'};live.appendChild(x);live.style.display='block'}
function ready(){document.body.appendChild(live);
 window.addEventListener('error',function(e){if(e&&e.message&&/ResizeObserver loop/.test(e.message))return;show('حدث خطأ غير متوقع. عملك المحفوظ على هذا الجهاز لم يُحذف؛ جرّب إعادة المحاولة، وإن تكرر أبلغنا من زر الإبلاغ.',true)});
 window.addEventListener('unhandledrejection',function(){show('تعذّر إكمال عملية. تحقق من الاتصال ثم أعد المحاولة؛ عملك المحفوظ على هذا الجهاز لم يُحذف.',true)});
 window.addEventListener('offline',function(){show('انقطع الاتصال. التدريب المحمّل يعمل دون إنترنت، وسيُستأنف الاتصال تلقائيًا عند عودته.',false)});
 window.addEventListener('online',function(){show('عاد الاتصال بالإنترنت ✅',false);setTimeout(function(){live.style.display='none'},4000)});
 /* Autosave code/text editors only; never passwords, names, class codes or file inputs. */
 var page=location.pathname.replace(/[^a-z0-9]+/gi,'-');
 function eligible(el){var id=(el.id+' '+el.name+' '+el.className).toLowerCase();return el.tagName==='TEXTAREA'&&!/pass|name|class|code-|student|teacher|email|phone/.test(id)}
 function bind(){document.querySelectorAll('textarea').forEach(function(el,i){if(!eligible(el)||el.dataset.atheerSave)return;el.dataset.atheerSave=1;var k='atheer-editor-v1:'+page+':'+(el.id||i);
   try{var v=localStorage.getItem(k);if(v&&v.indexOf('atheer_audit_test.csv')<0&&v!==el.value){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}}catch(e){}
   el.addEventListener('input',function(){try{localStorage.setItem(k,el.value.slice(0,200000))}catch(e){show('تعذّر الحفظ التلقائي على هذا الجهاز. انسخ عملك أو صدّره حتى لا يضيع.',false)}})})}
 bind();new MutationObserver(function(){bind()}).observe(document.body,{childList:true,subtree:true});
 setTimeout(function(){var t=(document.body&&document.body.innerText)||'';if(/جارٍ التحميل|جاري التحميل|Loading\.\.\./i.test(t))show('طال التحميل أكثر من المعتاد. تحقق من الاتصال ثم أعد المحاولة؛ لن تُحذف بياناتك المحفوظة.',true)},25000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();})();
/* /ATHEER acceptance guard */

/* ATHEER visual system */
(function(){var sql=((document.currentScript&&document.currentScript.getAttribute('data-lab'))||document.documentElement.getAttribute('data-lab-id')||'').toLowerCase()==='sql';var p=sql?{a:'#102A43',b:'#16324F',c:'#16324F',s:'#F8F5EC',bg:'#F2F5F7',t:'#142433',bd:'#B9CBD8',d:'#0A1A2A',d2:'#12283D'}:{a:'#1D4ED8',b:'#1D4ED8',c:'#60A5FA',s:'#EFF6FF',bg:'#F8FBFF',t:'#172554',bd:'#BFDBFE',d:'#0B1B3A',d2:'#12275C'};
var st=document.createElement('style');st.id='atheer-visual-system';
st.textContent=':root{--lab-primary:'+p.a+';--lab-btn:'+p.b+';--lab-accent:'+p.c+';--lab-soft:'+p.s+';--lab-bg:'+p.bg+';--lab-text:'+p.t+';--lab-border:'+p.bd+';--lab-dark:'+p.d+';--lab-dark2:'+p.d2+';--lab-success:#14532D;--lab-error:#B3261E;--lab-warning:#92400E;--lab-gold:#B9975B;--lab-gold-soft:#F3E5C3;--lab-navy:#102A43;--lab-turquoise:#16324F}'
+'body{background:var(--lab-bg)!important;color:var(--lab-text)}h1,h2,h3,h4{color:var(--lab-primary)!important}a{color:var(--lab-primary)}'
+'button:not(.opt):not(.choice),.btn{background:var(--lab-btn)!important;color:#fff!important;border-color:var(--lab-accent)!important;border-radius:12px}'
+'button:hover{filter:none}button:active{filter:none}button:disabled{opacity:.55;cursor:not-allowed}'
+'input,select,textarea{border:1.5px solid var(--lab-border)!important;border-radius:10px}input:focus,select:focus,textarea:focus{outline:3px solid var(--lab-accent)}'
+'table{border-color:var(--lab-border)}th{background:var(--lab-primary)!important;color:#fff!important}td{border-color:var(--lab-border)!important}'
+'.card,.panel,.box{background:#fff;border-color:var(--lab-border)!important}progress{accent-color:var(--lab-btn)}'
+'[class*=timer]{background:var(--lab-soft)!important;color:var(--lab-primary)!important;border:2px solid var(--lab-accent)!important}'
+'dialog,[class*=modal],[class*=popup]{background:var(--lab-bg)!important;color:var(--lab-text)!important;border:2px solid var(--lab-accent)!important}'
+':focus-visible{outline:3px solid var(--lab-accent);outline-offset:2px}'
+'@media(prefers-color-scheme:dark){html:not([data-theme=light]) body{background:var(--lab-dark)!important;color:var(--lab-soft)}html:not([data-theme=light]) h1,html:not([data-theme=light]) h2,html:not([data-theme=light]) h3,html:not([data-theme=light]) h4{color:var(--lab-soft)!important}html:not([data-theme=light]) .card,html:not([data-theme=light]) .panel,html:not([data-theme=light]) .box{background:var(--lab-dark2)!important;color:var(--lab-soft)!important}html:not([data-theme=light]) input,html:not([data-theme=light]) select,html:not([data-theme=light]) textarea{background:var(--lab-dark)!important;color:var(--lab-soft)!important}}'
+'html[data-atheer-theme=dark]:not([data-theme=light]) body{background:var(--lab-dark)!important;color:var(--lab-soft)!important}';
document.head.appendChild(st);})();
/* /ATHEER visual system */


/* atheer-inside-labs-v1 */(function(){var s=document.createElement('style');s.id='atheer-inside-labs-v1';s.textContent="\n/* ATHEER inside labs: clarity + bigger + unified per-lab identity */\nhtml{font-size:19px;-webkit-text-size-adjust:100%}\nbody{font-size:1.12rem;line-height:1.95}\np,li,label,td,th{font-size:1.08rem;line-height:1.95}\nsmall,.note{font-size:.98rem;line-height:1.8}\nh1{font-size:clamp(2rem,6vw,2.7rem)!important;line-height:1.35}\nh2{font-size:clamp(1.55rem,4.5vw,2rem)!important;line-height:1.45}\nh3{font-size:clamp(1.3rem,3.5vw,1.55rem)!important;line-height:1.5}\nh4{font-size:1.18rem!important}\nbutton,.btn,input,select,textarea{font-size:1.1rem!important}\nbutton,.btn{min-height:54px!important;padding:14px 24px!important;font-weight:800!important;border-radius:15px!important;line-height:1.5}\ninput,select{min-height:54px!important;padding:12px 16px!important;border-radius:13px!important}\ntextarea{padding:16px!important;border-radius:15px!important;line-height:1.85}\ncode,pre,kbd{font-size:1.05rem!important;line-height:1.85}\n.card,section.card,.panel,.box,.ex,.simple-box,article{padding:24px!important;border-radius:20px!important;border:2px solid var(--lab-border)!important;box-shadow:none}\n.opt,.choice,.fr-opt{font-size:1.18rem!important;line-height:1.9!important;min-height:62px!important;padding:18px 20px!important;border-radius:16px!important;border:2px solid var(--lab-border)!important}\ntable{font-size:1.05rem}th,td{padding:13px 15px!important}\nnav a,[class*=tab] button,[class*=menu] a,[class*=menu] button{min-height:52px;font-size:1.08rem;font-weight:800}\n.atheer-tools-bar{bottom:calc(14px + env(safe-area-inset-bottom))!important;left:14px!important;z-index:900!important}\n.atheer-tools-bar button{min-height:54px!important;padding:13px 20px!important;font-size:1.05rem!important;background:var(--lab-primary)!important;color:#fff!important;border:2px solid var(--lab-accent)!important}\n.atheer-panel{bottom:calc(84px + env(safe-area-inset-bottom))!important;font-size:1.08rem!important;line-height:1.9!important;border-radius:20px!important}\n#atheer-details-bar{position:static!important}\n#atheer-explain-btn{bottom:calc(84px + env(safe-area-inset-bottom))!important;min-height:54px!important;font-size:1.08rem!important;background:var(--lab-primary)!important;color:#fff!important;border:2px solid var(--lab-accent)!important}\nbody{padding-bottom:96px}\n@media(max-width:640px){html{font-size:19px}body{font-size:1.08rem}p,li,label,td,th{font-size:1.05rem}button,.btn{min-height:52px!important;padding:13px 18px!important}.card,section.card,.panel,.box,.ex,.simple-box,article{padding:18px!important;border-radius:18px!important}.opt,.choice,.fr-opt{font-size:1.14rem!important;padding:16px!important}th,td{padding:11px!important}}\n@media print{body{padding-bottom:0}}\n";document.head.appendChild(s);})();

/* atheer-inside-v2 */(function(){var s=document.createElement('style');s.id='atheer-inside-v2';s.textContent="\n/* ATHEER inside v2: renewed clear unified per-lab interior */\nhtml{scroll-padding-top:96px}\n::selection{background:var(--lab-accent);color:#fff}\n:focus-visible{outline:3px solid var(--lab-accent)!important;outline-offset:3px}\nh1,h2,h3{color:var(--lab-primary)}\nh2{border-inline-start:7px solid var(--lab-accent);padding-inline-start:14px}\na{color:var(--lab-primary);text-underline-offset:4px}\nnav a,nav button,[class*=tab] button,[class*=menu] a,[class*=menu] button,summary{\n background:var(--lab-soft)!important;color:var(--lab-primary)!important;\n border:2px solid var(--lab-border)!important;border-radius:16px!important;\n min-height:56px;padding:14px 18px!important;font-size:1.12rem!important;font-weight:800!important;line-height:1.6}\nsummary{cursor:pointer;display:flex;align-items:center}\ndetails{border:2px solid var(--lab-border);border-radius:18px;padding:14px;margin:14px 0;background:var(--lab-bg)}\nbutton,.btn,[role=button]{background:var(--lab-btn);color:#fff;border:2px solid var(--lab-btn)}\nbutton:hover,.btn:hover{filter:none}\nbutton:disabled,.btn:disabled{opacity:.55;filter:grayscale(.25)}\n[aria-pressed=true],.opt.selected,.choice.selected,.opt.active,.choice.active{\n background:var(--lab-primary)!important;color:#fff!important;border-color:var(--lab-accent)!important}\ninput,select,textarea{border:2px solid var(--lab-border)!important;background:#fff;color:var(--lab-text)}\ntextarea,.CodeMirror,[contenteditable=true]{font-size:1.08rem!important;line-height:1.9!important}\n.CodeMirror{border:2px solid var(--lab-border)!important;border-radius:16px!important;min-height:220px}\npre,.output,#output,.result,#result,.console{border:2px solid var(--lab-border)!important;border-radius:16px!important;padding:18px!important;overflow:auto}\nth{background:var(--lab-primary)!important;color:#fff!important}\ntd{border-color:var(--lab-border)!important}\nimg,video,iframe{max-width:100%;height:auto}\n.card,section.card,.panel,.box,article{overflow-wrap:anywhere}\n.atheer-tools-bar{z-index:900!important;max-width:calc(100vw - 28px)}\n#atheer-explain-btn{z-index:901!important;max-width:calc(100vw - 28px)}\n.atheer-panel{z-index:902!important;max-height:calc(100dvh - 130px);overflow:auto}\n@media(max-width:640px){\n h2{border-inline-start-width:5px;padding-inline-start:10px}\n nav a,nav button,summary{min-height:54px;padding:12px 14px!important;font-size:1.06rem!important}\n .CodeMirror{min-height:190px}\n pre,.output,#output,.result,#result{padding:14px!important}\n}\n@media(prefers-color-scheme:dark){\n details{background:var(--lab-dark2)}\n input,select,textarea{background:var(--lab-dark2);color:#fff}\n}\n@media print{.atheer-tools-bar,#atheer-explain-btn,.atheer-panel{display:none!important}}\n";document.head.appendChild(s);})();

/* atheer-touch-v1 */(function(){var s=document.createElement('style');s.id='atheer-touch-v1';s.textContent="\n/* ATHEER touch buttons: iPhone/mobile/iPad widths, first tap, no overlap */\nhtml{scroll-padding-top:92px;-webkit-text-size-adjust:100%}\nbody{overflow-x:hidden}\nbutton,.btn,[role=button],summary,input,select,textarea,label,\nnav a,footer a,.links a,.chips button,.chips a,[class*=tab] button{\n touch-action:manipulation;-webkit-tap-highlight-color:transparent}\nbutton,.btn,[role=button]{min-height:52px!important;min-width:48px;max-width:100%;\n white-space:normal;overflow-wrap:anywhere;line-height:1.55}\nsummary{min-height:52px!important;display:flex;align-items:center;gap:8px;cursor:pointer}\nnav a,footer a,.links a{display:inline-flex!important;align-items:center;justify-content:center;\n min-height:48px!important;padding:10px 16px!important;line-height:1.5}\ninput,select{min-height:52px!important;font-size:max(16px,1rem)!important}\ntextarea{font-size:max(16px,1rem)!important}\ninput[type=checkbox],input[type=radio]{width:26px!important;height:26px!important;min-height:26px!important;flex:none}\nlabel{min-height:44px}\n.atheer-item button,.atheer-tabs button,.atheer-panel .act,\n#atheer-explain-panel button,.grid.atheer-branch>.card .links a,\n.grid.atheer-branch>.card .links a:not(:first-child){\n min-height:48px!important;padding:10px 16px!important}\n.focus-close,[class*=close],[aria-label*=\"\u0625\u063a\u0644\u0627\u0642\"],[aria-label*=\"\u0627\u063a\u0644\u0627\u0642\"]{\n min-width:48px!important;min-height:48px!important}\n/* floating stack: tools bottom, explain above it, panels above both */\n.atheer-tools-bar{position:fixed!important;top:auto!important;\n bottom:calc(12px + env(safe-area-inset-bottom))!important;left:12px!important;\n z-index:900!important;display:flex;flex-wrap:wrap;gap:8px;\n max-width:calc(100vw - 24px)!important}\n.atheer-tools-bar button{min-height:52px!important}\n#atheer-explain-btn{bottom:calc(76px + env(safe-area-inset-bottom))!important;\n left:12px!important;z-index:901!important;min-height:52px!important;\n max-width:calc(100vw - 24px)!important}\n.atheer-panel{top:auto!important;\n bottom:calc(140px + env(safe-area-inset-bottom))!important;left:12px!important;\n z-index:902!important;width:min(94vw,430px)!important;\n max-height:calc(100dvh - 164px)!important;overflow:auto!important;\n overscroll-behavior:contain}\n#atheer-explain-panel{bottom:calc(140px + env(safe-area-inset-bottom))!important;\n left:12px!important;z-index:903!important;width:min(94vw,430px)!important;\n max-height:calc(100dvh - 164px)!important;overflow:auto!important;\n overscroll-behavior:contain}\n.atheer-resume{bottom:calc(140px + env(safe-area-inset-bottom))!important;\n right:12px!important;z-index:900!important;min-height:52px!important;\n max-width:calc(100vw - 24px)!important}\n.atheer-toast{bottom:calc(140px + env(safe-area-inset-bottom))!important;\n max-width:calc(100vw - 24px)!important;text-align:center}\nbody{padding-bottom:calc(140px + env(safe-area-inset-bottom))!important}\n/* windows / overlays fit small screens, close stays reachable */\n.classroom-overlay,.live-overlay,.focus-mode{max-width:100vw;overflow:auto;\n overscroll-behavior:contain;padding-bottom:calc(24px + env(safe-area-inset-bottom))}\n#confirmBox{padding:12px!important}\n#confirmBox>*{max-width:calc(100vw - 24px)!important;max-height:calc(100dvh - 24px)!important;overflow:auto}\ndialog{max-width:calc(100vw - 24px)!important;max-height:calc(100dvh - 24px)!important}\n/* sticky bars do not cover anchors; nav scrolls instead of wrapping tall */\n.secnav{scroll-padding-inline:12px;-webkit-overflow-scrolling:touch}\n.secnav a,.secnav button{flex:none}\ntable{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}\nimg,video,iframe{max-width:100%}\n@media(hover:none){\n button:hover,.btn:hover,a:hover{transform:none!important}\n button:active,.btn:active{filter:none}\n}\n@media(max-width:1024px){\n /* iPad + mobile */\n button,.btn,[role=button]{min-height:52px!important}\n nav a,footer a,.links a{min-height:48px!important}\n .bar,.filebar,.project-tools,.focus-bar{flex-wrap:wrap!important;gap:8px!important}\n}\n@media(max-width:640px){\n html{scroll-padding-top:120px}\n button,.btn,[role=button]{padding-inline:16px!important}\n .atheer-tools-bar button{padding:12px 16px!important}\n #atheer-explain-btn{padding:12px 16px!important}\n .atheer-panel,#atheer-explain-panel{left:3vw!important;width:94vw!important}\n}\n@media print{\n body{padding-bottom:0!important}\n .atheer-tools-bar,#atheer-explain-btn,.atheer-panel,#atheer-explain-panel,\n .atheer-resume,.atheer-toast{display:none!important}\n}\n";document.head.appendChild(s);})();

/* atheer-darkfix-v1 */(function(){try{var sc=document.currentScript;var lab=(sc&&sc.getAttribute('data-lab'))||({python:'Python',sql:'SQL',qudrat:'qudrat',tachseeli:'tachseeli'}[(document.documentElement.getAttribute('data-lab-id')||'').toLowerCase()])||'Python';var s=document.createElement('style');s.id='atheer-darkfix-v1';s.textContent="\n/* ATHEER darkfix v1 (sync) */\nhtml[data-atheer-theme=dark] table td,html[data-atheer-theme=dark] table th,\nhtml[data-atheer-theme=dark] pre,html[data-atheer-theme=dark] .output,\nhtml[data-atheer-theme=dark] #output{color:#FFFFFF!important}\nhtml[data-atheer-theme=dark] table th{background:var(--lab-primary)!important;color:#FFFFFF!important}\nbody.theme-dark #output,body.theme-dark #code,body.theme-dark #stdin,\nbody.theme-dark pre,body.theme-dark #dataPreview,body.theme-dark .files,\nbody.theme-dark td,body.theme-dark th,body.theme-dark .output-state{color:#FFFFFF!important}\nbody.theme-dark #output,body.theme-dark pre,body.theme-dark #dataPreview{background:#0B2440!important}\nbody.theme-dark{--syn-comment:#A9C6DE!important}\nbody.theme-dark table th{background:#16324F!important;color:#FFFFFF!important}\nbody.theme-dark table td{background:#0B2440!important}\n"+(lab==='SQL'?"\n/* ATHEER SQL darkfix: navy/gold/muted turquoise; results text pure white in dark mode */\nhtml[data-theme=dark]{--accent:#6FBFB8!important;--accent-text:#062A2A!important}\nhtml[data-theme=dark] table th{background:#102A43!important;color:#FFFFFF!important}\nhtml[data-theme=dark] table td{color:#FFF7F8!important}\nhtml[data-theme=dark] table td *,html[data-theme=dark] table th *{color:inherit}\nhtml[data-theme=dark] pre,html[data-theme=dark] code,html[data-theme=dark] .output,\nhtml[data-theme=dark] #output,html[data-theme=dark] [class*=result],html[data-theme=dark] [class*=output]{color:#FFF7F8}\nhtml[data-theme=dark] button{background-color:#1F6F6F;color:#FFFFFF;border-color:#B9975B}\nhtml[data-theme=dark] [class*=tab] button,html[data-theme=dark] [class*=chip]{background:#1F6F6F!important;color:#FFFFFF!important}\n":'');document.head.appendChild(s);}catch(e){}})();

/* atheer-floatfix-v1 */(function(){try{var s=document.createElement('style');s.id='atheer-floatfix-v1';s.textContent="\n/* ATHEER floatfix v1: floating tools stay a slim bottom stack; content never hides under them */\nbody{padding-bottom:calc(210px + env(safe-area-inset-bottom))!important}\n.atheer-tools-bar{bottom:calc(10px + env(safe-area-inset-bottom))!important;gap:6px!important}\n.atheer-tools-bar button{min-height:46px!important;padding:8px 14px!important;font-size:15px!important}\n#atheer-explain-btn{bottom:calc(66px + env(safe-area-inset-bottom))!important;min-height:46px!important;\n padding:9px 14px!important;font-size:15px!important}\n.atheer-panel,#atheer-explain-panel{bottom:calc(126px + env(safe-area-inset-bottom))!important}\n.atheer-resume{bottom:calc(126px + env(safe-area-inset-bottom))!important}\nmain,section,article,.qbox,.question{scroll-margin-bottom:210px}\n@media(max-width:640px){.atheer-tools-bar button,#atheer-explain-btn{min-height:44px!important;padding:7px 10px!important;font-size:14px!important}#atheer-explain-btn{bottom:calc(60px + env(safe-area-inset-bottom))!important;left:8px!important}.atheer-tools-bar{left:8px!important;max-width:calc(100vw - 16px)!important}}\n";document.head.appendChild(s);}catch(e){}})();

/* atheer-clarity-wide-v1 */(function(){var s=document.createElement('style');s.id='atheer-clarity-wide-v1';s.textContent="\n/* ATHEER clarity+wide v1: big readable fonts, contrast >=4.5, full-width screens, no horizontal scroll */\nhtml{font-size:18px;overflow-x:clip}\nbody{font-size:1.09rem!important;line-height:1.95!important;overflow-x:clip}\np,li,td,label{font-size:1.07rem;line-height:1.95}\nsmall,.small,.hint,.note,.muted,[class*=hint],[class*=note],[class*=muted],[class*=desc],[class*=sub],[class*=caption]{\n font-size:.99rem!important;line-height:1.85!important;opacity:1!important}\nh1{font-size:clamp(1.95rem,4.6vw,3rem)!important;line-height:1.35}\nh2{font-size:clamp(1.55rem,3.4vw,2.25rem)!important;line-height:1.45}\nh3{font-size:clamp(1.28rem,2.4vw,1.65rem)!important;line-height:1.55}\nbutton,.btn,[role=button],input,select,textarea{font-size:1.06rem!important}\ncode,pre,.CodeMirror,.cm-editor{font-size:1.03rem!important;line-height:1.9!important}\nth,td{font-size:1.05rem!important}\n.q-text,.question,[class*=question]{font-size:1.22rem!important;line-height:2!important;font-weight:700}\n.opt,.choice,[class*=option]{font-size:1.14rem!important;line-height:1.9!important}\n.output,#output,.result,#result,pre{font-weight:600}\n/* muted text: strong readable tones, never faint grey */\n[class*=muted],[class*=hint],.note,.small{color:#3E3A34}\nbody.theme-dark [class*=muted],body.theme-dark [class*=hint],body.theme-dark .note,body.theme-dark .small,\n[data-theme=dark] [class*=muted],[data-theme=dark] [class*=hint],[data-theme=dark] .note,[data-theme=dark] .small,\nbody.dark [class*=muted],body.dark [class*=hint],body.dark .note,body.dark .small{color:#EFE9DA!important}\n@media(prefers-color-scheme:dark){\n html:not([data-theme=light]) [class*=muted],html:not([data-theme=light]) [class*=hint],html:not([data-theme=light]) .note,html:not([data-theme=light]) .small{color:#EFE9DA}\n}\n/* widen: use the full screen, no narrow margins */\nmain,.container,.wrap,.wrapper,.inner,.content,.page,[class*=container],[class*=inner]{\n max-width:min(1440px,100%)!important}\nmain,.container,.wrap,.wrapper,.content,.page{width:100%!important;margin-inline:auto!important;\n padding-inline:clamp(10px,2.2vw,30px)!important}\nsection,header,footer,nav{max-width:100%!important}\nimg,video,iframe,svg,table{max-width:100%!important}\npre{overflow-x:auto!important}\n.flex,.row,[class*=flex],[class*=grid]{min-width:0}\n.flex>*,.row>*,[class*=flex]>*,[class*=grid]>*{min-width:0}\n@media(min-width:1025px){ /* laptop */\n body{font-size:1.1rem!important}\n main,.container,.wrap,.wrapper,.content,.page{padding-inline:clamp(18px,3vw,44px)!important}\n}\n@media(min-width:641px) and (max-width:1024px){ /* tablet / iPad */\n html{font-size:17.5px}\n main,.container,.wrap,.wrapper,.content,.page{padding-inline:16px!important}\n}\n@media(max-width:640px){ /* phone */\n html{font-size:17px}\n body{font-size:1.06rem!important;line-height:1.9!important}\n main,.container,.wrap,.wrapper,.content,.page{padding-inline:10px!important}\n h1{font-size:1.85rem!important} h2{font-size:1.5rem!important} h3{font-size:1.24rem!important}\n .q-text,.question,[class*=question]{font-size:1.16rem!important}\n}\n@media print{body{font-size:12pt!important}}\n";document.head.appendChild(s);})();


/* ===== atheer-mydata-v1 (sync labs): per-lab storage + «بياناتي وتقدّمي» + IndexedDB projects =====
   Python/SQL progress logs were stored in ONE shared key (atheer-lab-progress-v1) on the
   same github.io origin, mixing both labs' achievement. atheerSyncProgress now writes to
   atheer-python-progress-log-v1 / atheer-sql-progress-log-v1; this module migrates the
   matching records (by their lab field) out of the shared log.
   Python workspace files are mirrored to IndexedDB; SQL queries can be saved as projects
   in IndexedDB. No forced registration; فصلي/cloud session keys are never touched. */
(function () {
  if (window.__atheerMyData) return; window.__atheerMyData = true;
  var sc = document.currentScript;
  var LABNAME = (sc && sc.getAttribute('data-lab')) || ({python:'Python',sql:'SQL',qudrat:'qudrat',tachseeli:'tachseeli'}[(document.documentElement.getAttribute('data-lab-id')||'').toLowerCase()]) || 'Python';
  var LAB = LABNAME === 'SQL' ? 'sql' : 'python';
  var ACCENT = LAB === 'sql' ? '#102A43' : '#16324F';
  var PROGKEY = 'atheer-' + LAB + '-progress-log-v1';
  var EXACT_PY = ['atheer-python-workspace-v6', 'atheer-python-project-v2', 'atheer-python-lab-draft-v5',
    'atheer-draft-auto', 'atheer-workspace-auto-v6', 'atheer-python-progress-log-v1'];
  var EXACT_SQL = ['atheer-sql-progress-log-v1', 'atheer-sql-leveled-progress-v1', 'atheer-sql-feedback-v1', 'atheer-sql-levels-drafts-v1'];
  var EXACT = LAB === 'sql' ? EXACT_SQL : EXACT_PY;
  var PREFIXES = ['atheer-' + LAB + '-'];
  var MIRROR_KEYS = ['atheer-python-workspace-v6', 'atheer-python-project-v2', 'atheer-python-lab-draft-v5', 'atheer-draft-auto'];
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function readJSON(k, d) { try { var v = JSON.parse(lsGet(k)); return v == null ? d : v; } catch (e) { return d; } }
  /* --- migration: split the shared progress log by lab --- */
  (function migrate() {
    if (lsGet(PROGKEY) != null) return;
    var old = readJSON('atheer-lab-progress-v1', null);
    if (Array.isArray(old)) {
      var mine = old.filter(function (r) { return r && (!r.lab || r.lab === LABNAME); });
      lsSet(PROGKEY, JSON.stringify(mine));
    }
  })();
  /* --- IndexedDB helpers --- */
  var idbP = null;
  function idb() {
    if (idbP) return idbP;
    idbP = new Promise(function (res, rej) {
      try {
        var rq = indexedDB.open('atheer-labs-data-v1', 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = function () { rej(rq.error); };
      } catch (e) { rej(e); }
    });
    return idbP;
  }
  function idbGet(k) { return idb().then(function (db) { return new Promise(function (res) { var r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(undefined); }; }); }).catch(function () { return undefined; }); }
  function idbSet(k, v) { return idb().then(function (db) { return new Promise(function (res) { var r = db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); r.onsuccess = function () { res(1); }; r.onerror = function () { res(0); }; }); }).catch(function () { return 0; }); }
  function idbDel(k) { return idb().then(function (db) { return new Promise(function (res) { var r = db.transaction('kv', 'readwrite').objectStore('kv').delete(k); r.onsuccess = function () { res(1); }; r.onerror = function () { res(0); }; }); }).catch(function () { return 0; }); }
  /* --- Python: mirror workspace to IndexedDB + restore if local copy lost --- */
  if (LAB === 'python') {
    var origSet = localStorage.setItem.bind(localStorage);
    try {
      localStorage.setItem = function (k, v) {
        origSet(k, v);
        if (MIRROR_KEYS.indexOf(k) >= 0) idbSet('python:' + k, String(v));
      };
    } catch (e) {}
    MIRROR_KEYS.forEach(function (k) { var v = lsGet(k); if (v != null) idbSet('python:' + k, v); });
    if (lsGet('atheer-python-workspace-v6') == null) {
      idbGet('python:atheer-python-workspace-v6').then(function (v) {
        if (v && lsGet('atheer-python-workspace-v6') == null && !sessionStorage.getItem('atheer-idb-restored')) {
          try { sessionStorage.setItem('atheer-idb-restored', '1'); } catch (e) {}
          MIRROR_KEYS.forEach(function (k) { idbGet('python:' + k).then(function (x) { if (x != null && lsGet(k) == null) lsSet(k, x); }); });
          setTimeout(function () { location.reload(); }, 600);
        }
      });
    }
  }
  function labKeys() {
    var out = [], seen = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || seen[k]) continue;
        if (EXACT.indexOf(k) >= 0 || PREFIXES.some(function (p) { return k.indexOf(p) === 0 && k !== 'atheer-cloud-session-v1'; })) { seen[k] = 1; out.push(k); }
      }
    } catch (e) {}
    return out;
  }
  function editorText() {
    var cm = document.querySelector('.cm-content');
    if (cm && cm.innerText && cm.innerText.trim()) return cm.innerText;
    var tas = document.querySelectorAll('textarea');
    for (var i = 0; i < tas.length; i++) if (tas[i].value && tas[i].value.trim()) return tas[i].value;
    var ml = document.querySelector('.view-lines');
    if (ml && ml.innerText && ml.innerText.trim()) return ml.innerText;
    return '';
  }
  function fmtDate(ts) { try { return new Date(ts).toLocaleString('ar-EG'); } catch (e) { return ''; } }
  function build() {
    if (!document.body || document.getElementById('atheerMyData')) return;
    var log = readJSON(PROGKEY, []); if (!Array.isArray(log)) log = [];
    var sec = document.createElement('section');
    sec.id = 'atheerMyData'; sec.setAttribute('dir', 'rtl');
    sec.style.cssText = 'max-width:1100px;width:min(1100px,calc(100% - 24px));box-sizing:border-box;clear:both;margin:26px auto;padding:20px 18px;border:2px solid ' + ACCENT + ';border-radius:18px;background:rgba(127,127,127,.07);font:600 16px/1.9 system-ui;color:inherit;position:static;z-index:0';
    sec.innerHTML =
      '<h2 style="margin:0 0 6px;font-size:22px">💾 بياناتي وتقدّمي — معمل ' + LABNAME + '</h2>' +
      '<button type="button" id="amdToggle" aria-expanded="true" style="min-height:48px;padding:8px 16px;border-radius:12px;border:2px solid ' + ACCENT + ';background:transparent;color:inherit;font:inherit;cursor:pointer;margin:0 0 10px">إغلاق ✕</button>' +
      '<p style="margin:0 0 12px">بيانات هذا المعمل محفوظة على جهازك ومستقلة عن بقية المعامل، وتُحفظ تلقائيًا بعد كل إجابة/تمرين، دون أي تسجيل. ولا يُرسل سجل نشاط (اسم التمرين ونتيجته) إلا عند وجود جلسة طالب فصلي مسجلة على هذا النطاق.' +
      '<br>تمارين ومحاولات مسجلة: <b data-atheer-progress-count="1">' + log.length + '</b></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" id="amdResume" style="min-height:52px;padding:10px 18px;border-radius:14px;border:0;background:' + ACCENT + ';color:#fff;font:inherit;cursor:pointer">▶️ استكمال التدريب</button>' +
      '<button type="button" id="amdLog" style="min-height:52px;padding:10px 18px;border-radius:14px;border:2px solid ' + ACCENT + ';background:transparent;color:inherit;font:inherit;cursor:pointer">📋 سجل المحاولات</button>' +
      '<button type="button" id="amdExport" style="min-height:52px;padding:10px 18px;border-radius:14px;border:2px solid ' + ACCENT + ';background:transparent;color:inherit;font:inherit;cursor:pointer">⬇️ تصدير تقدّمي (نسخة احتياطية)</button>' +
      '<label style="min-height:52px;padding:10px 18px;border-radius:14px;border:2px solid ' + ACCENT + ';cursor:pointer;display:inline-flex;align-items:center">⬆️ استيراد تقدّمي<input type="file" id="amdImport" accept="application/json,.json" style="display:none"></label>' +
      '<button type="button" id="amdSpace" style="min-height:52px;padding:10px 18px;border-radius:14px;border:2px solid ' + ACCENT + ';background:transparent;color:inherit;font:inherit;cursor:pointer">🗂️ إدارة المساحة</button>' +
      '<button type="button" id="amdClear" style="min-height:52px;padding:10px 18px;border-radius:14px;border:2px solid #B3261E;background:transparent;color:inherit;font:inherit;cursor:pointer">🗑️ مسح بيانات هذا المعمل</button>' +
      '</div>' +
      (LAB === 'sql' ? '<div style="margin-top:14px"><b>مشاريعي المحفوظة (IndexedDB):</b> <button type="button" id="amdSaveQ" style="min-height:52px;padding:10px 18px;border-radius:14px;border:0;background:' + ACCENT + ';color:#fff;font:inherit;cursor:pointer">💾 حفظ الاستعلام الحالي</button><div id="amdProjects" style="margin-top:8px"></div></div>' : '') +
      '<div id="amdBox" style="margin-top:12px"></div>';
    document.body.appendChild(sec);
    var box = sec.querySelector('#amdBox');
    /* Closable, and auto-collapses when a run starts or the Arabic error
       explanation appears, so it can never cover results or the explanation
       (it also sits in normal flow below the app at z-index 0). The header
       and its إظهار button stay, so nothing is lost. */
    var amdToggle = sec.querySelector('#amdToggle');
    var amdCollapsed = false;
    var setAmdCollapsed = function (v) {
      amdCollapsed = v;
      for (var i = 0; i < sec.children.length; i++) {
        var ch = sec.children[i];
        if (ch.tagName === 'H2' || ch === amdToggle) continue;
        ch.style.display = v ? 'none' : '';
      }
      amdToggle.textContent = v ? 'إظهار' : 'إغلاق ✕';
      amdToggle.setAttribute('aria-expanded', String(!v));
    };
    amdToggle.onclick = function () { setAmdCollapsed(!amdCollapsed); };
    sec.addEventListener('atheer-collapse-mydata', function () { setAmdCollapsed(true); });
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('button');
      if (b && !sec.contains(b) && /Run|تشغيل/.test(b.textContent || '')) setAmdCollapsed(true);
    }, true);
    if (window.MutationObserver) {
      var amdErrorShown = false;
      new MutationObserver(function () {
        var shown = !!document.querySelector('.sql-error-help');
        if (shown && !amdErrorShown) setAmdCollapsed(true);
        amdErrorShown = shown;
      }).observe(document.body, { childList: true, subtree: true });
    }
    sec.querySelector('#amdResume').onclick = function () {
      var ed = document.querySelector('.cm-content, textarea, .view-lines');
      if (ed) { ed.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.innerHTML = 'تم الرجوع إلى المحرر — أكمل من حيث توقفت؛ أكوادك ومسودتك محفوظة تلقائيًا.'; }
      else box.innerHTML = 'تقدّمك محفوظ على هذا الجهاز ويظهر في سجل المحاولات.';
    };
    var renderLog = function () {
      var l = readJSON(PROGKEY, []); if (!Array.isArray(l)) l = [];
      if (!l.length) { box.innerHTML = 'لا توجد محاولات مسجلة بعد في هذا المعمل.'; return; }
      box.innerHTML = '<div data-atheer-log-view="1"><b>آخر المحاولات في معمل ' + LABNAME + ':</b>' + l.slice(0, 30).map(function (e) {
        return '<div>• ' + fmtDate(new Date(e.at).getTime()) + ' — ' + String(e.exercise == null ? '' : e.exercise).replace(/[<>&]/g, '') + (e.score != null ? ' — الدرجة: ' + e.score + (e.score < 100 ? ' ❌' : '') : '') + '</div>';
      }).join('') + '</div>';
    };
    sec.querySelector('#amdLog').onclick = renderLog;
    /* Live open list: while the attempts list is open in the box, re-render
       it in place the moment a new attempt is recorded — same tab via the
       'atheer-progress-updated' event that already drives the live counter,
       other tabs via 'storage'. The rendered list carries a marker element;
       any other box content (resume/space/clear messages) has no marker and
       is never overwritten. Display only: no data is written here. */
    var refreshOpenLog = function () {
      if (box.querySelector('[data-atheer-log-view]')) renderLog();
    };
    window.addEventListener('atheer-progress-updated', refreshOpenLog);
    window.addEventListener('storage', function (ev) { if (ev && ev.key === PROGKEY) refreshOpenLog(); });
    sec.querySelector('#amdExport').onclick = function () {
      var data = {};
      /* SQL export is allowlist-only: progress/feedback/levels keys named in
         EXACT_SQL, never every atheer-sql-* key and never session keys. */
      (LAB === 'sql' ? EXACT_SQL : labKeys()).forEach(function (k) { var v = lsGet(k); if (v != null) data[k] = v; });
      var done = function (extra) {
        var payload = { app: 'ATHEER LABS', kind: 'lab-backup', version: 1, lab: LAB, exportedAt: new Date().toISOString(), data: data, idb: extra || {} };
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
        a.download = 'atheer-' + LAB + '-backup.json'; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      };
      if (LAB === 'python') {
        var extra = {}, jobs = MIRROR_KEYS.map(function (k) { return idbGet('python:' + k).then(function (v) { if (v != null) extra[k] = v; }); });
        Promise.all(jobs).then(function () { done(extra); }, function () { done(extra); });
      } else if (LAB === 'sql') {
        idbGet('sql:projects').then(function (v) { done(v ? { 'sql:projects': v } : {}); }, function () { done({}); });
      } else done({});
    };
    sec.querySelector('#amdImport').onchange = function (ev) {
      var input = ev.target;
      var f = input.files && input.files[0];
      input.value = ''; /* allow re-choosing the same file after a rejection */
      if (!f) return;
      var fail = function (msg) { box.innerHTML = '✗ ' + msg; };
      if (f.size > 2 * 1024 * 1024) { fail('الملف أكبر من 2 ميجابايت، فلم يُستورد شيء.'); return; }
      var r = new FileReader();
      r.onerror = function () { fail('تعذّرت قراءة الملف، فلم يتغير شيء.'); };
      r.onload = function () {
        try {
          var p = JSON.parse(r.result);
          if (!p || typeof p !== 'object' || Array.isArray(p) || p.app !== 'ATHEER LABS' ||
              p.kind !== 'lab-backup' || p.lab !== LAB ||
              (p.version != null && p.version !== 1) ||
              !p.data || typeof p.data !== 'object' || Array.isArray(p.data)) {
            fail('هذا الملف ليس نسخة احتياطية صالحة لهذا المعمل، فلم يتغير شيء.'); return;
          }
          var keys = Object.keys(p.data);
          if (keys.length > 50) { fail('الملف فيه مفاتيح أكثر من المسموح، فلم يُستورد شيء.'); return; }
          var total = 0, clean = {};
          for (var i = 0; i < keys.length; i++) {
            var k = keys[i], v = p.data[k];
            var allowed = LAB === 'sql' ? EXACT_SQL.indexOf(k) >= 0
              : (EXACT.indexOf(k) >= 0 || PREFIXES.some(function (x) { return k.indexOf(x) === 0; }));
            if (!allowed || typeof v !== 'string' || v.length > 500000) {
              fail('الملف فيه بيانات غير مسموحة لهذا المعمل، فلم يُستورد شيء.'); return;
            }
            total += v.length;
            if (total > 2 * 1024 * 1024) { fail('حجم البيانات أكبر من المسموح، فلم يُستورد شيء.'); return; }
            try { JSON.parse(v); } catch (e) { fail('إحدى قيم التقدم في الملف تالفة، فلم يُستورد شيء.'); return; }
            clean[k] = v;
          }
          var projects = null;
          if (LAB === 'sql' && p.idb && p.idb['sql:projects'] != null) {
            var list = p.idb['sql:projects'];
            if (!Array.isArray(list) || list.length > 100) { fail('قائمة المشاريع في الملف غير صالحة، فلم يُستورد شيء.'); return; }
            projects = [];
            for (var j = 0; j < list.length; j++) {
              var pr = list[j];
              if (!pr || typeof pr !== 'object' || typeof pr.sql !== 'string' || pr.sql.length > 100000) {
                fail('أحد المشاريع في الملف غير صالح، فلم يُستورد شيء.'); return;
              }
              projects.push({ name: String(pr.name || ('استعلام ' + (j + 1))).slice(0, 120),
                sql: pr.sql, at: (typeof pr.at === 'number' && isFinite(pr.at)) ? pr.at : Date.now() });
            }
          }
          if (!window.confirm('استعادة نسخة معمل ' + LABNAME + '؟\nسيُستبدل تقدمك الحالي على هذا الجهاز (' +
              keys.length + ' سجل تقدم' + (projects ? ' و' + projects.length + ' مشروع' : '') + ').')) {
            box.innerHTML = 'أُلغيت الاستعادة، ولم يتغير شيء.'; return;
          }
          /* Snapshot first: any write failure rolls back to the old values. */
          var before = {};
          keys.forEach(function (k) { before[k] = lsGet(k); });
          try {
            keys.forEach(function (k) { localStorage.setItem(k, clean[k]); });
          } catch (e) {
            keys.forEach(function (k) { if (before[k] == null) lsDel(k); else lsSet(k, before[k]); });
            fail('تعذّر الحفظ على هذا الجهاز، فأُعيد تقدمك السابق كما كان.'); return;
          }
          var jobs = [];
          if (projects) jobs.push(idbSet('sql:projects', projects));
          if (LAB === 'python' && p.idb) Object.keys(p.idb).forEach(function (k) {
            if (MIRROR_KEYS.indexOf(k) >= 0 && typeof p.idb[k] === 'string') { lsSet(k, p.idb[k]); jobs.push(idbSet('python:' + k, p.idb[k])); }
          });
          Promise.all(jobs).then(function () {
            box.innerHTML = '✓ تمت الاستعادة. تُحدّث الصفحة الآن…';
            setTimeout(function () { location.reload(); }, 900);
          }, function () { fail('استُعيد التقدم، لكن تعذّرت استعادة المشاريع المحفوظة.'); });
        } catch (e) { fail('تعذّرت قراءة الملف، فلم يتغير شيء.'); }
      };
      r.readAsText(f);
    };
    sec.querySelector('#amdSpace').onclick = function () {
      var bytes = 0; labKeys().forEach(function (k) { bytes += (k.length + (lsGet(k) || '').length) * 2; });
      var msg = 'مساحة بيانات معمل ' + LABNAME + ' على هذا الجهاز: نحو ' + Math.max(1, Math.round(bytes / 1024)) + ' كيلوبايت (عدا مشاريع IndexedDB).';
      if (navigator.storage && navigator.storage.estimate) {
        navigator.storage.estimate().then(function (e) { box.innerHTML = msg + '<br>إجمالي ما تستخدمه المنصة على هذا المتصفح: نحو ' + Math.round((e.usage || 0) / 1024) + ' كيلوبايت.'; }, function () { box.innerHTML = msg; });
      } else box.innerHTML = msg;
    };
    sec.querySelector('#amdClear').onclick = function () {
      if (!window.confirm('سيتم مسح بيانات معمل ' + LABNAME + ' فقط من هذا الجهاز (التقدم وسجل المحاولات والمشاريع). بقية المعامل لن تتأثر. متابعة؟')) return;
      labKeys().forEach(lsDel);
      var jobs = [idbDel(LAB + ':projects')];
      if (LAB === 'python') MIRROR_KEYS.forEach(function (k) { jobs.push(idbDel('python:' + k)); });
      Promise.all(jobs).then(function () { box.innerHTML = 'تم مسح بيانات هذا المعمل. تُحدّث الصفحة الآن…'; setTimeout(function () { location.reload(); }, 900); });
    };
    if (LAB === 'sql') {
      var listEl = sec.querySelector('#amdProjects');
      var renderProjects = function () {
        idbGet('sql:projects').then(function (list) {
          list = Array.isArray(list) ? list : [];
          if (!list.length) { listEl.innerHTML = 'لا توجد مشاريع محفوظة بعد.'; return; }
          listEl.innerHTML = list.map(function (p, i) {
            return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0"><span>📄 ' + String(p.name || ('استعلام ' + (i + 1))).replace(/[<>&]/g, '') + ' — ' + fmtDate(p.at) + '</span>' +
              '<button type="button" data-act="open" data-i="' + i + '" style="min-height:44px;padding:6px 14px;border-radius:12px;border:2px solid ' + ACCENT + ';background:transparent;color:inherit;font:inherit;cursor:pointer">فتح في المحرر</button>' +
              '<button type="button" data-act="copy" data-i="' + i + '" style="min-height:44px;padding:6px 14px;border-radius:12px;border:2px solid ' + ACCENT + ';background:transparent;color:inherit;font:inherit;cursor:pointer">نسخ</button>' +
              '<button type="button" data-act="del" data-i="' + i + '" style="min-height:44px;padding:6px 14px;border-radius:12px;border:2px solid #B3261E;background:transparent;color:inherit;font:inherit;cursor:pointer">حذف</button></div>';
          }).join('');
          listEl.querySelectorAll('button[data-act]').forEach(function (btn) {
            btn.onclick = function () {
              var p = list[+btn.getAttribute('data-i')]; if (!p) return;
              var act = btn.getAttribute('data-act');
              if (act === 'del') { list.splice(+btn.getAttribute('data-i'), 1); idbSet('sql:projects', list).then(renderProjects); }
              else if (act === 'copy') { if (navigator.clipboard) navigator.clipboard.writeText(p.sql); box.innerHTML = '📋 نُسخ الاستعلام — الصقه في المحرر.'; }
              else if (act === 'open') {
                var cm = document.querySelector('.cm-content');
                if (cm) { cm.focus(); document.execCommand('selectAll', false, null); var ok = document.execCommand('insertText', false, p.sql); box.innerHTML = ok ? '✅ فُتح المشروع في المحرر.' : 'تعذّر الإدراج المباشر — استخدم «نسخ» ثم الصق في المحرر.'; }
                else { if (navigator.clipboard) navigator.clipboard.writeText(p.sql); box.innerHTML = '📋 نُسخ الاستعلام — الصقه في المحرر.'; }
              }
            };
          });
        });
      };
      renderProjects();
      sec.querySelector('#amdSaveQ').onclick = function () {
        var sql = editorText();
        if (!sql) { box.innerHTML = '⚠️ لم أجد نص استعلام في المحرر حاليًا.'; return; }
        idbGet('sql:projects').then(function (list) {
          list = Array.isArray(list) ? list : [];
          list.unshift({ name: 'استعلام ' + new Date().toLocaleDateString('ar-EG') + ' ' + new Date().toLocaleTimeString('ar-EG'), sql: sql, at: Date.now() });
          idbSet('sql:projects', list.slice(0, 100)).then(function () { box.innerHTML = '✅ حُفظ الاستعلام في مشاريعك (IndexedDB).'; renderProjects(); });
        });
      };
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  setInterval(build, 4000);
  /* Another tab/instance of this lab logged an attempt: refresh the
     visible counter here too, without a page refresh. */
  window.addEventListener('storage', function (ev) {
    if (!ev || ev.key !== PROGKEY) return;
    var l = readJSON(PROGKEY, []); if (!Array.isArray(l)) l = [];
    var els = document.querySelectorAll('[data-atheer-progress-count]');
    for (var i = 0; i < els.length; i++) els[i].textContent = String(l.length);
  });
})();


/* ATHEER SQL: one floating menu for every floating control + safe areas.
   The original explain/tools/font/resume controls and their code stay in
   the DOM; only their separate floating buttons are hidden, and this single
   menu triggers them. Panels stay opaque above the menu, inside the safe
   area. Elements marked incomplete (or labelled قيد التطوير/قريبًا) are
   hidden, never deleted. SQL pages only. */
(function () {
  if (window.__atheerSqlFloatMenu) return;
  var sc = document.currentScript;
  var labId = ((sc && sc.getAttribute('data-lab')) ||
    document.documentElement.getAttribute('data-lab-id') || '').toLowerCase();
  if (labId !== 'sql') return;
  window.__atheerSqlFloatMenu = true;
  var style = document.createElement('style');
  style.id = 'atheer-sql-float-menu-style';
  style.textContent =
    'body{padding-bottom:calc(84px + env(safe-area-inset-bottom))!important}' +
    'body>.atheer-tools-bar,body>#atheer-explain-btn,body>#atheer-details-bar,body>.atheer-resume{display:none!important}' +
    '#atheerSqlMenuBtn{position:fixed;z-index:910;bottom:calc(12px + env(safe-area-inset-bottom));' +
    'left:calc(12px + env(safe-area-inset-left));min-height:52px;padding:10px 20px;border-radius:999px;' +
    'background:#102A43;color:#fff;border:2px solid #B9975B;font:700 16px system-ui;cursor:pointer}' +
    '#atheerSqlMenuBtn:focus-visible,#atheerSqlMenu button:focus-visible{outline:3px solid #16324F;outline-offset:2px}' +
    '#atheerSqlMenu{position:fixed;z-index:911;bottom:calc(74px + env(safe-area-inset-bottom));' +
    'left:calc(12px + env(safe-area-inset-left));width:min(92vw,340px);max-height:calc(100dvh - 98px - env(safe-area-inset-bottom));' +
    'overflow:auto;background:#fff;color:#142433;border:2px solid #B9975B;border-radius:16px;padding:10px;display:none}' +
    '#atheerSqlMenu.open{display:block}' +
    '#atheerSqlMenu button{display:block;width:100%;min-height:52px;margin:6px 0;padding:10px 14px;text-align:right;' +
    'background:#F8F5EC;color:#102A43;border:1.5px solid #16324F;border-radius:12px;font:700 16px system-ui;cursor:pointer}' +
    'body>.atheer-panel,body>#atheer-explain-panel{position:fixed!important;z-index:912!important;' +
    'bottom:calc(74px + env(safe-area-inset-bottom))!important;left:calc(12px + env(safe-area-inset-left))!important;' +
    'top:auto!important;right:auto!important;width:min(94vw,430px)!important;' +
    'max-height:calc(100dvh - 98px - env(safe-area-inset-bottom))!important;overflow:auto!important;background:#fff!important;color:#142433!important}' +
    '[data-incomplete],[data-coming-soon]{display:none!important}' +
    '@media(prefers-color-scheme:dark){#atheerSqlMenu,body>.atheer-panel,body>#atheer-explain-panel{background:#12283D!important;color:#EEF4F8!important}' +
    '#atheerSqlMenu button{background:#18324B;color:#EEF4F8;border-color:#6FBFB8}}';
  document.head.appendChild(style);

  function hideIncomplete() {
    document.querySelectorAll('button,a,[role="button"]').forEach(function (el) {
      if (el.closest('#atheerSqlMenu')) return;
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (/قيد التطوير|قريبًا|قريبا|غير متاح حاليًا|coming soon/i.test(t)) {
        el.setAttribute('data-incomplete', '1');
        el.setAttribute('aria-hidden', 'true');
        el.tabIndex = -1;
      }
    });
  }

  function build() {
    if (!document.body || document.getElementById('atheerSqlMenuBtn')) { hideIncomplete(); return; }
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'atheerSqlMenuBtn';
    btn.textContent = '☰ أدوات سريعة';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'atheerSqlMenu');
    var menu = document.createElement('div');
    menu.id = 'atheerSqlMenu'; menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'أدوات سريعة');
    document.body.appendChild(btn);
    document.body.appendChild(menu);

    function closeMenu(refocus) {
      menu.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      if (refocus) btn.focus();
    }
    function item(label, action) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = label;
      b.onclick = function () { closeMenu(false); action(); };
      menu.appendChild(b);
    }
    function render() {
      menu.innerHTML = '';
      var tools = document.getElementById('atheerToolsBtn');
      if (tools) item('🔍 أدواتي: بحث ومفضلة وأخطائي وخطتي', function () { tools.click(); });
      var explain = document.getElementById('atheer-explain-btn');
      if (explain) item('💬 اسأل واشرح لي', function () {
        explain.click();
        var panel = document.getElementById('atheer-explain-panel');
        explain.setAttribute('aria-expanded', String(!!panel && panel.style.display === 'block'));
      });
      var details = document.getElementById('atheer-details-bar');
      if (details) {
        details.querySelectorAll('button').forEach(function (orig) {
          var label = (orig.textContent || '').trim();
          if (label) item(label === 'A+' ? 'تكبير الخط A+' : label === 'A-' ? 'تصغير الخط A−' : label,
            function () { orig.click(); });
        });
      }
      var my = document.getElementById('atheerMyData');
      if (my) item('💾 بياناتي وتقدّمي: تصدير واستيراد', function () {
        my.dispatchEvent(new CustomEvent('atheer-collapse-mydata'));
        var t = my.querySelector('#amdToggle');
        if (t && t.getAttribute('aria-expanded') === 'false') t.click();
        my.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      var resume = document.getElementById('atheerResume');
      if (resume && resume.onclick) item('↩ أكمل من حيث توقفت', function () { resume.click(); });
      if (!menu.children.length) item('لا أدوات إضافية في هذه الصفحة', function () {});
    }
    btn.onclick = function () {
      var open = menu.classList.contains('open');
      if (open) { closeMenu(false); return; }
      hideIncomplete(); render();
      menu.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      var first = menu.querySelector('button');
      if (first) first.focus();
    };
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (menu.classList.contains('open')) { closeMenu(true); return; }
      var panel = document.querySelector('.atheer-panel.open');
      if (panel) { panel.classList.remove('open'); btn.focus(); return; }
      var ep = document.getElementById('atheer-explain-panel');
      if (ep && ep.style.display === 'block') {
        ep.style.display = 'none';
        var eb = document.getElementById('atheer-explain-btn');
        if (eb) eb.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('open') && !menu.contains(e.target) && e.target !== btn) closeMenu(false);
    });
    hideIncomplete();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
  setInterval(function () { build(); hideIncomplete(); }, 4000);
})();


/* ATHEER SQL no-overlap guard (2026-12-26, Atheer complaints: overlapping
   text, white under the SQL logo, clashing colours). Runs last, SQL main
   page only. It does not delete or disable any tool: the single floating
   menu still triggers tools/explain/font/my-data; panels stay opaque and
   scrollable above it; headings/buttons inside .app keep readable sizes
   instead of the generic enlargements injected above. */
(function () {
  try {
    var sc = document.currentScript;
    var lab = ((sc && sc.getAttribute('data-lab')) ||
      document.documentElement.getAttribute('data-lab-id') || '').toLowerCase();
    if (lab !== 'sql' || document.getElementById('atheer-sql-no-overlap')) return;
    var s = document.createElement('style');
    s.id = 'atheer-sql-no-overlap';
    s.textContent =
      '.app .brand-image{background:#102A43!important;padding:0!important;border-color:#B9975B!important}' +
      '.app .brand-copy h1{font-size:clamp(20px,3.4vw,30px)!important;line-height:1.3!important;color:#fff!important}' +
      '.app .brand-copy p{color:#F3E5C3!important;font-size:14.5px!important;line-height:1.7!important}' +
      '.app .workspace-title{font-size:18px!important;line-height:1.5!important}' +
      '.app .lab-guide h2{font-size:21px!important;line-height:1.55!important}' +
      '.app .lab-guide h3{font-size:17.5px!important;line-height:1.6!important}' +
      '.app .toolbar .btn{padding:9px 14px!important;font-size:15px!important;min-height:48px!important}' +
      '.app .toolbar .btn.primary.run-btn{padding:12px 26px!important;font-size:19px!important;min-height:56px!important;background:#701D38!important;color:#fff!important;border-color:#B9975B!important}' +
      'html[data-theme=dark] .app .toolbar .btn.primary.run-btn{background:#6FBFB8!important;color:#062A2A!important}' +
      '.app .lab-nav{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}' +
      '.app .lab-nav-btn{padding:10px 12px!important;font-size:16px!important;min-height:52px!important;line-height:1.5!important;white-space:normal!important;overflow-wrap:anywhere}' +
      '.app .lab-tools-menu{grid-column:1/-1}' +
      '.app button,.app .btn,.app a,.app summary{max-width:100%;white-space:normal;overflow-wrap:anywhere;line-height:1.5}' +
      '.app .pane-head{flex-wrap:wrap;font-size:16px!important;line-height:1.55!important}' +
      'body>.atheer-tools-bar,body>#atheer-explain-btn,body>#atheer-details-bar,body>.atheer-resume{display:none!important}' +
      '#atheerSqlMenuBtn{position:fixed!important;z-index:910!important;bottom:calc(12px + env(safe-area-inset-bottom))!important;left:calc(12px + env(safe-area-inset-left))!important;background:#102A43!important;color:#fff!important;border:2px solid #B9975B!important;max-width:calc(100vw - 24px)}' +
      '#atheerSqlMenu{position:fixed!important;z-index:911!important;bottom:calc(74px + env(safe-area-inset-bottom))!important;left:calc(12px + env(safe-area-inset-left))!important;width:min(92vw,340px);max-height:calc(100dvh - 98px - env(safe-area-inset-bottom));overflow-y:auto}' +
      'body>.atheer-panel,body>#atheer-explain-panel{position:fixed!important;z-index:912!important;bottom:calc(74px + env(safe-area-inset-bottom))!important;left:calc(12px + env(safe-area-inset-left))!important;top:auto!important;right:auto!important;width:min(94vw,430px)!important;max-height:calc(100dvh - 98px - env(safe-area-inset-bottom))!important;overflow-y:auto!important;overflow-wrap:anywhere}' +
      'body>#atheerMyData{position:static!important;clear:both;width:min(1100px,calc(100% - 24px));margin:14px auto;overflow-wrap:anywhere}' +
      'body>div[aria-live=polite][role=status]{bottom:calc(150px + env(safe-area-inset-bottom))!important;z-index:950!important;max-width:min(92vw,560px);max-height:calc(100dvh - 180px);overflow-y:auto;background:#102A43!important;color:#EEF4F8!important;border:2px solid #B9975B!important}' +
      'html[data-atheer-theme=dark] a{color:#6FBFB8!important}' +
      '@media(max-width:640px){.app .lab-nav{grid-template-columns:1fr 1fr}.app .lab-guide-btn{grid-column:1/-1}.app .toolbar .btn.primary.run-btn{flex:1 1 100%}}' +
      '@media(max-width:380px){.app .lab-nav{grid-template-columns:1fr}}';
    (document.head || document.documentElement).appendChild(s);
  } catch (e) { /* guard is cosmetic; never break the lab */ }
})();
