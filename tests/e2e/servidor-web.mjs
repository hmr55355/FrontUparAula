// Sirve la app compilada como lo hace Apache en producción: con las cabeceras de
// public/.htaccess (la CSP con la API local en connect-src) y todas las rutas a index.html.
// `vite preview` no aplica el .htaccess, así que no detectaría un bloqueo de la CSP.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'

const root = resolve(process.argv[2])
const htaccess = readFileSync(new URL('../../public/.htaccess', import.meta.url), 'utf8')
const csp = htaccess.match(/Content-Security-Policy "([^"]+)"/)[1].replace('https://uparaulaback.upartechnology.com', 'http://localhost:8000')
const permissions = htaccess.match(/Permissions-Policy "([^"]+)"/)?.[1]
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
}

createServer((request, response) => {
  let file = join(root, decodeURIComponent(request.url.split('?')[0]))
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html')

  response.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...(permissions ? { 'Permissions-Policy': permissions } : {}),
  })
  createReadStream(file).pipe(response)
}).listen(5173, () => console.log(`App de prueba en http://localhost:5173 (desde ${root})`))
