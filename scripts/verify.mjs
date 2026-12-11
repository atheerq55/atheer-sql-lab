import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage()
p.on('dialog', (d) => d.accept())
await p.goto('http://localhost:4173/', { waitUntil: 'load' })
await p.waitForSelector('.btn.primary:not([disabled])', { timeout: 90000 })
await p.waitForFunction(() => document.querySelectorAll('.rel-name').length > 0, null, { timeout: 30000 })

const box = await p.evaluate(() => {
  const pane = document.querySelector('.pane-body.editor').getBoundingClientRect()
  const ed = document.querySelector('.cm-editor').getBoundingClientRect()
  const gut = document.querySelector('.cm-gutters').getBoundingClientRect()
  return { pane: Math.round(pane.height), editor: Math.round(ed.height), gutter: Math.round(gut.height) }
})
console.log('heights', box, 'fills=', box.editor === box.pane && box.gutter >= box.pane - 2)
console.log('status indicator present:', !!(await p.$('.status')))

const btn = await p.evaluate(() => {
  const el = [...document.querySelectorAll('.btn')].find((b) => b.textContent.trim() === 'Clear Db')
  const cs = getComputedStyle(el)
  return { found: !!el, bg: cs.backgroundColor, border: cs.borderColor, color: cs.color }
})
console.log('Clear Db button', btn)

await p.click('.btn.outline-danger')
await p.waitForFunction(() => document.body.innerText.includes('Database cleared'), null, { timeout: 60000 })
await p.waitForFunction(() => document.querySelectorAll('.rel-name').length === 0, null, { timeout: 20000 })
console.log('after clear, relations:', await p.$$eval('.rel-name', (n) => n.length))

await p.reload({ waitUntil: 'load' })
await p.waitForSelector('.btn.primary:not([disabled])', { timeout: 90000 })
await p.waitForTimeout(1500)
console.log('after reload, relations (must stay 0):', await p.$$eval('.rel-name', (n) => n.length))

await p.click('.btn.danger:not(.outline-danger)')
await p.waitForFunction(() => document.querySelectorAll('.rel-name').length > 0, null, { timeout: 60000 })
console.log('reset restores:', await p.$$eval('.rel-name', (n) => n.map((x) => x.textContent)))
await b.close()
