import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule, useLogger } from '@nuxt/kit'

/**
 * Turns public/resume.pdf into content/resume.md every time Nuxt starts with
 * `nuxt dev`, `nuxt build` or `nuxt generate`, so the resume lands in the same
 * Nuxt Content index as the Markdown pages and search/AI can use it.
 *
 * - Runs before @nuxt/content scans content/. It's listed first in nuxt.config.
 * - Skips the work when the PDF hasn't changed. The hash is stored in front matter.
 * - Never fails the build: if extraction breaks, it warns and keeps the last file.
 * - Email addresses and phone numbers are stripped from the text by default. Set
 *   `resumeContent: { redactContact: false }` in nuxt.config to keep them.
 */
export interface ResumeContentOptions {
  pdf: string
  output: string
  link: string
  redactContact: boolean
}

const BULLET = /^[❖•▪●◦‣∙·*–-]\s*/

export default defineNuxtModule<ResumeContentOptions>({
  meta: { name: 'resume-content', configKey: 'resumeContent' },
  defaults: {
    pdf: 'public/resume.pdf',
    output: 'content/resume.md',
    link: '/resume.pdf',
    redactContact: true
  },
  async setup(options, nuxt) {
    const logger = useLogger('resume-content')
    const pdfPath = join(nuxt.options.rootDir, options.pdf)
    const outPath = join(nuxt.options.rootDir, options.output)

    if (!existsSync(pdfPath)) {
      logger.warn(`${options.pdf} not found; resume will not be indexed`)
      return
    }

    try {
      const bytes = await readFile(pdfPath)
      const hash = createHash('sha256')
        .update(bytes)
        .update(JSON.stringify({ redact: options.redactContact, v: 1 }))
        .digest('hex')
        .slice(0, 16)

      if (existsSync(outPath)) {
        const current = await readFile(outPath, 'utf8')
        if (current.includes(`sourceHash: ${hash}`)) return
      }

      const markdown = await convertPdfToMarkdown(new Uint8Array(bytes), options.redactContact)
      if (!markdown) {
        // e.g. a scanned/image-only PDF with no text layer
        logger.warn(`No text found in ${options.pdf}; keeping the previous ${options.output}.`)
        return
      }
      const file = [
        '---',
        '# GENERATED from public/resume.pdf by modules/resume-content.ts on every',
        '# dev/build start. Edits here are overwritten -- update the PDF instead.',
        'title: Resume',
        `sourceFile: ${options.pdf}`,
        `sourceHash: ${hash}`,
        `link: ${options.link}`,
        '---',
        '',
        markdown,
        ''
      ].join('\n')

      await writeFile(outPath, file, 'utf8')
      logger.success(`Indexed ${options.pdf} -> ${options.output}`)
    } catch (err) {
      logger.warn(`Could not extract ${options.pdf}; keeping the previous ${options.output}.`, err)
    }
  }
})

interface Line { x: number, size: number, text: string }

/**
 * Rebuilds rough Markdown structure from the PDF's text layout:
 * - largest text on the page -> skipped, since it's the name and is used as the doc title
 * - ALL-CAPS lines larger than body text -> "## Section" headings
 * - lines starting with a bullet glyph -> "- " list items
 * - lines indented past the left margin -> wrapped continuation of the line above
 * - everything else -> its own line, such as job titles, dates and skill lists
 */
async function convertPdfToMarkdown(data: Uint8Array, redact: boolean): Promise<string> {
  const { getDocumentProxy } = await import('unpdf')
  const pdf = await getDocumentProxy(data)
  const lines: Line[] = []

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const { items } = await page.getTextContent()
    const rows = new Map<number, { x: number, size: number, str: string }[]>()
    for (const it of items as { str: string, transform: number[], height: number }[]) {
      if (!it.str) continue
      const y = Math.round(it.transform[5]!)
      const row = rows.get(y) ?? []
      row.push({ x: it.transform[4]!, size: it.height, str: it.str })
      rows.set(y, row)
    }
    for (const [, row] of [...rows].sort((a, b) => b[0] - a[0])) {
      row.sort((a, b) => a.x - b.x)
      const text = row.map(r => r.str).join('').replace(/\s+/g, ' ').trim()
      if (text) lines.push({ x: row[0]!.x, size: Math.max(...row.map(r => r.size)), text })
    }
  }
  if (!lines.length) return ''

  const margin = Math.min(...lines.map(l => l.x))
  const sizes = lines.map(l => Math.round(l.size)).sort((a, b) => a - b)
  const body = sizes[Math.floor(sizes.length / 2)]!
  const largest = sizes[sizes.length - 1]!

  const out: string[] = []
  lines.forEach((line, i) => {
    let text = redact ? redactContact(line.text) : line.text
    if (!text) return
    const size = Math.round(line.size)

    if (i === 0 && size === largest && size > body) {
      out.push(`# ${text}`, '')
      return
    }
    if (size > body && text === text.toUpperCase() && /[A-Z]/.test(text)) {
      out.push('', `## ${toTitleCase(text)}`, '')
      return
    }
    if (BULLET.test(text)) {
      out.push(`- ${text.replace(BULLET, '')}`)
      return
    }
    if (line.x > margin + 5 && out.length && out[out.length - 1] !== '') {
      out[out.length - 1] += ` ${text}`
      return
    }

    // A plain line ends any list above it. Hard line break keeps lines separate
    if (out.length && out[out.length - 1]!.startsWith('- ')) out.push('')
    out.push(`${text}  `)
  })

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

function redactContact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '')
    .replace(/\(?\+?\d{0,2}\)?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, '')
    .replace(/^[\s•|·-]+|[\s•|·-]+$/g, '')
    .replace(/\s*•\s*(•\s*)+/g, ' • ')
    .trim()
}

function toTitleCase(text: string): string {
  return text.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
}
