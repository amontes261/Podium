import type { PodiumResponse } from '../utils/podiumApi'
import { readJsonObject } from '../utils/podiumApi'
import { TURNSTILE_TOKEN_MAX_CHARS } from '../utils/turnstile'
import { CONTACT_LIMITS } from '#shared/types/contact'

// The form's limits in CONTACT_LIMITS are the backend's too, so oversized fields
// are refused here instead of making the round trip.
const MAX_TIMEZONE_CHARS = 64

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max

// The backend's own message, when it sent one: {"error": "..."} or FastAPI's {"detail": "..."}
function getBackendMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined
  const { error, detail } = data as { error?: unknown, detail?: unknown }
  const message = typeof error === 'string' ? error : typeof detail === 'string' ? detail : undefined
  return message?.slice(0, 300)
}

// The contact form reaches the backend only through here. This route does NOT check
// Turnstile: it forwards the visitor's token and the backend verifies it. A Turnstile
// token is valid for exactly one verification, so checking it here as well would make
// the backend's check fail every time. callPodium attaches the server-only key and
// the visitor's IP.
export default defineEventHandler(async (event) => {
  const body = await readJsonObject(event)
  if (!body) {
    throw createError({ statusCode: 400, message: 'Invalid request.' })
  }

  const { firstName, lastName, email, message, turnstileToken, timezone } = body

  if (!isText(firstName, CONTACT_LIMITS.nameChars) || !isText(lastName, CONTACT_LIMITS.nameChars)) {
    throw createError({ statusCode: 400, message: `First and last name are required (up to ${CONTACT_LIMITS.nameChars} characters).` })
  }
  if (!isText(email, CONTACT_LIMITS.emailChars)) {
    throw createError({ statusCode: 400, message: 'A valid email is required.' })
  }
  if (!isText(message, CONTACT_LIMITS.messageChars)) {
    throw createError({ statusCode: 400, message: `A message is required (up to ${CONTACT_LIMITS.messageChars} characters).` })
  }
  if (turnstileToken !== undefined && !isText(turnstileToken, TURNSTILE_TOKEN_MAX_CHARS)) {
    throw createError({ statusCode: 400, message: 'Verification failed. Refresh the page and try again.' })
  }
  const zone = isText(timezone, MAX_TIMEZONE_CHARS) ? timezone : undefined

  let result: PodiumResponse
  try {
    result = await callPodium(event, 'contact', {
      method: 'POST',
      body: JSON.stringify({ firstName, lastName, email, message, turnstileToken, timezone: zone })
    })
  } catch (err) {
    // callPodium already logged it. Keep its 502/503 instead of flattening to 500
    const statusCode = (err as { statusCode?: number })?.statusCode
    throw createError({
      statusCode: statusCode === 502 || statusCode === 503 ? statusCode : 500,
      message: 'Failed to submit message. Try again later.'
    })
  }

  if (result.status === 403) {
    throw createError({ statusCode: 403, message: 'Verification failed.' })
  }
  if (result.status === 429) {
    throw createError({ statusCode: 429, message: 'Too many messages. Try again in a minute.' })
  }
  if (result.status >= 400 && result.status < 500) {
    // Validation errors and the like: pass the backend's reason through
    throw createError({ statusCode: result.status, message: getBackendMessage(result.data) ?? 'Failed to submit message.' })
  }
  if (result.status < 200 || result.status >= 300) {
    console.error(`[contact] backend answered ${result.status}`)
    throw createError({ statusCode: 502, message: 'Failed to submit message. Try again later.' })
  }

  return { success: true, data: result.data }
})
