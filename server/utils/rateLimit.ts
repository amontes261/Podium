import type { H3Event } from 'h3'
import { getHeader, getRequestIP } from 'h3'
import { getCloudflareBinding, getCloudflareEnv } from './cloudflare'

/**
 * Per-visitor rate limit for the chat endpoint.
 *
 * - On Cloudflare: uses the Workers Rate Limiting binding named CHAT_LIMITER,
 *   set on the Worker in Cloudflare, e.g. 10 requests / 60 s. Counters live on
 *   Cloudflare's side and are shared by every isolate in a location.
 * - Elsewhere, such as local dev or a deploy without the binding: an in-memory
 *   sliding window. It only sees one process, so on Workers it is a weak
 *   backstop, not real protection. That is what the binding is for.
 */

interface RateLimitBinding {
  limit(opts: { key: string }): Promise<{ success: boolean }>
}

const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 10
const hits = new Map<string, number[]>()
let warnedNoBinding = false

export function getClientKey(event: H3Event): string {
  // In production every request reaches the Worker through Cloudflare, which sets
  // cf-connecting-ip itself, so a visitor can't forge it. The X-Forwarded-For / socket
  // fallback is client-controlled, so it's only used by the local dev server.
  const cloudflareIp = getHeader(event, 'cf-connecting-ip')
  if (cloudflareIp) return cloudflareIp
  return (import.meta.dev && getRequestIP(event, { xForwardedFor: true })) || 'unknown'
}

export async function checkRateLimit(event: H3Event, key: string): Promise<boolean> {
  const binding = getCloudflareBinding<RateLimitBinding>(event, 'CHAT_LIMITER', 'limit')
  if (binding) {
    const { success } = await binding.limit({ key: `chat:${key}` })
    return success
  }

  // Running on Cloudflare without the binding means only the weak per-isolate
  // limit below is in effect. Say so once per isolate instead of failing quietly.
  if (getCloudflareEnv(event) && !warnedNoBinding) {
    warnedNoBinding = true
    console.error('[chat] CHAT_LIMITER binding is missing; falling back to the in-memory rate limit')
  }

  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter(t => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)

  // Keep the map from growing forever on a long-running dev server
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some(t => now - t < WINDOW_MS)) hits.delete(k)
  }

  return true
}
