/**
 * GET /api/cat -> { url } of a random cat GIF for the error page in app/error.vue.
 *
 * TheCatAPI wants a key on every request, and a key can't go to the browser, so the
 * call happens here with NUXT_CAT_API_KEY. The free plan allows 120 requests a minute
 * but only 10,000 a month, so one call fetches a batch of GIFs, which is then kept
 * for an hour and handed out at random. Each server instance makes a few dozen calls
 * a day at most, no matter how many error pages are shown.
 *
 * Only the URL comes from here. The browser still loads the GIF from TheCatAPI's CDN.
 */

const API_URL = 'https://api.thecatapi.com/v1/images/search?mime_types=gif&limit=100&order=RAND'
const REFRESH_MS = 60 * 60 * 1000

// After a failed call, wait this long before trying again. The last batch keeps being used.
const RETRY_MS = 5 * 60 * 1000

const TIMEOUT_MS = 5000

// Only TheCatAPI's own CDN, which the Content-Security-Policy allows for images
const CDN_URL_RE = /^https:\/\/cdn\d*\.thecatapi\.com\/[\w./-]+$/

let batch: string[] = []
let nextRefreshAt = 0
let refreshing: Promise<void> | null = null
let warnedNoKey = false

async function refresh(key: string): Promise<void> {
  try {
    const res = await fetch(API_URL, {
      headers: { 'x-api-key': key, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    })
    if (!res.ok) throw new Error(`TheCatAPI answered ${res.status}`)
    const data: unknown = await res.json()
    const urls = Array.isArray(data)
      ? data.map(item => (item as { url?: unknown })?.url).filter((url): url is string => typeof url === 'string' && CDN_URL_RE.test(url))
      : []
    if (!urls.length) throw new Error('TheCatAPI returned no usable GIFs')
    batch = urls
    nextRefreshAt = Date.now() + REFRESH_MS
  } catch (err) {
    console.error('[cat] refresh failed:', err instanceof Error ? err.message : 'unknown error')
    nextRefreshAt = Date.now() + RETRY_MS
  }
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const key = useRuntimeConfig(event).catApiKey
  if (!key) {
    if (!warnedNoKey) {
      warnedNoKey = true
      console.error('[cat] NUXT_CAT_API_KEY is not set')
    }
    throw createError({ statusCode: 503, message: 'No cat right now.' })
  }

  if (Date.now() >= nextRefreshAt) {
    // Requests that arrive while a refresh is running share it instead of starting their own
    refreshing ??= refresh(key).finally(() => { refreshing = null })
    await refreshing
  }

  if (!batch.length) throw createError({ statusCode: 503, message: 'No cat right now.' })
  return { url: batch[Math.floor(Math.random() * batch.length)] }
})
