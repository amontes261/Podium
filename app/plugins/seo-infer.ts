import { InferSeoMetaPlugin } from '@unhead/vue/plugins'

/**
 * Link previews in iMessage, Discord, Slack and similar apps read og:title &
 * og:description. This fills both from each page's own <title> and description, so
 * pages only set those once. Site-wide defaults for the image, site name and URL are
 * in app.vue.
 * twitter:card is set in app.vue instead of being inferred
 */
export default defineNuxtPlugin(() => {
  injectHead().use(InferSeoMetaPlugin({ twitterCard: false }))
})
