import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      // Colecciones muy reusadas y poco cambiantes (cursos, institución actual,
      // etc.) no necesitan re-pedirse en cada montaje de componente.
      staleTime: 60_000,
    },
  },
})
