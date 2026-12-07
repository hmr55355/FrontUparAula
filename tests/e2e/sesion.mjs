// Cerrar sesión no deja nada en el equipo y el token deja de servir (lección de UparHogar,
// 2026-12-06). Un equipo del colegio lo usan varios docentes.
import { API, BASE, launch, loginState } from './lib.mjs'

const browser = await launch()
const state = await loginState(browser)
const context = await browser.newContext({ storageState: state })
const page = await context.newPage()

await page.goto(BASE + '/dashboard')
await page.waitForLoadState('networkidle')
const token = await page.evaluate(() => JSON.parse(localStorage.getItem('uparaula-auth') ?? '{}').state?.token)
await page.evaluate(async () => {
  localStorage.setItem('uparaula-theme', JSON.stringify({ state: { isDark: true }, version: 0 }))
  // Lo que el service worker guarda de las notas.
  const cache = await caches.open('api-grades')
  await cache.put('/api/grades?prueba=1', new Response('{"notas":1}'))
})

await page.getByRole('button', { name: 'Cerrar sesión' }).first().click()
await page.waitForURL('**/login', { timeout: 15000 })
await page.waitForTimeout(500)

const after = await page.evaluate(async () => ({ caches: await caches.keys(), keys: Object.keys(localStorage) }))
const me = await context.request.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
await browser.close()

const problems = []
if (after.caches.some((name) => name.startsWith('api-'))) problems.push(`quedaron cachés de la API: ${after.caches.join(', ')}`)
if (after.keys.some((key) => key !== 'uparaula-theme')) problems.push(`quedó en localStorage: ${after.keys.join(', ')}`)
if (!after.keys.includes('uparaula-theme')) problems.push('se borró el tema, que es del equipo')
if (me.status() !== 401) problems.push(`el token viejo sigue sirviendo (${me.status()})`)

if (problems.length) {
  console.log('FALLAS:\n' + problems.join('\n'))
  process.exit(1)
}

console.log('Cerrar sesión borra lo local, conserva el tema y el token viejo da 401.')
