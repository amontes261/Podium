// GET /api/search-index -> SearchChunk[] for the navbar search popup.
// Prerendered to a static JSON file at build time through routeRules in
// nuxt.config.ts, so production serves it without running any server code.
export default defineEventHandler(event => buildSearchIndex(event))
