// GET /health -> { "status": "pass" }
// A health check for uptime monitors: if this answers, the site is up. It touches no
// backend, database or API, so it only says the Nuxt server itself is running.
// Add more fields to the object as needed.
export default defineEventHandler((event) => {
  // Always a fresh answer, never a copy cached by the browser or Cloudflare
  setResponseHeader(event, 'Cache-Control', 'no-store')

  return { status: 'pass' }
})
