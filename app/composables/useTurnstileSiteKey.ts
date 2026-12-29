// Cloudflare's documented test key: every challenge passes.
const TEST_SITE_KEY = '1x00000000000000000000AA'

/**
 * The Turnstile site key, from NUXT_PUBLIC_TURNSTILE_SITE_KEY. In dev an unset key falls
 * back to the test key. In production an unset key is logged and left empty, so the
 * widget fails visibly instead of quietly running in always-pass mode.
 */
export function useTurnstileSiteKey(): string {
  const key = useRuntimeConfig().public.turnstileSiteKey
  if (key) return key
  if (import.meta.dev) return TEST_SITE_KEY
  if (import.meta.client) console.error('[turnstile] NUXT_PUBLIC_TURNSTILE_SITE_KEY is not set')
  return ''
}
