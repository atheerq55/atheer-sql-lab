import { chromium } from 'playwright-core'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const URL = process.env.URL || 'http://localhost:5173/'
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'pgs-split-')), {
  channel: 'chrome', headless: true, viewport: { width: 1400, height: 900 },
})
const page = await ctx.newPage()
await page.goto(URL)
await page.waitForFunction(() => !document.body.innerText.includes('Booting'), null, { timeout: 90000 })

const box = async (sel) => await page.locator(sel).boundingBox()
const before = { side: await box('.col.side'), editor: await box('.editor-pane'), result: await box('.result-pane') }

// drag the column splitter 150px to the left -> sidebar wider
const cs = await box('.splitter.col')
await page.mouse.move(cs.x + cs.width / 2, cs.y + 300)
await page.mouse.down()
await page.mouse.move(cs.x - 150, cs.y + 300, { steps: 12 })
await page.mouse.up()

// drag the row splitter down 120px -> editor taller
const rs = await box('.splitter.row')
await page.mouse.move(rs.x + rs.width / 2, rs.y + rs.height / 2)
await page.mouse.down()
await page.mouse.move(rs.x + rs.width / 2, rs.y + 120, { steps: 12 })
await page.mouse.up()

const after = { side: await box('.col.side'), editor: await box('.editor-pane'), result: await box('.result-pane') }
console.log('side width', before.side.width, '->', after.side.width)
console.log('editor height', before.editor.height, '->', after.editor.height)
console.log('result height', before.result.height, '->', after.result.height)
console.log('stored', await page.evaluate(() => [localStorage.getItem('pgs.side-w'), localStorage.getItem('pgs.editor-h')]))

await page.reload()
await page.waitForFunction(() => !document.body.innerText.includes('Booting'), null, { timeout: 90000 })
const kept = { side: await box('.col.side'), editor: await box('.editor-pane') }
console.log('persisted after reload', kept.side.width === after.side.width && Math.abs(kept.editor.height - after.editor.height) < 1)

// editor still fills its pane
console.log('editor fills pane', await page.evaluate(() => {
  const p = document.querySelector('.pane-body.editor').getBoundingClientRect().height
  const c = document.querySelector('.cm-editor').getBoundingClientRect().height
  return Math.abs(p - c) < 2
}))

// double-click resets
await page.locator('.splitter.col').dblclick()
console.log('reset side width', (await box('.col.side')).width)

// clamps: yank far past the edge
const cs2 = await box('.splitter.col')
await page.mouse.move(cs2.x + 4, cs2.y + 300)
await page.mouse.down()
await page.mouse.move(20, 300, { steps: 10 })
await page.mouse.up()
console.log('clamped max side', (await box('.col.side')).width)
const rs2 = await box('.splitter.row')
await page.mouse.move(rs2.x + 4, rs2.y + 4)
await page.mouse.down()
await page.mouse.move(rs2.x + 4, 4000, { steps: 10 })
await page.mouse.up()
console.log('clamped editor/result', (await box('.editor-pane')).height, (await box('.result-pane')).height)

// query still works after resizing
await page.locator('.cm-content').click()
await page.keyboard.press('ControlOrMeta+a')
await page.keyboard.type('select 1 as n;')
await page.keyboard.press('ControlOrMeta+Enter')
await page.waitForSelector('table.grid tbody tr', { timeout: 20000 })
console.log('query after resize ok')

// narrow viewport hides splitters
await page.setViewportSize({ width: 700, height: 900 })
console.log('splitters hidden on mobile', await page.locator('.splitter.col').isHidden())
console.log('mobile editor height', (await box('.editor-pane')).height)

await ctx.close()
