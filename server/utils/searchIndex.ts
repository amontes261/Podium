import type { H3Event } from 'h3'
import { queryCollection } from '@nuxt/content/server'
import type { SearchChunk } from '#shared/types/search'
import { isComingSoon } from '#shared/utils/comingSoon'

/**
 * Builds the site-wide search index: every page split into heading-level chunks,
 * plus About-page skills / journey entries and the generated resume text.
 *
 * Nuxt Content's own queryCollectionSearchSections() only looks at top-level
 * headings, but our headings sit inside ::section / ::view-only blocks, so it
 * would return each page as one giant chunk. This walks the whole tree instead.
 *
 * Shared by /api/search-index for the search popup and by the chat's retrieval in
 * chatRetrieval.ts.
 */

// Minimark node: a text string, or [tag, props, ...children]
type MNode = string | [string, Record<string, unknown>, ...MNode[]]

const HEADING = /^h([2-4])$/

// Tags whose text should never be indexed. inline-image is NOT here: it wraps
// the paragraphs that sit beside its picture. Image props are never walked.
const IGNORED_TAGS = new Set(['style', 'script'])

// Block-level tags: add a space at their edges so words don't run together
const BLOCK_TAGS = new Set([
  'p', 'li', 'ul', 'ol', 'blockquote', 'pre', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
  'div', 'section', 'view-only', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'br', 'hr'
])

const clean = (s: string) => s.replace(/\s+/g, ' ').trim()

function extractText(node: MNode): string {
  if (typeof node === 'string') return node
  if (!Array.isArray(node)) return ''
  const [tag, , ...children] = node
  if (IGNORED_TAGS.has(tag)) return ''
  const inner = children.map(extractText).join('')
  return BLOCK_TAGS.has(tag) ? ` ${inner} ` : inner
}

function getBodyNodes(body: unknown): MNode[] {
  const b = body as { type?: string, value?: MNode[] } | undefined
  return b?.type === 'minimark' && Array.isArray(b.value) ? b.value : []
}

interface SplitOptions {
  path: string // Base route for anchors, e.g. "/projects/thunderbird"
  title: string
  lead?: string // Text placed before the page's own pre-heading text, such as a subtitle or description
  kind: 'page' | 'resume'
  link?: string // Override link target for every chunk, e.g. the resume links to the PDF
}

function splitDocument(body: unknown, opts: SplitOptions): SearchChunk[] {
  const external = !!opts.link
  const sectionKind = opts.kind === 'resume' ? 'resume' : 'section'
  const page: SearchChunk = {
    id: opts.path,
    to: opts.link ?? opts.path,
    external,
    kind: opts.kind,
    title: opts.title,
    breadcrumb: [],
    content: opts.lead ?? ''
  }
  const chunks: SearchChunk[] = [page]
  const trail: { level: number, title: string }[] = []
  let current = page

  const walk = (node: MNode) => {
    if (typeof node === 'string') {
      current.content += node
      return
    }
    if (!Array.isArray(node)) return
    const [tag, props, ...children] = node
    if (IGNORED_TAGS.has(tag)) return

    const heading = HEADING.exec(tag)
    if (heading) {
      const level = Number(heading[1])
      const title = clean(children.map(extractText).join(''))
      while (trail.length && trail[trail.length - 1]!.level >= level) trail.pop()
      const anchor = typeof props?.id === 'string' ? props.id : ''
      current = {
        id: `${opts.path}#${anchor || title}`,
        to: opts.link ?? (anchor ? `${opts.path}#${anchor}` : opts.path),
        external,
        kind: sectionKind,
        title,
        breadcrumb: [opts.title, ...trail.map(t => t.title)],
        content: ''
      }
      chunks.push(current)
      trail.push({ level, title })
      return
    }

    const block = BLOCK_TAGS.has(tag)
    if (block) current.content += ' '
    children.forEach(walk)
    if (block) current.content += ' '
  }

  getBodyNodes(body).forEach(walk)
  for (const c of chunks) c.content = clean(c.content)
  return chunks
}

// Pages with no Markdown behind them, so they get a hand-written entry
const STATIC_PAGES: SearchChunk[] = [
  { id: '/', to: '/', kind: 'page', title: 'Home', breadcrumb: [], content: 'Alex Montes, software engineer. Home page.' },
  { id: '/projects', to: '/projects', kind: 'page', title: 'Projects', breadcrumb: [], content: 'All projects, homelab builds and write-ups.' },
  { id: '/contact', to: '/contact', kind: 'page', title: 'Contact', breadcrumb: [], content: 'Get in touch. Send Alex a message.' }
]

const TIER_LABELS = { proficient: 'Proficient', intermediate: 'Intermediate', familiar: 'Familiar' } as const

const stripHtml = (s: string) => s.replace(/<[^>]*>/g, '')

export async function buildSearchIndex(event: H3Event): Promise<SearchChunk[]> {
  const [projects, about, skills, journey, resume] = await Promise.all([
    queryCollection(event, 'projects').all(),
    queryCollection(event, 'about').first(),
    queryCollection(event, 'skills').first(),
    queryCollection(event, 'journey').first(),
    queryCollection(event, 'resume').first()
  ])

  const chunks: SearchChunk[] = [...STATIC_PAGES]

  if (about) {
    chunks.push(...splitDocument(about.body, { path: '/about', title: 'About', kind: 'page' }))
  }

  for (const doc of projects) {
    if (isComingSoon(doc.path)) continue
    chunks.push(...splitDocument(doc.body, {
      path: doc.path,
      title: doc.title,
      lead: [doc.subtitle, doc.description].filter(Boolean).join('. '),
      kind: 'page'
    }))
  }

  for (const category of skills?.categories ?? []) {
    for (const tier of Object.keys(TIER_LABELS) as (keyof typeof TIER_LABELS)[]) {
      for (const name of category[tier]) {
        chunks.push({
          id: `skill:${category.key}:${name}`,
          to: '/about#skills',
          kind: 'skill',
          title: name,
          breadcrumb: ['About', 'Skills', category.label],
          content: TIER_LABELS[tier]
        })
      }
    }
  }
  for (const name of skills?.aws ?? []) {
    chunks.push({
      id: `skill:aws:${name}`,
      to: '/about#skills',
      kind: 'skill',
      title: name,
      breadcrumb: ['About', 'Skills', 'AWS Services'],
      content: 'AWS'
    })
  }

  for (const entry of journey?.entries ?? []) {
    // The text reads "Date. Role: bullet, bullet. Role: bullet.", with semicolons between
    // bullets. Each role keeps its own bullets, so neither the search snippet nor the chat
    // model reads one long run-on like "...Consultant Led and mentored..."
    const groups: string[] = []
    for (const d of entry.details) {
      if (d.subtitle) groups.push(`${d.subtitle}:`)
      if (d.bullets?.length) {
        const bullets = d.bullets.join('; ')
        if (groups.length && groups[groups.length - 1]!.endsWith(':')) groups[groups.length - 1] += ` ${bullets}`
        else groups.push(bullets)
      }
    }
    const details = groups.map(g => g.replace(/:$/, '')).map(g => `${g}.`)

    // Several entries share a title: same company, different roles. So the
    // breadcrumb carries the role, or the dates when there's no role line
    const role = entry.details.find(d => d.subtitle)?.subtitle

    chunks.push({
      id: `experience:${entry.title}:${entry.date}`,
      to: '/about#journey',
      kind: 'experience',
      title: entry.title,
      breadcrumb: ['My Journey', stripHtml(role ?? entry.date)],

      // Keep the date first: chatRetrieval reads it back to work out durations
      content: clean(stripHtml([`${entry.date}.`, ...details].join(' ')))
    })
  }

  if (resume) {
    chunks.push(...splitDocument(resume.body, {
      path: '/resume',
      title: 'Resume',
      kind: 'resume',
      link: resume.link
    }))
  }

  return chunks.filter(c => c.title || c.content) // Drop empty headings that carry no text and add nothing to search
}
