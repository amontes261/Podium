// Cloudflare's server-side validation guide says real Turnstile tokens are at most
// 2048 characters, so anything longer is refused before it goes anywhere.
export const TURNSTILE_TOKEN_MAX_CHARS = 2048
