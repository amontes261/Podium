import type { H3Event } from 'h3'
import { getCloudflareEnv } from './cloudflare'

/**
 * Server-side client for the Podium API.
 *
 * The visitor's IP goes along in X-Podium-Client-IP, because the backend
 * otherwise only sees the Worker's address. The backend trusts that header only
 * on requests carrying a valid key.
 */

const PODIUM_KEY_HEADER = 'X-Podium-Key'
const PODIUM_CLIENT_IP_HEADER = 'X-Podium-Client-IP'

const MAX_BODY_BYTES = 64 * 1024
const UPSTREAM_TIMEOUT_MS = 10_000
const MAX_AUTHOR_TOKEN_LENGTH = 100

// Visitor request headers passed through to the backend, with length caps
// matching the backend's request_metadata in src/validation.py.
const FORWARDED_VISITOR_HEADERS: Array<[string, number]> = [
  ['user-agent', 512],
  ['referer', 1024],
  ['accept-language', 256]
]

function readSetting(event: H3Event, name: string): string | undefined {
  const fromCloudflare = getCloudflareEnv(event)?.[name]
  const value = typeof fromCloudflare === 'string' ? fromCloudflare : process.env[name]
  return value?.trim() || undefined
}

function getPodiumKey(event: H3Event): string | undefined {
  return readSetting(event, 'PODIUM_API_HEADER')
}

function getPodiumOrigin(event: H3Event): string | undefined {
  return readSetting(event, 'PODIUM_API_ORIGIN')?.replace(/\/+$/, '')
}

// The visitor's IP: CF-Connecting-IP on Cloudflare, the dev proxy's view locally.
function getVisitorIp(event: H3Event): string | undefined {
  const ip = getClientKey(event)
  return ip && ip !== 'unknown' ? ip : undefined
}

/**
 * Read the request body as text, refusing anything over `maxBytes`. The declared
 * Content-Length is checked first because it's cheap. The actual size is checked
 * next, because a chunked request has no Content-Length. Returns undefined for an
 * empty body.
 */
export async function readCappedBody(event: H3Event, maxBytes = MAX_BODY_BYTES): Promise<string | undefined> {
  const declared = Number(getRequestHeader(event, 'content-length') || 0)
  if (declared > maxBytes) {
    throw createError({ statusCode: 413, data: { error: 'Request too large.' } })
  }
  const raw = await readRawBody(event, 'utf8')
  if (!raw) return undefined
  if (new TextEncoder().encode(raw).length > maxBytes) {
    throw createError({ statusCode: 413, data: { error: 'Request too large.' } })
  }
  return raw
}

/**
 * Read a JSON object body, size-capped like readCappedBody. An empty body reads as
 * {}. Returns undefined when the body isn't valid JSON or isn't an object, so each
 * route answers that with its own error.
 */
export async function readJsonObject(event: H3Event, maxBytes = MAX_BODY_BYTES): Promise<Record<string, unknown> | undefined> {
  const raw = await readCappedBody(event, maxBytes)
  if (!raw) return {}
  try {
    const body: unknown = JSON.parse(raw)
    return body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : undefined
  } catch {
    return undefined
  }
}

export interface PodiumResponse {
  status: number
  data: unknown
}

/**
 * Call `/podium/<path>` on the backend with the key and visitor IP attached.
 * Upstream statuses and JSON bodies come back unchanged, so the backend's
 * {"error": "..."} messages still reach the visitor. Errors from this function
 * never include the key, the backend URL or the upstream error text.
 */
export async function callPodium(
  event: H3Event,
  path: string,
  opts: { method?: string; body?: string; authorToken?: string } = {}
): Promise<PodiumResponse> {
  const key = getPodiumKey(event)
  const origin = getPodiumOrigin(event)
  if (!key || !origin) {
    console.error(`[podium] ${key ? 'PODIUM_API_ORIGIN' : 'PODIUM_API_HEADER'} is not set, so the API can't be called`)
    throw createError({ statusCode: 503, data: { error: 'Comments are unavailable right now.' } })
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    [PODIUM_KEY_HEADER]: key
  }
  const ip = getVisitorIp(event)
  if (ip) headers[PODIUM_CLIENT_IP_HEADER] = ip

  // The backend stores these for moderation context. Without forwarding them it
  // would record this server's own fetch details instead of the visitor's.
  for (const [name, max] of FORWARDED_VISITOR_HEADERS) {
    const value = getRequestHeader(event, name)
    if (value) headers[name] = value.slice(0, max)
  }

  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (opts.authorToken && opts.authorToken.length <= MAX_AUTHOR_TOKEN_LENGTH) {
    headers['X-Author-Token'] = opts.authorToken
  }

  let res: Response
  let text: string
  try {
    res = await fetch(`${origin}/podium/${path}`, {
      method: opts.method || 'GET',
      headers,
      body: opts.body,
      redirect: 'manual', // Never follow a redirect: it would carry the key to wherever it points.
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    })
    text = await res.text() // Inside the try: the timeout also aborts a body that arrives too slowly
  } catch (err) {
    console.error('[podium] backend request failed:', err instanceof Error ? err.name : 'unknown error')
    throw createError({ statusCode: 502, data: { error: 'Comments are unavailable right now. Try again later.' } })
  }

  if (res.status >= 300 && res.status < 400) {
    console.error(`[podium] backend answered ${res.status} redirect for /podium/${path}`)
    throw createError({ statusCode: 502, data: { error: 'Comments are unavailable right now. Try again later.' } })
  }

  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      console.error(`[podium] backend answered ${res.status} with a non-JSON body`)
      throw createError({ statusCode: 502, data: { error: 'Comments are unavailable right now. Try again later.' } })
    }
  }
  return { status: res.status, data }
}
