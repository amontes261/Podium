// Routes that still redirect to /coming-soon. Shared by the global route
// middleware in app/middleware/coming-soon.global.ts and the site search index
// in server/utils/searchIndex.ts, so search never links to a redirect.
// Remove a path here when its page is ready to go live.
export const comingSoonRoutes: readonly string[] = [
  '/projects/watchdog',
  '/projects/podium',
  '/projects/crucible',
  '/projects/mqtt-heatpump-controllers',
  '/projects/group-matching',
  '/projects/battlebots',
  '/projects/dice-tracker',
  '/projects/symptom-match',
  '/projects/hass-pathways',
  '/projects/smartrider',
  '/projects/thunderbird/nextcloud',
  '/projects/thunderbird/immich',
  '/projects/thunderbird/gateway',
  '/projects/thunderbird/nginx',
  '/projects/thunderbird/onlyoffice',
  '/projects/thunderbird/pihole',
  '/projects/thunderbird/tailscale',
  '/projects/thunderbird/bentopdf',
  '/projects/thunderbird/bestbot',
  '/projects/thunderbird/cloudflared',
  '/projects/thunderbird/excalidraw',
  '/projects/thunderbird/fastapi',
  '/projects/thunderbird/grafana',
  '/projects/thunderbird/homepage',
  '/projects/thunderbird/kirocrew',
  '/projects/thunderbird/pairdrop',
  '/projects/thunderbird/postgres',
  '/projects/thunderbird/privatebin',
  '/projects/thunderbird/prometheus',
  '/projects/thunderbird/shlink',
  '/projects/thunderbird/sure',
  '/projects/thunderbird/uptimekuma',
  '/projects/thunderbird/vikunja',
]

// Paths are compared in one canonical form, so "/projects/watchdog/", "//projects/watchdog",
// "/projects/%77atchdog" and "/Projects/Watchdog" can't slip past the redirect.
function normalize(path: string): string {
  let p = path.split(/[?#]/)[0] ?? ''
  try {
    p = decodeURIComponent(p)
  } catch {
    // Malformed escapes: compare as-is
  }
  return p.replace(/\/{2,}/g, '/').replace(/(.)\/+$/, '$1').toLowerCase()
}

export const isComingSoon = (path: string) => comingSoonRoutes.includes(normalize(path))
