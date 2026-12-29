import type { Ref } from 'vue'

export interface TurnstileOptions {
  action?: string // Sent to Cloudflare and checked by the server when it cares which form a token is for

  // 'interaction-only' keeps the widget invisible unless Cloudflare needs a click
  appearance?: 'always' | 'execute' | 'interaction-only'

  theme?: 'auto' | 'light' | 'dark'

  // 'flexible' fills the container's width, at least 300px, instead of a fixed 300px box
  size?: 'normal' | 'flexible' | 'compact'

  toggleDisplay?: boolean // For containers that start hidden with style="display:none": show while the widget is up

  // Text of the Error a failed challenge rejects with. Gets Cloudflare's error code
  errorMessage?: (code?: string) => string
}

// Only covers loading Turnstile's script. Once the widget is on screen the visitor
// can take as long as an interactive challenge needs.
const LOAD_TIMEOUT_MS = 15_000

/**
 * Cloudflare Turnstile, solved when a form is sent rather than on page load. Also
 * adds Turnstile's api.js to the page. The fixed key keeps it to one script tag when
 * several components on a page use Turnstile.
 *
 *   const { getToken } = useTurnstile()
 *   const token = await getToken(containerRef, { size: 'flexible' })
 *
 * Each call renders a fresh widget into the container and removes it once it has a
 * token or fails, so a token is never reused. The server checks it.
 */
export function useTurnstile() {
  const sitekey = useTurnstileSiteKey()

  useHead({
    script: [
      { key: 'turnstile-api', src: 'https://challenges.cloudflare.com/turnstile/v0/api.js', async: true, defer: true }
    ]
  })

  function getToken(container: Ref<HTMLElement | null>, options: TurnstileOptions = {}): Promise<string> {
    return new Promise((resolve, reject) => {
      let widgetId: string | null = null
      let settled = false

      const finish = (settle: () => void) => {
        if (settled) return
        settled = true
        clearInterval(check)
        clearTimeout(loadTimeout)
        const ts = (window as any).turnstile
        if (ts && widgetId !== null) {
          const id = widgetId

          // Removing the widget from inside its own callback can break Turnstile, so wait a tick
          setTimeout(() => {
            try {
              ts.remove(id)
            } catch {
              // already gone
            }
          }, 0)
        }
        if (options.toggleDisplay && container.value) container.value.style.display = 'none'
        settle()
      }

      const check = setInterval(() => {
        const ts = (window as any).turnstile
        const el = container.value
        if (!ts || !el) return
        clearInterval(check)
        clearTimeout(loadTimeout)
        el.innerHTML = ''
        if (options.toggleDisplay) el.style.display = 'flex'
        widgetId = ts.render(el, {
          sitekey,
          theme: options.theme ?? 'auto',
          ...(options.size && { size: options.size }),
          ...(options.appearance && { appearance: options.appearance }),
          ...(options.action && { action: options.action }),
          callback: (token: string) => finish(() => resolve(token)),

          // Cloudflare passes an error code, e.g. 110200 = this hostname isn't
          // allowed for the sitekey, set under Turnstile > Hostname Management
          'error-callback': (code?: string) => {
            console.warn('[turnstile] widget error', code)
            finish(() => reject(new Error(options.errorMessage?.(code) ?? 'Turnstile failed')))
            return true // Handled here, so Turnstile doesn't also throw its own error
          }
        })
      }, 100)

      const loadTimeout = setTimeout(() => finish(() => reject(new Error('Turnstile timeout'))), LOAD_TIMEOUT_MS)
    })
  }

  return { getToken }
}
