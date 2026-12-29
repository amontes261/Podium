/**
 * Content-Security-Policy for every rendered page, with a fresh nonce per response.
 *
 * Scripts must come from this site, from Turnstile, or be one of the inline scripts
 * Nuxt itself writes into the page, such as the payload and color mode. Those get the
 * nonce here. An injected <script>, or a script from any other site, is blocked, so for
 * example, abug in the comment sanitizer can't run code. The other security headers
 * are static and live in routeRules in nuxt.config.ts.
 *
 * If a Cloudflare feature that injects scripts is turned on, such as Web Analytics or
 * Rocket Loader, add the hosts it needs here. Ref:
 * https://developers.cloudflare.com/fundamentals/reference/policies-compliances/content-security-policies/
 */

// Opening <script> tags that don't have a nonce yet
const SCRIPT_OPEN_RE = /<script(?![^>]*\snonce=)(?=[\s>])/g

function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
}

const buildPolicy = (nonce: string) => [
  "default-src 'self'",

  // 'wasm-unsafe-eval': Nuxt Content queries pages in the browser with SQLite compiled to WebAssembly
  `script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval' https://challenges.cloudflare.com`,

  "style-src 'self' 'unsafe-inline'", // Inline styles: Vue style bindings & Nuxt UI

  // TheCatAPI's CDN: the GIF on error pages. server/api/cat.get.ts picks the URL.
  "img-src 'self' data: blob: https://*.thecatapi.com",

  "font-src 'self' data:",
  "connect-src 'self'",
  'frame-src https://challenges.cloudflare.com', // Turnstile's widget is an iframe
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'", // No other site may put these pages in a frame, to prevent clickjacking
  'upgrade-insecure-requests'
].join('; ')

export default defineNitroPlugin((nitroApp) => {
  if (import.meta.dev) return

  nitroApp.hooks.hook('render:html', (html, { event }) => {
    const nonce = createNonce()
    const stamp = (chunks: string[]) => chunks.map(chunk => chunk.replace(SCRIPT_OPEN_RE, `<script nonce="${nonce}"`))

    // Only the parts Nuxt writes itself. The page body, html.body, is left alone, so
    // a script that somehow got into the content never receives the nonce.
    html.head = stamp(html.head)
    html.bodyPrepend = stamp(html.bodyPrepend)
    html.bodyAppend = stamp(html.bodyAppend)
    setResponseHeader(event, 'Content-Security-Policy', buildPolicy(nonce))
  })
})
