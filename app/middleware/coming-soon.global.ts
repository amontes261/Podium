// Imported explicitly: auto-imports from shared/ are
// only registered when the dev server starts.
import { isComingSoon } from '#shared/utils/comingSoon'

export default defineNuxtRouteMiddleware((to) => {
  if (to.path !== '/coming-soon' && isComingSoon(to.path)) {
    return navigateTo('/coming-soon')
  }
})
