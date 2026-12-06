import { queryClient } from '@/lib/queryClient'
import { authApi } from '@/services/api/auth'
import { useActiveCourseStore } from '@/store/activeCourseStore'
import { useAuthStore } from '@/store/authStore'
import { useMonitorCourseStore } from '@/store/monitorCourseStore'
import { useShiftStore } from '@/store/shiftStore'
import { useViewModeStore } from '@/store/viewModeStore'

const THEME_KEY = 'uparaula-theme'

/**
 * Al cerrar sesión no queda nada del docente en el equipo: un celular o computador del colegio
 * lo usa más de una persona. Se borran las consultas en memoria, las respuestas que el service
 * worker guardó (tablero, notas, clase actual), el almacenamiento del navegador y el curso,
 * la jornada y la vista elegidos. El tema claro u oscuro es del equipo y se conserva.
 */
export async function wipeLocalData(): Promise<void> {
  queryClient.clear()

  // Lo que eligió la persona anterior (curso, jornada, vista) vuelve a su valor inicial.
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useActiveCourseStore.setState(useActiveCourseStore.getInitialState(), true)
  useMonitorCourseStore.setState(useMonitorCourseStore.getInitialState(), true)
  useShiftStore.setState(useShiftStore.getInitialState(), true)
  useViewModeStore.setState(useViewModeStore.getInitialState(), true)

  try {
    const theme = localStorage.getItem(THEME_KEY)
    localStorage.clear()
    if (theme) localStorage.setItem(THEME_KEY, theme)
    sessionStorage.clear()
  } catch {
    // Sin acceso al almacenamiento no hay nada guardado que borrar.
  }

  if ('caches' in window) {
    const names = await caches.keys()
    // Las de workbox-precache son la aplicación, sin datos de nadie.
    await Promise.all(names.filter((name) => name.startsWith('api-')).map((name) => caches.delete(name)))
  }
}

/** Cierra la sesión en el servidor (el token deja de servir) y luego en el equipo. */
export async function signOut(): Promise<void> {
  try {
    await authApi.logout()
  } catch {
    // Si el token ya no sirve, igual se borra todo lo local.
  }

  await wipeLocalData()
}
