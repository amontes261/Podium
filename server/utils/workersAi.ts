import type { H3Event } from 'h3'
import { getCloudflareBinding } from './cloudflare'

/**
 * Calls Workers AI from either environment with the same code:
 *
 * - Deployed on Cloudflare as alpha, beta or gamma: uses the `AI` binding on the
 *   Worker. Cloudflare authorizes it because the code already runs inside your
 *   account, so no API token exists in production at all.
 * - Anywhere else, such as local dev: falls back to the REST
 *   API with NUXT_CLOUDFLARE_ACCOUNT_ID + NUXT_CLOUDFLARE_AI_TOKEN from .env. Those
 *   are private runtimeConfig and never sent to the browser.
 *
 * Both paths return the model's raw Server-Sent Events stream when stream: true.
 */

export interface AiChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AiChatInput {
  messages: AiChatMessage[]
  max_tokens?: number
  max_completion_tokens?: number
  temperature?: number
  
  // Reasoning models (Gemma 4, Qwen 3, GLM...) think before answering unless told not to
  chat_template_kwargs?: { enable_thinking?: boolean }
}

// Thrown for failures the client should see as a clean status code.
export class AiUnavailableError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message)
  }
}

const REST_TIMEOUT_MS = 60_000

interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>
}

// Cloudflare's "daily free allocation used up" error, code 4006, and plain
// overload both mean "try again later" to a visitor, not "the site is broken".
function isCapacityError(text: string) {
  return /4006|neuron|daily|capacity|rate limit|429/i.test(text)
}

export async function streamChat(event: H3Event, model: string, input: AiChatInput): Promise<ReadableStream<Uint8Array>> {
  const body = { ...input, stream: true }

  const binding = getCloudflareBinding<AiBinding>(event, 'AI', 'run')
  if (binding) {
    try {
      const result = await binding.run(model, body)
      if (result instanceof ReadableStream) return result
      throw new Error('Workers AI binding did not return a stream')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[chat] Workers AI binding error:', msg)
      throw isCapacityError(msg)
        ? new AiUnavailableError('The assistant is out of capacity for today. Try again tomorrow.', 503)
        : new AiUnavailableError('The assistant is unavailable right now.', 502)
    }
  }

  const config = useRuntimeConfig(event)
  if (!config.cloudflareAccountId || !config.cloudflareAiToken) {
    throw new AiUnavailableError('The assistant is not configured on this server.', 503)
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(config.cloudflareAccountId)}/ai/run/${model}`
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.cloudflareAiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REST_TIMEOUT_MS) // Covers the whole streamed answer, which is capped at 450 tokens
    })
  } catch (err) {
    console.error('[chat] Workers AI REST request failed:', err instanceof Error ? err.name : 'unknown error')
    throw new AiUnavailableError('The assistant is unavailable right now.', 502)
  }

  if (!res.ok || !res.body) {
    // Log Cloudflare's error body server-side only. It never goes to the browser
    const text = await res.text().catch(() => '')
    console.error(`[chat] Workers AI REST error ${res.status}:`, text.slice(0, 500))
    throw res.status === 429 || isCapacityError(text)
      ? new AiUnavailableError('The assistant is out of capacity for today. Try again tomorrow.', 503)
      : new AiUnavailableError('The assistant is unavailable right now.', 502)
  }
  return res.body
}
