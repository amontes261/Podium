/**
 * HMAC-SHA256 signatures as base64url text, for the chat pass cookie in chatPass.ts
 * and the chat's answer signatures in chatAnswerSig.ts. Each caller puts its own
 * prefix and version in the message, so a signature made for one never passes as
 * the other.
 */

const encoder = new TextEncoder()

const importKey = (secret: string, usages: KeyUsage[]) =>
  crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usages)

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = ''
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array | null {
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    return Uint8Array.from(binary, c => c.charCodeAt(0))
  } catch {
    return null
  }
}

// The signature for `message`, base64url without padding.
export async function signHmac(secret: string, message: string): Promise<string> {
  const key = await importKey(secret, ['sign'])
  return toBase64Url(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
}

// True when the base64url `signature` is the signature for `message`. False for anything malformed.
export async function verifyHmac(secret: string, message: string, signature: string): Promise<boolean> {
  const bytes = fromBase64Url(signature)
  if (!bytes) return false
  try {
    const key = await importKey(secret, ['verify'])

    // crypto.subtle.verify compares in constant time
    return await crypto.subtle.verify('HMAC', key, bytes as BufferSource, encoder.encode(message))
  } catch {
    return false
  }
}
