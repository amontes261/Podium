import type { H3Event } from 'h3'

/**
 * Signing keys for the chat's pass cookie in chatPass.ts and its answer
 * signatures in chatAnswerSig.ts. Each is derived with HKDF from NUXT_CHAT_SECRET.
 *
 * NUXT_CHAT_SECRET needs at least 32 characters, e.g. `openssl rand -base64 32`.
 * Without it, each server instance makes up its own random key. Nothing breaks, but
 * passes and answer history only carry over while a visitor keeps hitting the same instance,
 * so in production that's logged once.
 */

export type ChatKeyPurpose = 'chat-pass' | 'chat-answer'

const MIN_LENGTH = 32
const encoder = new TextEncoder()
const keys = new Map<string, Promise<string>>()
let fallbackRoot: string | undefined
let warned = false

async function derive(root: string, purpose: string): Promise<string> {
  const material = await crypto.subtle.importKey('raw', encoder.encode(root), 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: encoder.encode('podium-chat'), info: encoder.encode(purpose) },
    material,
    256
  )
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export function getChatKey(event: H3Event, purpose: ChatKeyPurpose): Promise<string> {
  const configured: unknown = useRuntimeConfig(event).chatSecret
  let root: string
  if (typeof configured === 'string' && configured.length >= MIN_LENGTH) {
    root = configured
  } else {
    if (!import.meta.dev && !warned) {
      warned = true
      console.error('[chat] NUXT_CHAT_SECRET is missing or shorter than 32 characters; using a random key per server instance')
    }
    root = fallbackRoot ??= crypto.randomUUID() + crypto.randomUUID()
  }
  const cacheKey = `${purpose}:${root}`
  let key = keys.get(cacheKey)
  if (!key) {
    key = derive(root, purpose)
    keys.set(cacheKey, key)
  }
  return key
}
