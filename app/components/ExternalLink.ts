import { defineComponent, h } from 'vue'
import { NuxtLink } from '#components'
import { isExternalUrl } from '~/utils/links'

/**
 * Link renderer for Markdown content. External links open in a new tab with
 * rel="noopener noreferrer". Those are http(s):// and //host URLs, as checked by
 * isExternalUrl. Site links like "/about" render as <NuxtLink> so they navigate
 * client-side like hand-written NuxtLinks did. In-page #id links stay plain anchors.
 *
 * Written as a render-function component instead of an SFC on purpose: ContentRenderer
 * renders objects with an own `render` synchronously, so these anchors exist in the
 * DOM when ProjectDetail scans for in-page links on mount.
 */
export default defineComponent({
  name: 'ExternalLink',
  props: {
    href: { type: String, default: '' },
    target: { type: String, default: undefined },

    // Declared so the parser's default rel="nofollow" doesn't fall through and
    // override the rel computed below
    rel: { type: String, default: undefined }
  },
  render() {
    const isExternal = isExternalUrl(this.href)
    if (!isExternal && this.href.startsWith('/') && !this.target) {
      return h(NuxtLink, { to: this.href }, () => this.$slots.default?.())
    }
    const target = isExternal ? '_blank' : this.target
    const rel = target === '_blank' ? 'noopener noreferrer' : undefined
    return h('a', { href: this.href, target, rel }, this.$slots.default?.())
  }
})
