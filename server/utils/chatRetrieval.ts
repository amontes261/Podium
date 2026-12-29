import type { H3Event } from 'h3'
import type { SearchChunk } from '#shared/types/search'
import type { ChatSource } from '#shared/types/chat'
import { buildSearchIndex } from './searchIndex'

/**
 * Retrieval for the AI chat: picks the few pieces of site content most relevant
 * to a question, so each request carries ~2k tokens of context instead of the
 * whole site.
 *
 * Built on the same chunks as the search popup, from buildSearchIndex. Long chunks
 * are cut into overlapping word windows so one huge section can't crowd out
 * everything else, and skills are grouped per category so the model sees
 * "Languages: Proficient: Python, ..." instead of dozens of one-word chunks.
 * Scoring uses BM25, a classic keyword relevance measure: rare words count more,
 * common words barely count, and long passages don't win just by being long.
 */

type PassageKind = 'experience' | 'skills' | 'overview' | 'other'

interface Passage {
  key: string // Chunk id. Windows of one chunk share it and therefore one citation number
  kind: PassageKind
  label: string
  source: Omit<ChatSource, 'n'>
  prefix: string // Repeated at the start of every window of a chunk, like a journey entry's dates
  part: number // Window number within its chunk, counting from 0
  text: string // Window text, without the prefix
  tf: Map<string, number>
  len: number
}

interface Index {
  passages: Passage[]
  df: Map<string, number>
  avgLen: number
}

const WINDOW_WORDS = 140
const WINDOW_OVERLAP = 30
const K1 = 1.2
const B = 0.75

const STOPWORDS = new Set((
  'a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its '
  + 'me my of on or our she so than that the their them then there these they this to too was we were what when where which '
  + 'who whom why will with would you your about any all also just more most much some such very does did '
  + 'tell thing things each alex montes'
).split(' '))

function stem(w: string) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3)
  if (w.length > 4 && w.endsWith('ed') && !w.endsWith('eed')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1)
  return w
}

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    .split(/[^a-z0-9+#]+/)
    .filter(w => w.length > 1 && !STOPWORDS.has(w))
    .map(stem)
}

function countTermFrequencies(tokens: string[]) {
  const tf = new Map<string, number>()
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)
  return tf
}

// Words visitors use for a kind of content that the content itself rarely
// contains. A visitor asks "where has he worked?", but a journey entry just names
// the job. These words only affect matching. The model never sees them.
const KEYWORDS = {
  experience: 'work job career employment employer experience role position company intern internship',
  skills: 'skill know proficient expert familiar language framework tool technology tech stack',
  about: 'who about background bio introduction education study'
}

interface PassageInput {
  key: string
  kind: PassageKind
  label: string
  source: Omit<ChatSource, 'n'>
  prefix?: string
  part?: number
  text: string
  keywords?: string
}

function makePassage({ key, kind, label, source, prefix = '', part = 0, text, keywords = '' }: PassageInput): Passage {
  // A passage's OWN heading counts three times: a match in "Why TrueNAS?" says
  // much more than one in passing. Parent headings count once, because every
  // Thunderbird section carries "Thunderbird" in its trail and would otherwise
  // all tie on that word.
  const own = tokenize(source.title)
  const tokens = [
    ...own, ...own, ...own,
    ...tokenize(source.breadcrumb.join(' ')),
    ...tokenize(`${prefix} ${text}`),
    ...tokenize(keywords)
  ]

  return { key, kind, label, source, prefix, part, text, tf: countTermFrequencies(tokens), len: tokens.length }
}

function splitIntoWindows(text: string): string[] {
  const words = text.split(' ')
  if (words.length <= WINDOW_WORDS + WINDOW_OVERLAP) return [text]
  const out: string[] = []
  for (let i = 0; i < words.length; i += WINDOW_WORDS - WINDOW_OVERLAP) {
    out.push(words.slice(i, i + WINDOW_WORDS).join(' '))
    if (i + WINDOW_WORDS >= words.length) break
  }
  return out
}

const STATIC_PAGE_IDS = new Set(['/', '/projects', '/contact'])
const OVERVIEW_TITLE = /^(overview|introduction|intro|summary|about|tl;?dr)$/i

// Journey dates as written in content/about/journey.yml: "Aug. 2024 - Present"
const DATE_RANGE = /^([A-Z][a-z]{2,4}\.? \d{4})\s*[-–—]\s*(Present|[A-Z][a-z]{2,4}\.? \d{4})/

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function parseMonthIndex(s: string): number | undefined {
  const [mon, year] = s.replace('.', '').split(' ')
  const m = MONTHS.indexOf(mon!.slice(0, 3).toLowerCase())
  return m < 0 || !year ? undefined : Number(year) * 12 + m
}

// " (about 1 year 9 months)", " (about 2 years so far)", or "" if unparseable
function formatDurationNote(from: string, to: string): string {
  const ongoing = /present/i.test(to)
  const now = new Date()
  const start = parseMonthIndex(from)
  const end = ongoing ? now.getFullYear() * 12 + now.getMonth() : parseMonthIndex(to)
  if (start === undefined || end === undefined || end < start) return ''
  const total = Math.max(end - start, 1)
  const years = Math.floor(total / 12)
  const months = total % 12
  const parts = [
    years ? `${years} year${years > 1 ? 's' : ''}` : '',
    months ? `${months} month${months > 1 ? 's' : ''}` : ''
  ].filter(Boolean).join(' ')
  return ` (about ${parts}${ongoing ? ' so far' : ''})`
}

function buildPassages(chunks: SearchChunk[]): Passage[] {
  const passages: Passage[] = []
  const skills = new Map<string, Map<string, string[]>>()

  for (const c of chunks) {
    if (c.kind === 'skill') {
      const category = c.breadcrumb[2] ?? 'Skills'
      const tiers = skills.get(category) ?? new Map<string, string[]>()
      const tier = c.content === 'AWS' ? 'Used' : c.content
      tiers.set(tier, [...(tiers.get(tier) ?? []), c.title])
      skills.set(category, tiers)
      continue
    }

    // Hand-written one-liners for Home / Projects / Contact carry no facts.
    // They are matched by id. A project's own summary is short too, but it's the
    // best answer to "what is X?"
    if (STATIC_PAGE_IDS.has(c.id)) continue

    if (!c.content) continue

    const label = [...c.breadcrumb, c.title].join(' › ')
    const source = { title: c.title, breadcrumb: c.breadcrumb, to: c.to, external: c.external }
    const keywords = c.kind === 'experience'
      ? KEYWORDS.experience
      : c.id === '/about' || c.id.startsWith('/about#') ? KEYWORDS.about : ''
    const kind: PassageKind = c.kind === 'experience'
      ? 'experience'
      // A page's own summary and its Overview/Introduction section define it
      : (c.kind === 'page' && !c.breadcrumb.length) || OVERVIEW_TITLE.test(c.title) ? 'overview' : 'other'

    if (c.kind === 'experience') {
      // Every window of a journey entry starts with who, when and for how long,
      // so "how long at each?" is answerable from any window. The model is bad
      // at date arithmetic, so the duration is worked out here.
      const range = DATE_RANGE.exec(c.content)
      const body = range ? c.content.slice(range[0].length).replace(/^\.\s*/, '') : c.content
      const when = range ? `${range[0]}${formatDurationNote(range[1]!, range[2]!)}` : ''
      const header = when ? `${c.title}, ${when}.` : `${c.title}.`

      // The chip under an answer shows breadcrumb[0]. The dates tell apart the
      // several RPI and AWS entries better than "My Journey" does
      const expSource = range ? { ...source, breadcrumb: [range[0]] } : source

      // Visitors say "AWS" / "RPI", entries say "Amazon Web Services": match the
      // initials of multi-word names too. They're used for matching only, and the
      // model never sees them.
      const words = c.title.split(/\s+/).filter(w => /^[A-Z]/.test(w))
      const initials = words.length >= 2 ? words.map(w => w[0]).join('') : ''

      splitIntoWindows(body).forEach((text, part) => passages.push(makePassage({
        key: c.id, kind, label, source: expSource, prefix: header, part, text, keywords: `${keywords} ${initials}`
      })))
      continue
    }

    splitIntoWindows(c.content).forEach((text, part) => passages.push(makePassage({
      key: c.id, kind, label, source, part, text, keywords
    })))
  }

  for (const [category, tiers] of skills) {
    const text = [...tiers].map(([tier, names]) => `${tier}: ${names.join(', ')}.`).join(' ')
    passages.push(makePassage({
      key: `skills:${category}`,
      kind: 'skills',
      label: `About › Skills › ${category}`,
      source: { title: category, breadcrumb: ['About', 'Skills'], to: '/about#skills' },
      text: `Skill levels for ${category}. ${text}`,
      keywords: KEYWORDS.skills
    }))
  }
  return passages
}

function buildIndex(chunks: SearchChunk[]): Index {
  const passages = buildPassages(chunks)
  const df = new Map<string, number>()
  for (const p of passages) for (const t of p.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1)
  const avgLen = passages.reduce((n, p) => n + p.len, 0) / Math.max(passages.length, 1)
  return { passages, df, avgLen }
}

// The index only changes when content changes, i.e. on a new deploy. In dev it
// is rebuilt every 30 s so Markdown edits show up without a restart.
let cached: { at: number, index: Index } | undefined
const TTL_MS = import.meta.dev ? 30_000 : Number.POSITIVE_INFINITY

async function getIndex(event: H3Event): Promise<Index> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.index
  const index = buildIndex(await buildSearchIndex(event))
  cached = { at: Date.now(), index }
  return index
}

export interface Retrieved {
  sources: ChatSource[] // Numbered sources, in citation order
  context: string // The context block that goes into the prompt
}

// Question wording that signals which kind of content the answer lives in.
// Matching passages get a score boost, since the content itself often doesn't
// repeat the question's words. A job entry rarely says "worked".
const INTENTS: [PassageKind, RegExp][] = [
  ['experience', /\b(how\s+long|tenure|work(ed|s|ing)?|jobs?|career|employ\w*|intern\w*|compan(y|ies)|experience|roles?|positions?|resume)\b/i],
  ['skills', /\b(skills?|languages?|frameworks?|tools?|tech(nolog\w*)?|stack|proficien\w*|know|expert\w*)\b/i],

  // "What is Thunderbird?", "tell me about Watchdog": wants the definition
  ['overview', /\b(what(\s+is|'s)|tell\s+me\s+about|explain|describe|overview|summar\w*|who\s+is)\b/i]
]
const INTENT_BOOST = 1.8

/**
 * @param query  search text: the new question, plus the previous one for follow-ups
 * @param limit  max passages to include
 * @param charBudget  max characters of passage text, roughly 4 chars per token
 */
export async function retrieve(event: H3Event, query: string, limit = 5, charBudget = 7000): Promise<Retrieved> {
  const { passages, df, avgLen } = await getIndex(event)

  // "How long" asks for a duration, which is handled as an intent below. It doesn't ask
  // for text containing "long". Otherwise "how long at each?" ranks Thunderbird's
  // "Long-Term Plans" first
  const terms = [...new Set(tokenize(query.replace(/\bhow\s+long\b/gi, ' ')))]

  const N = passages.length
  const intents = new Set(INTENTS.filter(([, re]) => re.test(query)).map(([kind]) => kind))
  if (intents.has('experience')) limit = Math.max(limit, 8) // "Where has he worked?" wants every job, not the top five

  const scored = passages
    .map((p) => {
      let score = 0
      for (const t of terms) {
        const f = p.tf.get(t)
        if (!f) continue
        const n = df.get(t) ?? 0
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5))
        score += idf * (f * (K1 + 1)) / (f + K1 * (1 - B + B * p.len / avgLen))
      }
      return { p, score: intents.has(p.kind) ? score * INTENT_BOOST : score }
    })
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)

  // Drop weak tail matches: a passage scoring a quarter of the best one is
  // usually noise that would only distract a small model
  const top = scored[0]?.score ?? 0
  const picked: Passage[] = []
  const perKey = new Map<string, number>()
  let chars = 0
  for (const { p, score } of scored) {
    if (picked.length >= limit || score < top * 0.25) break
    if ((perKey.get(p.key) ?? 0) >= 2) continue
    if (chars + p.text.length > charBudget && picked.length) continue
    picked.push(p)
    perKey.set(p.key, (perKey.get(p.key) ?? 0) + 1)
    chars += p.text.length
  }

  /*
   * A long section is split into overlapping windows, and the best-scoring window can
   * miss the fact the question asks about. "How much does Thunderbird cost to run?"
   * ranked the second window of "Was it Worth It?" highest, while the $9/month
   * figure sat in the first one. With budget left over, add the windows on both
   * sides of each pick, best picks first.
   */
  for (const p of [...picked]) {
    const at = passages.indexOf(p)
    for (const n of [passages[at - 1], passages[at + 1]]) {
      if (!n || n.key !== p.key || picked.includes(n)) continue
      if (chars + n.text.length > charBudget) continue
      picked.push(n)
      chars += n.text.length
    }
  }

  // Nothing matched. For example, "Who is Alex?" is all stopwords once his name is
  // dropped. Fall back to the About intro, which is the best general answer the site has
  if (!picked.length) {
    picked.push(...passages.filter(p => p.key === '/about').slice(0, 2))
  }

  // One block per chunk, in order of its best pick. Its windows are put back in page
  // order, and the overlap between neighbors is dropped so it isn't sent twice
  const byKey = new Map<string, Passage[]>()
  for (const p of picked) byKey.set(p.key, [...(byKey.get(p.key) ?? []), p])

  const sources: ChatSource[] = []
  const blocks: string[] = []
  for (const parts of byKey.values()) {
    const n = sources.length + 1
    const first = parts[0]!
    sources.push({ n, ...first.source })
    parts.sort((a, b) => a.part - b.part)
    let text = ''
    let last = -2
    for (const p of parts) {
      if (p.part === last + 1) text += ' ' + p.text.split(' ').slice(WINDOW_OVERLAP).join(' ')
      else text += (text ? ' ... ' : '') + p.text
      last = p.part
    }
    blocks.push(`[${n}] ${first.label}\n${[first.prefix, text.trim()].filter(Boolean).join(' ')}`)
  }
  return { sources, context: blocks.join('\n\n') }
}
