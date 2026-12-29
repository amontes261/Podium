import { Marked, type Tokens } from 'marked'

/**
 * Markdown renderer for visitor-written comments. Its output is safe for v-html.
 *
 * marked does not sanitize anything: raw HTML in the source is passed straight
 * through, and link and image URLs are emitted exactly as written
 *
 * Backend should reject most of this when a comment is submitted anyway, this
 * is the layer that guarantees it
 */

const ESCAPES: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, c => ESCAPES[c]!)
}

const ALLOWED_SCHEMES = new Set(['http', 'https', 'mailto'])

// A web address written without its scheme: "www.example.com", "example.com/page",
// "sub.example.org:8080?q=1". Needs a dotted host that ends in a letters-only TLD.
const SCHEMELESS_HOST = /^(?:www\.[a-z0-9-]+(?:\.[a-z0-9-]+)*|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})(?::\d+)?(?:[/?#]|$)/i

// The URL to put in an href, or null when it must not become a link.
export function sanitizeHref(href: string | null | undefined): string | null {
  if (!href) return null

  // Browsers drop ASCII whitespace and control characters from a URL before
  // reading its scheme, so "java\tscript:" still means javascript:.
  const normalized = href.replace(/[\u0000-\u0020\u007f]/g, '')

  if (!normalized) return null
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(normalized)
  if (scheme && !ALLOWED_SCHEMES.has(scheme[1]!.toLowerCase())) return null

  // "[link](www.google.com)" has no scheme, so a browser would treat it as a path
  // relative to the current page, giving /projects/thunderbird/www.google.com.
  // Commenters mean the website, so give it https://. Paths like "/x", "./x" and
  // "../x", "#frag" and "?query" never match, so same-site links keep working.
  if (!scheme && SCHEMELESS_HOST.test(normalized)) return `https://${normalized}`
  return normalized
}

function buildAnchor(url: string, title: string | null | undefined, inner: string): string {
  const titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
  return `<a href="${escapeHtml(url)}"${titleAttr} target="_blank" rel="noopener noreferrer nofollow ugc">${inner}</a>`
}

const commentMarked = new Marked()

commentMarked.use({
  renderer: {
    html({ text, block }: Tokens.HTML | Tokens.Tag) {
      const shown = escapeHtml(text)
      return block ? `<p>${shown.trim()}</p>\n` : shown
    },
    link({ href, title, tokens }: Tokens.Link) {
      const inner = this.parser.parseInline(tokens)
      const url = sanitizeHref(href)
      return url === null ? inner : buildAnchor(url, title, inner)
    },
    image({ href, title, text }: Tokens.Image) {
      const label = escapeHtml(text || 'image')
      const url = sanitizeHref(href)
      return url === null ? label : buildAnchor(url, title, label)
    }
  }
})

// Render a comment's Markdown to HTML that is safe to insert with v-html.
export function renderCommentMarkdown(src: string): string {
  return commentMarked.parse(src, { async: false }) as string
}
