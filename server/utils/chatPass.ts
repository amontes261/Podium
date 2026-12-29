import type { H3Event } from 'h3'
import { deleteCookie, getCookie, getRequestProtocol, setCookie } from 'h3'
import { CHAT_PASS_SECONDS } from '#shared/types/chat'
import { signHmac, verifyHmac } from './hmac'

/**
 * A short-lived "passed Turnstile" cookie for the chat endpoint, so a visitor is
 * challenged once per CHAT_PASS_SECONDS instead of on every question.
 *
 * The cookie holds an expiry time and an HMAC-SHA256 signature over that expiry
 * and the visitor's IP address, keyed with getChatKey(event, 'chat-pass') from
 * chatSecret.ts, so nothing is stored on the server. It is HttpOnly, so page
 * scripts can't read or forge it, and bound to the IP it was issued to, so
 * copying it to another machine doesn't work. A visitor whose address changes, say
 * from Wi-Fi to mobile, is simply challenged again.
 *
 * It only skips the Turnstile check. The per-visitor rate limit in
 * rateLimit.ts still applies to every question, so one solved challenge buys at
 * most the rate limit's worth of questions until the pass expires.
 */

const COOKIE = 'chat_pass'
const VERSION = 'v1'
const COOKIE_PATH = '/api/chat'

const buildSignedMessage = (expires: number, ip: string) => `chat-pass:${VERSION}:${expires}:${ip}`

// Used both to set and to expire the cookie: the browser only replaces a cookie
// whose attributes match the ones it was set with, especially the path.
const getCookieOptions = (event: H3Event) => ({
  httpOnly: true,

  // Plain http only in local dev. A Secure cookie would never be stored there
  secure: getRequestProtocol(event, { xForwardedProto: true }) === 'https',

  sameSite: 'lax' as const,
  path: COOKIE_PATH
})

// Set the pass cookie on the response, after Turnstile has just succeeded.
export async function issueChatPass(event: H3Event, secret: string, ip: string): Promise<void> {
  const expires = Math.floor(Date.now() / 1000) + CHAT_PASS_SECONDS
  const signature = await signHmac(secret, buildSignedMessage(expires, ip))
  setCookie(event, COOKIE, `${VERSION}.${expires}.${signature}`, {
    ...getCookieOptions(event),
    maxAge: CHAT_PASS_SECONDS
  })
}

/**
 * Expire the pass cookie. The cookie is HttpOnly, so only the server can remove it.
 * The privacy page's "clear stored data" button calls this.
 */
export function clearChatPass(event: H3Event): void {
  deleteCookie(event, COOKIE, getCookieOptions(event))
}

// True when the request carries an unexpired pass that was issued to this IP.
export async function hasChatPass(event: H3Event, secret: string, ip: string): Promise<boolean> {
  const raw = getCookie(event, COOKIE)
  if (!raw) return false

  const parts = raw.split('.')
  if (parts.length !== 3 || parts[0] !== VERSION) return false
  const expires = Number(parts[1])
  const now = Math.floor(Date.now() / 1000)

  // An expiry further out than we ever issue is not ours
  if (!Number.isInteger(expires) || expires <= now || expires > now + CHAT_PASS_SECONDS + 60) return false

  return verifyHmac(secret, buildSignedMessage(expires, ip), parts[2]!)
}
