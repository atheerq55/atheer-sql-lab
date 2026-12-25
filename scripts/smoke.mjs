import { chromium } from 'playwright-core'

const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage()
const errs = []
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message))

await p.goto('http://localhost:4173/', { waitUntil: 'load' })
await p.waitForSelector('.btn.primary:not([disabled])', { timeout: 90000 })
console.log('boot: connected')

// starter query auto-loaded; run it
await p.click('.btn.primary')
await p.waitForSelector('table.grid tbody tr', { timeout: 30000 })
const rows = await p.$$eval('table.grid tbody tr', (r) => r.length)
const head = await p.$$eval('table.grid thead th', (t) => t.map((x) => x.textContent))
console.log('run1 rows=', rows, 'cols=', head)

// schema panel populated
const rels = await p.$$eval('.rel-name', (n) => n.map((x) => x.textContent))
console.log('schema:', rels)

// DDL + multi-statement + persistence
await p.evaluate(() => {
  const cm = document.querySelector('.cm-content')
  cm.dispatchEvent(new Event('focus'))
})
async function setQuery(sql) {
  await p.click('.cm-content')
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.press('Backspace')
  await p.keyboard.insertText(sql)
}
await setQuery('CREATE TABLE smoke_t (id int primary key, note text);\nINSERT INTO smoke_t VALUES (1, \'hello\');\nSELECT * FROM smoke_t;')
await p.keyboard.press('ControlOrMeta+Enter')
await p.waitForFunction(() => document.body.innerText.includes('hello'), null, { timeout: 30000 })
console.log('multi-statement + DDL: ok')

// error path
await setQuery('SELECT * FROM nope_table;')
await p.keyboard.press('ControlOrMeta+Enter')
await p.waitForSelector('pre.error', { timeout: 20000 })
console.log('error:', (await p.textContent('pre.error')).split('\n')[0])

// window functions / CTE / json — "any pg syntax"
await setQuery(`WITH r AS (SELECT name, population, rank() OVER (ORDER BY population DESC) rk FROM cities)
SELECT jsonb_agg(jsonb_build_object('c', name, 'rk', rk)) FROM r WHERE rk <= 3;`)
await p.keyboard.press('ControlOrMeta+Enter')
await p.waitForFunction(() => document.body.innerText.includes('الرياض'), null, { timeout: 20000 })
console.log('cte+window+jsonb: ok')

// reload -> persistence of smoke_t
p.on('dialog', (d) => d.accept())
await p.reload({ waitUntil: 'load' })
await p.waitForSelector('.btn.primary:not([disabled])', { timeout: 90000 })
await p.waitForFunction(() => document.querySelectorAll('.rel-name').length > 0, null, { timeout: 20000 }).catch(() => {})
const relsAfter = await p.$$eval('.rel-name', (n) => n.map((x) => x.textContent))
console.log('after reload schema:', relsAfter, 'persisted=', relsAfter.includes('smoke_t'))

// history persisted
await p.click('.pane-head.tabsbar .tab:nth-child(2)')
const hist = await p.$$eval('.hist', (h) => h.length)
console.log('history entries:', hist)

// reset db
await p.click('.btn.danger')
await p.waitForFunction(() => document.body.innerText.includes('Database reset'), null, { timeout: 60000 })
await p.click('.pane-head.tabsbar .tab:nth-child(1)')
await p.waitForFunction(() => document.querySelectorAll('.rel-name').length > 0, null, { timeout: 20000 }).catch(() => {})
const relsReset = await p.$$eval('.rel-name', (n) => n.map((x) => x.textContent))
console.log('after reset:', relsReset, 'smoke_t gone=', !relsReset.includes('smoke_t'))

console.log('console errors:', errs.length ? errs : 'none')
await b.close()
