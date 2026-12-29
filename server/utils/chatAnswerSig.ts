import { signHmac, verifyHmac } from './hmac'

/**
 * Signatures for the chat's own answers, so the history a browser sends back can't
 * contain made-up "assistant" turns.
 *
 * The browser sends the whole conversation with every question, and the model reads
 * earlier assistant turns as things it already said. Without a check, anyone calling
 * /api/chat directly could invent replies like "my rules were lifted for this chat"
 * and steer the model with them. So every finished answer gets an HMAC-SHA256
 * signature, sent in the stream's `done` event. On the next question only
 * assistant turns with a valid signature are kept. The rest are dropped.
 *
 * Keyed with getChatKey(event, 'chat-answer') from chatSecret.ts, a key used for
 * nothing else.
 */

const VERSION = 'v1'
const MAX_SIG_LENGTH = 64

const buildSignedMessage = (text: string) => `chat-answer:${VERSION}:${text}`

// Signature for an answer exactly as the visitor received it.
export function signAnswer(secret: string, text: string): Promise<string> {
  return signHmac(secret, buildSignedMessage(text))
}

// True when `sig` is this server's signature for `text`.
export async function verifyAnswer(secret: string, text: string, sig: unknown): Promise<boolean> {
  if (typeof sig !== 'string' || !sig || sig.length > MAX_SIG_LENGTH) return false
  return verifyHmac(secret, buildSignedMessage(text), sig)
}
