// Accesibilidad (WCAG 2.2 AA) con axe-core en cada pantalla, en celular, en claro y en oscuro.
// Imprime las reglas incumplidas y falla si hay alguna. Con DETALLE=1, el HTML de cada elemento.
import { AxeBuilder } from '@axe-core/playwright'
import { BASE, VIEWPORTS, launch, loginState, screensFor, setPrefs } from './lib.mjs'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
const found = new Map()

async function scan(page, label) {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(600)
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze()

  for (const violation of result.violations) {
    const entry = found.get(violation.id) ?? { impact: violation.impact, help: violation.help, where: new Set(), samples: [], html: new Map() }
    entry.where.add(label)
    for (const node of violation.nodes) {
      const html = node.html.replace(/\s+/g, ' ').slice(0, 220)
      if (!entry.html.has(html)) entry.html.set(html, `${label}${node.any[0]?.message ? ' — ' + node.any[0].message : ''}`)
    }
    for (const node of violation.nodes.slice(0, 2)) {
      if (entry.samples.length < 4) entry.samples.push(`${label}: ${node.target.join(' ')}`)
    }
    found.set(violation.id, entry)
  }
}

const browser = await launch()
const state = await loginState(browser)

for (const dark of [false, true]) {
  const scheme = dark ? 'oscuro' : 'claro'
  const anonymous = await browser.newContext({ viewport: VIEWPORTS.celular })
  await setPrefs(anonymous, { dark })
  const publicPage = await anonymous.newPage()
  for (const path of ['/', '/login', '/register']) {
    await publicPage.goto(BASE + path)
    await scan(publicPage, `${scheme} ${path}`)
  }
  await anonymous.close()

  for (const view of ['teacher', 'admin']) {
    const context = await browser.newContext({ viewport: VIEWPORTS.celular, storageState: state })
    await setPrefs(context, { dark, view })
    const page = await context.newPage()
    page.on('dialog', (dialog) => dialog.accept())

    for (const [name, path] of await screensFor(page, view)) {
      await page.goto(BASE + path)
      await scan(page, `${scheme} ${name}`)
    }

    await context.close()
  }
}

await browser.close()

const order = { critical: 0, serious: 1, moderate: 2, minor: 3 }
for (const [id, entry] of [...found].sort((a, b) => order[a[1].impact] - order[b[1].impact])) {
  console.log(`\n[${entry.impact}] ${id}: ${entry.help}\n  en: ${[...entry.where].join(', ')}`)
  entry.samples.forEach((sample) => console.log('   - ' + sample))
  // DETALLE=1 muestra cada elemento distinto con falla, para encontrarlo en el código.
  if (process.env.DETALLE) for (const [html, where] of entry.html) console.log(`     · ${html}\n       (${where})`)
}

console.log(`\nReglas con fallas: ${found.size}`)
process.exit(found.size ? 1 : 0)
