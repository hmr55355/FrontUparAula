// Recorre las pantallas en celular y computador, en claro y en oscuro: guarda una captura de
// cada una y falla si hay errores de consola o bloqueos de la CSP.
import { join } from 'node:path'
import { BASE, VIEWPORTS, launch, loginState, outDir, screensFor, setPrefs, watchErrors } from './lib.mjs'

const out = outDir('capturas')
const errors = []
const browser = await launch()
const state = await loginState(browser)
let count = 0

for (const [device, viewport] of Object.entries(VIEWPORTS)) {
  for (const dark of [false, true]) {
    for (const view of ['teacher', 'admin']) {
      const context = await browser.newContext({ viewport, storageState: state })
      await setPrefs(context, { dark, view })
      const page = await context.newPage()
      watchErrors(page, `${device} ${view} ${dark ? 'oscuro' : 'claro'}`, errors)

      for (const [name, path] of await screensFor(page, view)) {
        await page.goto(BASE + path)
        await page.waitForLoadState('networkidle')
        await page.waitForTimeout(400)
        await page.screenshot({ path: join(out, `${name}-${device}-${dark ? 'oscuro' : 'claro'}.png`) })
        count++
      }

      await context.close()
    }
  }
}

await browser.close()
console.log(`Capturas en ${out} (${count})`)

if (errors.length) {
  console.log('ERRORES:\n' + [...new Set(errors)].join('\n'))
  process.exit(1)
}

console.log('Sin errores de consola ni bloqueos de la CSP.')
