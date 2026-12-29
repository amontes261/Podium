# Welcome to my Podium

*Podium* is a personal portfolio built on [Nuxt 4](https://nuxt.com), deployed via [Cloudflare](https://workers.cloudflare.com), and served at [alexmontes.net](https://alexmontes.net). It includes project write-ups, my journey & skills, and more.

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | Nuxt 4, Vue 3, TypeScript |
| UI | Nuxt UI, Nuxt Image, Nuxt Fonts, Iconify |
| Content | Nuxt Content (Markdown & YAML) |
| Hosting | Cloudflare Workers, Workers AI, CF Turnstile |
| Backend | A separate FastAPI service for communications |

## Getting started

Requires Node.js 26.

```bash
npm install
npm run dev
```

The site runs at `http://localhost:3000`.

### Environment variables

Create a `.env` file in the project root:

| Variable | Used for |
| --- | --- |
| `NUXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare's Turnstile widget. |
| `NUXT_TURNSTILE_SECRET_KEY` | Verifies Turnstile on the chat |
| `NUXT_CHAT_SECRET` | Signs the chat's pass cookie & answers |
| `NUXT_CLOUDFLARE_ACCOUNT_ID` | Workers AI over REST |
| `NUXT_CLOUDFLARE_AI_TOKEN` | Workers AI over REST |
| `NUXT_CHAT_MODEL` | Optional: overrides the chat model |
| `NUXT_CAT_API_KEY` | [TheCatAPI](https://thecatapi.com) key for the error page's cat GIF(s) |
| `NUXT_PUBLIC_SITE_URL` | Optional: base URL for link previews |
| `PODIUM_API_ORIGIN` | The API's base URL |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server |
| `npm run build` | Builds for production |
| `npm run preview` | Serves the production build locally |
| `npm run generate` | Pre-renders a static version |

## Deployment

The site runs on Cloudflare Workers. In production the Worker needs:

- **Bindings:** `AI` (Workers AI), `CHAT_LIMITER` (rate limiting) and `DB` (D1, for Nuxt Content)
- **Env Vars:** `NUXT_PUBLIC_TURNSTILE_SITE_KEY`, `NUXT_TURNSTILE_SECRET_KEY`, `NUXT_CHAT_SECRET`, `NUXT_CAT_API_KEY` and `PODIUM_API_HEADER`

## Security

To report issues or vulnerabilities, please see [security.txt](https://alexmontes.net/.well-known/security.txt) for the most up-to-date security configuration.
