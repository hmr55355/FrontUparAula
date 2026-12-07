// Lo que comparten las verificaciones en navegador: entrar con el docente de demostración
// y la lista de pantallas. Usa el Chrome instalado, sin descargar navegadores.
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

export const BASE = 'http://localhost:5173'
export const API = 'http://localhost:8000/api'
export const DIR = process.env.E2E_DIR ?? join(process.env.TMPDIR ?? tmpdir(), 'uparaula-e2e')

/**
 * Pantallas que se revisan siempre, por vista: el menú y los guardas de ruta cambian según
 * la vista (Docente o Administrador). La planilla se agrega sola a la del docente.
 * Agregar aquí cada pantalla nueva.
 */
export const SCREENS = {
  teacher: [
    ['inicio', '/dashboard'],
    ['mis-cursos', '/my-courses'],
    ['horario', '/schedule'],
    ['asistencia', '/attendance'],
    ['participacion', '/participations'],
    ['comportamiento', '/behavior'],
    ['citaciones', '/citations'],
    ['observaciones', '/observations'],
    ['tareas', '/homeworks'],
    ['planeacion', '/plans'],
    ['pagos', '/copies'],
    ['monitores', '/monitors'],
    ['prestamos', '/loans'],
    ['perfil', '/profile'],
  ],
  admin: [
    ['admin-inicio', '/dashboard'],
    ['admin-estudiantes', '/students'],
    ['admin-direccion', '/group-direction'],
    ['admin-reportes', '/reports'],
    ['admin-institucion', '/institution/settings'],
    ['admin-configuracion', '/settings'],
  ],
}

export const VIEWPORTS = { celular: { width: 390, height: 844 }, computador: { width: 1440, height: 900 } }

export function outDir(name) {
  const dir = join(DIR, name)
  mkdirSync(dir, { recursive: true })
  return dir
}

export async function launch() {
  return chromium.launch({ channel: 'chrome' })
}

/** Entra una sola vez (docente admin de DemoDataSeeder) y devuelve la sesión para otros contextos. */
export async function loginState(browser, email = 'hernis@uparaula.com') {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(BASE + '/login')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill('password')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await page.waitForURL(/dashboard/, { timeout: 60000 })
  const state = await context.storageState()
  await context.close()

  return state
}

/** La planilla del primer curso, tal como la abre el docente desde "Mis cursos". */
export async function gradeSheetPath(page) {
  await page.goto(BASE + '/my-courses')
  const link = page.locator('a[href^="/grades/"]').first()
  await link.waitFor({ timeout: 15000 })

  return link.getAttribute('href')
}

/**
 * El modo oscuro de UparAula es un botón (themeStore), no la preferencia del sistema, y la
 * vista Docente/Administrador también se guarda en el navegador.
 */
export async function setPrefs(context, { dark = false, view = 'teacher' } = {}) {
  await context.addInitScript(
    ({ isDark, viewMode }) => {
      localStorage.setItem('uparaula-theme', JSON.stringify({ state: { isDark }, version: 0 }))
      localStorage.setItem('uparaula-view-mode', JSON.stringify({ state: { viewMode }, version: 0 }))
    },
    { isDark: dark, viewMode: view },
  )
}

/** Las pantallas de una vista, con la planilla del primer curso en la del docente. */
export async function screensFor(page, view) {
  return view === 'teacher' ? [...SCREENS.teacher, ['planilla', await gradeSheetPath(page)]] : SCREENS.admin
}

/** Errores de consola, de página y bloqueos de la CSP: cualquiera hace fallar la verificación. */
export function watchErrors(page, label, sink) {
  page.on('console', (message) => {
    if (message.type() === 'error' || /Content Security Policy|Refused to/.test(message.text())) sink.push(`${label}: ${message.text()}`)
  })
  page.on('pageerror', (error) => sink.push(`${label}: ${error.message}`))
}
