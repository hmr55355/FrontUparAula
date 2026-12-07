---
name: verificar
description: "Verifica UparAula en un navegador real: tipos, lint, capturas de cada pantalla (vista Docente y Administrador) en celular y computador, en claro y en oscuro, cierre de sesión y accesibilidad WCAG 2.2 AA con axe-core. Úsala después de cambiar pantallas, estilos o flujos, antes de publicar, o cuando el usuario pida revisar, probar o verificar la app."
---

# Verificar UparAula

`tsc -b` y el build en verde no prueban que una pantalla funcione: esta skill la abre de verdad. Todo corre sobre una base SQLite desechable con `DemoDataSeeder`, en una carpeta temporal. **Nunca** toca la base MySQL `uparaula` (tiene datos reales) ni la carpeta `dist/` que se publica.

## Pasos

1. Sin navegador:

   ```bash
   npx tsc -b && npm run lint
   ```

   Si se tocó la API: `php artisan test` en `UparAulaBack`.

2. Prepara la base y la compilación de prueba (unos segundos):

   ```bash
   npm run e2e:preparar
   ```

3. Levanta los dos servidores **en segundo plano** (cada uno en su propia llamada con `run_in_background`). El puerto 5173 debe estar libre: es el único que la API acepta por CORS.

   ```bash
   npm run e2e:api   # API en :8000 sobre la base de prueba
   npm run e2e:web   # app en :5173 con las mismas cabeceras y CSP que el .htaccess
   ```

4. Corre las verificaciones:

   ```bash
   npm run e2e:capturas   # 84 capturas; falla si hay errores de consola o bloqueos de la CSP
   npm run e2e:sesion     # cerrar sesión borra lo local, conserva el tema y el token da 401
   npm run e2e:a11y       # lista las reglas de accesibilidad incumplidas
   ```

5. **Mira las capturas** con Read (están en la carpeta que imprime `e2e:capturas`). Como mínimo, la pantalla que cambió en celular claro, celular oscuro y computador claro. Un script en verde no detecta un texto cortado ni un elemento encima de otro.

6. Apaga los dos servidores con TaskStop.

## Accesibilidad

Desde el 2026-12-07, `e2e:a11y` da 0 reglas incumplidas en todas las pantallas, en claro y en oscuro. Cualquier falla nueva se corrige antes de publicar. Con `DETALLE=1 npm run e2e:a11y` se ve el HTML de cada elemento con falla.

Lo que más se repetía, para no volver a caer en ello:
- un `<Label>` sin `htmlFor` no nombra el campo: el `<select>` o `<Input>` necesita `id` (con `htmlFor`) o `aria-label`;
- un enlace que solo tiene ícono o foto necesita `aria-label`;
- el azul `primary` y el rojo `danger` sirven de fondo, pero como texto en oscuro se corrigen en `index.css`;
- los títulos de tarjeta son `h2`, bajo el `h1` de la página.

## Qué reportar

En español y sin jerga: qué se revisó, qué falló y qué se corrigió. Si algo falló y no se corrigió, dilo con el mensaje exacto.

## Mantenerla al día

- **Pantalla nueva:** agrégala a `SCREENS` en `tests/e2e/lib.mjs`, en la vista que le corresponde (`teacher` o `admin`).
- **Cuenta de prueba:** se entra con `hernis@uparaula.com` / `password` de `DemoDataSeeder`, que existe solo en la base de prueba.
- **Modo y vista:** el oscuro y la vista Docente/Administrador se fijan con `setPrefs()`, porque en UparAula son botones y no la preferencia del sistema.
- **Límite de peticiones:** el servidor de prueba usa `CACHE_STORE=array`, porque el recorrido supera las 300 peticiones por minuto que permite la API.
- **Flujo puntual:** escribe el script en `tests/e2e/` con `loginState()` y `watchErrors()` de `lib.mjs`, no en el scratchpad.
