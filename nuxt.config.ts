// https://nuxt.com/docs/api/configuration/nuxt-config

// The deploy workflow sets DEPLOY_STAGE from the branch name. Local builds use alpha.
const STAGES = {
  alpha: { worker: 'podium-alpha', limiterNamespace: '1001' },
  beta: { worker: 'podium-beta', limiterNamespace: '1002' },
  prod: { worker: 'podium', limiterNamespace: '1003' }
} as const

const stageName = process.env.DEPLOY_STAGE || 'alpha'
if (!(stageName in STAGES)) throw new Error(`Unknown DEPLOY_STAGE "${stageName}"`)
const stage = STAGES[stageName as keyof typeof STAGES]

export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    devtools: { enabled: true },
    app: {
      head: {
        htmlAttrs: { lang: 'en' } // Tells screen readers which language to pronounce the page in
      }
    },
    modules: [
      './modules/resume-content', // Must stay before @nuxt/content: writes content/resume.md from public/resume.pdf
      '@nuxt/ui',
      '@nuxt/content',
      '@nuxt/image',
    ],
    css: [
      '~/assets/css/main.css',
      '~/assets/css/overrides.css',
      '~/assets/css/comments.css'
    ],

    // Values come from NUXT_* environment variables at runtime: .env in dev, Worker
    // variables/secrets in production. Example: turnstileSecretKey <- NUXT_TURNSTILE_SECRET_KEY.
    // Keep the defaults here empty: anything read from process.env in this file is
    // baked into the build output.
    runtimeConfig: {
      turnstileSecretKey: '', // NUXT_TURNSTILE_SECRET_KEY

      // Workers AI REST credentials. They are server-only and never sent to the browser.
      // Used for local dev. In production on Cloudflare the AI binding is used instead.
      // NUXT_CLOUDFLARE_ACCOUNT_ID, NUXT_CLOUDFLARE_AI_TOKEN
      cloudflareAccountId: '',
      cloudflareAiToken: '',

      catApiKey: '', // TheCatAPI key for the error page's GIF, used by server/api/cat.get.ts. NUXT_CAT_API_KEY

      // Root of the chat's signing keys in server/utils/chatSecret.ts. It needs at least
      // 32 characters, e.g. `openssl rand -base64 32`. NUXT_CHAT_SECRET
      chatSecret: '',

      // Workers AI model for /api/chat. Override per stage with NUXT_CHAT_MODEL.
      chatModel: '@cf/google/gemma-4-26b-a4b-it',

      public: {
        // Absolute base for link-preview URLs: og:url, og:image and canonical.
        // Override per stage with NUXT_PUBLIC_SITE_URL.
        siteUrl: 'https://alexmontes.net',

        // NUXT_PUBLIC_TURNSTILE_SITE_KEY. In dev, an unset key falls back to
        // Cloudflare's always-pass test key. See app/composables/useTurnstileSiteKey.ts.
        turnstileSiteKey: ''
      }

      // The Podium backend key, PODIUM_API_HEADER, is deliberately NOT in
      // runtimeConfig: server/utils/podiumApi.ts reads it at request time so it
      // can't be baked into the build. Comments and the contact form go through
      // server/api/podium/** and server/api/contact.post.ts.
    },

    routeRules: {
      // Security headers for every response. The Content-Security-Policy is set per
      // page in server/plugins/content-security-policy.ts, because it carries a nonce.
      '/**': {
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Referrer-Policy': 'strict-origin-when-cross-origin',

          // One year. No includeSubDomains, so other *.alexmontes.net hosts aren't affected.
          'Strict-Transport-Security': 'max-age=31536000',

          'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
        }
      },

      '/api/search-index': { prerender: true }, // Site search index: built once at build time into a static JSON file

      // security.txt lives at its RFC 9116 location. The legacy root path redirects there
      '/security.txt': { redirect: { to: '/.well-known/security.txt', statusCode: 301 } },

      // Short links. 302 so they can be pointed somewhere else later.
      '/linkedin': { redirect: { to: 'https://www.linkedin.com/in/amontes261/', statusCode: 302 } },
      '/resume': { redirect: { to: '/resume.pdf', statusCode: 302 } },

      // Moderation links look like /moderate/<id>#<token>. They render in the browser
      // only, because the token after '#' never reaches the server. They are kept out
      // of search results, caches and Referer headers.
      '/moderate/**': {
        ssr: false,
        headers: {
          'X-Robots-Tag': 'noindex, nofollow',
          'Referrer-Policy': 'no-referrer',
          'Cache-Control': 'no-store'
        }
      }
    },
    nitro: {
      preset: 'cloudflare_module',
      cloudflare: { // Cloudflare Workers Deployments
        deployConfig: true,
        nodeCompat: true,
        wrangler: {
          name: stage.worker,
          d1_databases: [ // Nuxt Content serves pages from this DB
            { binding: 'DB', database_name: `${stage.worker}-content`, database_id: process.env.D1_DATABASE_ID || '' }
          ],
          ai: { binding: 'AI' },

          // Nitro ships an older copy of Wrangler's config types that lacks ratelimits.
          // Wrangler itself supports it, and Nitro copies it into the config as is.
          // @ts-expect-error - Remove this once Nitro's types include ratelimits
          ratelimits: [ // Read by server/utils/rateLimit.ts. Cloudflare allows a period of 10 or 60 seconds
            { name: 'CHAT_LIMITER', namespace_id: stage.limiterNamespace, simple: { limit: 10, period: 60 } }
          ]
        }
      }
    },

    colorMode: {
      preference: 'dark',
      fallback: 'dark',
      classSuffix: ''
    },
    ui: {
      theme: {
        colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error']
      }
    },

    // Every icon ships with the site. Nothing is fetched from the Iconify API.
    // heroicons is bundled whole on the server. Icons from other sets are listed
    // one by one, so only those few end up in the bundle. The full sets are megabytes.
    // A missing icon fails instead of falling back to api.iconify.design, so add new
    // non-heroicons icons to the list below.
    icon: {
      serverBundle: { collections: ['heroicons'] },
      clientBundle: {
        icons: [
          // Contact page
          'mdi:linkedin',
          'mdi:github',
          'mdi:email',

          // Nuxt UI's built-in icons in the site search, from UModal & UCommandPalette
          'lucide:x',
          'lucide:search',
          'lucide:loader-circle',
          'lucide:arrow-left',
          'lucide:check',
          'lucide:chevron-right'
        ]
      },
      fallbackToApi: false
    },

    // Inter for non-Apple devices. Apple keeps SF Pro. See --font-sans in main.css.
    // Downloaded at build time and served from /_fonts, so visitors never hit Google.
    fonts: {
      families: [
        {
          name: 'Inter',
          provider: 'google',
          global: true,
          weights: [400, 500, 600, 700, 800],
          styles: ['normal', 'italic']
        }
      ]
    }
})