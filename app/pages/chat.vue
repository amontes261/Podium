<template>
  <div class="chat-page" :class="isDark ? 'chat-dark' : 'chat-light'">
    <Head>
      <Title>Chat | AM</Title>
      <Meta name="description" content="AI chat about Alex's work & background." />
    </Head>

    <!-- Read out by screen readers when an answer is finished. The answer itself streams in
         word by word, which would be unreadable as a live region. -->
    <div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{{ announcement }}</div>

    <div class="chat-thread" @click="onThreadClick">
      <!-- Empty state -->
      <div v-if="!messages.length" class="chat-empty">
        <div class="chat-empty-icon">
          <Icon name="heroicons:chat-bubble-left-right" />
        </div>
        <h1 class="chat-title">Any questions?</h1>
        <p class="chat-subtitle">
          Questions about my projects, skills and experience, answered from what's on this site.
        </p>
        <div class="chat-suggestions">
          <button
            v-for="s in suggestions"
            :key="s"
            type="button"
            class="chat-suggestion"
            @click="ask(s)"
          >
            {{ s }}
          </button>
        </div>
      </div>

      <!-- Conversation -->
      <div
        v-for="m in messages"
        :key="m.id"
        class="chat-row"
        :class="m.role === 'user' ? 'row-user' : 'row-assistant'"
      >
        <div v-if="m.role === 'user'" class="bubble bubble-user">{{ m.content }}</div>

        <div v-else class="bubble bubble-assistant" :class="{ 'bubble-error': m.error }">
          <span v-if="m.pending && !m.content" class="typing" role="status" aria-label="Thinking">
            <span /><span /><span />
          </span>

          <!-- Escaped first, then only fixed tags are added. See formatAnswer. -->
          <div v-else class="answer" v-html="formatAnswer(m)" />

          <div v-if="!m.pending && getCitedSources(m).length" class="sources">
            <span class="sources-label">Sources</span>
            <NuxtLink
              v-for="s in getCitedSources(m)"
              :key="s.n"
              :to="s.to"
              :external="s.external"
              :target="s.external ? '_blank' : undefined"
              class="source-chip"
            >
              <span class="source-n">{{ s.shown }}</span>
              <span class="source-title">{{ s.title }}</span>
              <span v-if="s.breadcrumb.length" class="source-crumb">{{ s.breadcrumb[0] }}</span>
              <span v-if="s.external" class="visually-hidden">(opens in a new tab)</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Composer, docked to the bottom like a second navbar -->
    <div class="chat-dock">
      <div ref="turnstileRef" class="turnstile-container" />

      <form class="composer" @submit.prevent="ask()">
        <textarea
          ref="inputRef"
          v-model="draft"
          class="composer-input"
          rows="1"
          :maxlength="CHAT_LIMITS.userMessageChars"
          placeholder="Ask about projects, skills or experience..."
          aria-label="Your question"
          @input="growToFit"
          @keydown.enter.exact="onEnter"
        />
        <span v-if="draft.length > CHAT_LIMITS.userMessageChars * 0.8" class="composer-count">
          {{ CHAT_LIMITS.userMessageChars - draft.length }}
        </span>
        <button
          v-if="busy"
          type="button"
          class="composer-send"
          aria-label="Stop answering"
          title="Stop"
          @click="stop"
        >
          <Icon name="heroicons:stop-solid" />
        </button>
        <button
          v-else
          type="submit"
          class="composer-send"
          :disabled="!draft.trim()"
          aria-label="Send"
          title="Send (Enter)"
        >
          <Icon name="heroicons:paper-airplane-solid" />
        </button>
      </form>

      <div class="dock-footer">
        <button v-if="messages.length && !busy" type="button" class="new-chat" @click="reset">
          <Icon name="heroicons:arrow-path" /> New chat
        </button>
        <span class="disclaimer">AI answers come from this site's content and can be wrong.</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ChatSource, ChatTurn } from '#shared/types/chat'
import { CHAT_ERROR_TURNSTILE_REQUIRED, CHAT_LIMITS, CHAT_PASS_SECONDS, CHAT_TURNSTILE_ACTION } from '#shared/types/chat'
import { escapeHtml } from '~/utils/safeMarkdown'
import { STORAGE_KEYS } from '~/utils/storageKeys'
import { useIsDark } from '~/composables/useIsDark'

interface UiMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  sources?: ChatSource[]
  pending?: boolean
  error?: boolean
  sig?: string // Server's signature for a finished answer. Sent back with it as history
}

const isDark = useIsDark()
const { getToken } = useTurnstile()

// Starter questions: one random pick from each group, in a random order. Keep them high
// level, as conversation starters rather than deep dives. Keep them only about pages
// that are live, since the chat can't see coming-soon pages.
const SUGGESTION_GROUPS: string[][] = [
  [
    'Where did Alex go to school?',
    'What does Alex do for work?',
    'What does Alex do for fun?',
    'How can I get in touch with Alex?'
  ],
  [
    'Where has Alex worked?',
    'What has Alex worked on at AWS?',
    'What did Alex do before AWS?',
    'What was Alex involved in during college?'
  ],
  [
    'What languages does Alex know best?',
    'Which AWS services has Alex used?',
    'What are Alex\'s strongest skills?'
  ],
  [
    'What is Thunderbird?',
    'Why did Alex build a home server?',
    'What runs on Thunderbird?',
    'How much does Thunderbird cost to run?',
    'Was Thunderbird worth it?'
  ]
]

function pickSuggestions(): string[] {
  const picks = SUGGESTION_GROUPS.map(group => group[Math.floor(Math.random() * group.length)]!)
  for (let i = picks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[picks[i], picks[j]] = [picks[j]!, picks[i]!]
  }
  return picks
}

// useState: the server makes the pick and the browser reuses it, so the starters don't
// change while the page loads. It's cleared when leaving the page, so every visit gets
// a fresh set, including client-side navigation back here.
const suggestions = useState<string[]>('chat-suggestions', pickSuggestions)
onBeforeUnmount(() => clearNuxtState('chat-suggestions'))

// useState keeps the conversation while the visitor follows a source link and
// comes back through client-side navigation. A full reload starts fresh
const messages = useState<UiMessage[]>('chat-messages', () => [])

const draft = ref('')
const announcement = ref('') // Text for the screen-reader live region: set once each answer is complete
function announce(text: string) {
  announcement.value = ''
  nextTick(() => { announcement.value = text })
}
const busy = ref(false)
const inputRef = ref<HTMLTextAreaElement | null>(null)
const turnstileRef = ref<HTMLElement | null>(null)
let controller: AbortController | null = null
let nextId = Date.now()

// ---------- Turnstile: same flow as the contact form, solved on send ----------

function getTurnstileToken(): Promise<string> {
  return getToken(turnstileRef, {
    action: CHAT_TURNSTILE_ACTION, // Checked by the server, so a token solved for another form won't work here
    theme: isDark.value ? 'dark' : 'light',
    appearance: 'interaction-only', // Only becomes visible if Cloudflare actually needs the visitor to click

    // Full width of the composer, at least 300px, instead of a fixed 300px box. In the
    // fixed box "Verify you are human" can wrap to two lines on some screens, and
    // the second line gets cut off by the widget's fixed height.
    size: 'flexible',

    errorMessage: code => `Couldn't verify this browser (Turnstile error ${code ?? 'unknown'}). Refresh the page and try again.`
  })
}

// ---------- Verification pass ----------
// After a Turnstile check the server sets an HttpOnly cookie that skips the check
// for a while. The cookie comes from server/utils/chatPass.ts. The page can't read it,
// so it remembers roughly when it expires and skips the widget until then. A wrong
// guess costs one extra round trip, never a failed question.

const PASS_KEY = STORAGE_KEYS.chatPassUntil
const PASS_MS = (CHAT_PASS_SECONDS - 60) * 1000 // A minute shorter than the server's pass

function hasPass(): boolean {
  try {
    return Number(localStorage.getItem(PASS_KEY) || 0) > Date.now()
  } catch {
    return false
  }
}

function rememberPass() {
  try {
    // Keep the original time while a pass is running, so it isn't extended
    if (!hasPass()) localStorage.setItem(PASS_KEY, String(Date.now() + PASS_MS))
  } catch {
    // storage blocked: the widget just runs every time, as before
  }
}

function forgetPass() {
  try {
    localStorage.removeItem(PASS_KEY)
  } catch {
    // ignore
  }
}

// The machine-readable `data.code` on a JSON error response, without consuming the body.
async function readErrorCode(res: Response): Promise<string | undefined> {
  const err = await res.clone().json().catch(() => null)
  return err?.data?.code
}

// ---------- Sending + streaming ----------

async function ask(text?: string) {
  const question = (text ?? draft.value).trim().slice(0, CHAT_LIMITS.userMessageChars)
  if (!question || busy.value) return

  // History = earlier successful turns. Error bubbles are not part of the conversation.
  // Answers carry the server's signature. Ones without it were stopped or cut off
  // midway. The server would drop them anyway, so they're left out here.
  const history: ChatTurn[] = messages.value
    .filter(m => !m.error && !m.pending && m.content && (m.role === 'user' || m.sig))
    .slice(-CHAT_LIMITS.historyTurns)
    .map(m => (m.role === 'assistant' ? { role: m.role, content: m.content, sig: m.sig } : { role: m.role, content: m.content }))

  messages.value.push({ id: nextId++, role: 'user', content: question })
  messages.value.push({ id: nextId++, role: 'assistant', content: '', pending: true })

  // Work through the reactive array so streamed text re-renders
  const reply = messages.value[messages.value.length - 1]!

  draft.value = ''
  nextTick(() => { growToFit(); scrollToBottom(true) })

  busy.value = true
  controller = new AbortController()
  try {
    const signal = controller.signal
    const turns = [...history, { role: 'user' as const, content: question }]
    const post = (turnstileToken?: string) => fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: turns, turnstileToken }),
      signal
    })

    // While the server's pass cookie is valid there is nothing to solve. If it
    // turns out to have expired, or the visitor's IP changed, the server says so
    // and the question is sent again with a fresh Turnstile token.
    let res = await post(hasPass() ? undefined : await getTurnstileToken())
    if (res.status === 403 && (await readErrorCode(res)) === CHAT_ERROR_TURNSTILE_REQUIRED) {
      forgetPass()
      res = await post(await getTurnstileToken())
    }

    if (!res.ok || !res.body) {
      const err = await res.json().catch(() => null)
      throw new Error(err?.message || 'Something went wrong. Try again.')
    }
    rememberPass()
    await readEvents(res.body, reply)
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      if (!reply.content) reply.content = 'Stopped.'
    } else {
      reply.error = true
      reply.content = (err as Error).message || 'Something went wrong. Try again.'
    }
  } finally {
    reply.pending = false
    busy.value = false

    // Plain text of the answer, without the [1] citation markers or **bold** marks
    announce(reply.content.replace(/\[\d+(?:\s*,\s*\d+)*\]/g, '').replace(/\*\*/g, '') || 'Done.')

    controller = null
    nextTick(() => inputRef.value?.focus())
  }
}

async function readEvents(body: ReadableStream<Uint8Array>, reply: UiMessage) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let end: number
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      const name = /^event: (.*)$/m.exec(block)?.[1]
      const data = /^data: (.*)$/m.exec(block)?.[1]
      if (!name || data === undefined) continue
      const payload = JSON.parse(data)
      if (name === 'sources') reply.sources = payload
      else if (name === 'token') {
        reply.content += payload
        scrollToBottom()
      } else if (name === 'replace') {
        // The server's output guard swapped the answer for a refusal
        reply.content = payload
        reply.sources = []
      } else if (name === 'done') {
        if (typeof payload?.sig === 'string') reply.sig = payload.sig
      } else if (name === 'error') {
        throw new Error(payload.message)
      }
    }
  }
}

function stop() {
  controller?.abort()
}

// Enter sends, except while an input method such as a Japanese, Chinese or Korean IME
// is still composing. There Enter confirms the characters and must reach the IME.
// keyCode 229 covers Safari, which sends the confirming keydown after composition ends.
function onEnter(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return
  e.preventDefault()
  ask()
}

function reset() {
  messages.value = []
  draft.value = ''
  nextTick(() => inputRef.value?.focus())
}

// ---------- Rendering the answer safely ----------

const CITE = /\[(\d+(?:\s*,\s*\d+)*)\]/g

function parseCitedNumbers(text: string) {
  const out = new Set<number>()
  for (const m of text.matchAll(CITE)) for (const n of m[1]!.split(',')) out.add(Number(n.trim()))
  return out
}

/**
 * The server numbers sources by relevance, so an answer could read "[4] ... [5]
 * ... [2]". For display, sources are renumbered by first appearance in the
 * answer as 1, 2, 3 and so on. First appearances never move while text streams in, so
 * numbers already shown stay put. Only the display changes: the stored message
 * keeps the server's numbers, which is what follow-up history needs.
 */
function buildDisplayNumbers(m: UiMessage): Map<number, number> {
  const valid = new Set((m.sources ?? []).map(s => s.n))
  const map = new Map<number, number>()
  for (const n of parseCitedNumbers(m.content)) if (valid.has(n)) map.set(n, map.size + 1)
  return map
}

function getCitedSources(m: UiMessage): (ChatSource & { shown: number })[] {
  if (!m.sources?.length || m.error) return []
  const shown = buildDisplayNumbers(m)
  return m.sources
    .filter(s => shown.has(s.n))
    .map(s => ({ ...s, shown: shown.get(s.n)! }))
    .sort((a, b) => a.shown - b.shown)
}

/**
 * Model output is untrusted, so it is HTML-escaped FIRST. Only after that are a
 * few fixed tags added: <strong>, lists, paragraphs, and citation links whose
 * href comes from the server's own source list, never from the model. Raw
 * links, images and HTML in an answer therefore show up as plain text.
 */
function formatAnswer(m: UiMessage): string {
  const sources = new Map((m.sources ?? []).map(s => [s.n, s]))
  const shown = buildDisplayNumbers(m)
  const formatInline = (line: string) =>
    escapeHtml(line)
      .replace(/`([^`]+)`/g, '<code>$1</code>') // Inline code first, so * or _ inside it isn't turned into emphasis
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
      // Single * or _ only counts at word edges, so snake_case and 2*3 stay as-is
      .replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
      .replace(/(^|[\s(])_(?!\s)([^_]+?)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
      .replace(CITE, (match, nums: string) => {
        const links = nums.split(',').map((n) => {
          const s = sources.get(Number(n.trim()))
          if (!s) return ''
          const attrs = s.external
            ? `href="${escapeHtml(s.to)}" target="_blank" rel="noopener noreferrer"`
            : `href="${escapeHtml(s.to)}" data-internal`
          return `<a class="cite" ${attrs} title="${escapeHtml(s.title)}">${shown.get(s.n) ?? s.n}</a>`
        }).join('')
        return links || ''
      })

  const html: string[] = []
  let list: 'ul' | 'ol' | null = null
  let subOpen = false
  let para: string[] = []
  const flushPara = () => {
    if (para.length) html.push(`<p>${para.join('<br>')}</p>`)
    para = []
  }
  const closeSub = () => {
    if (subOpen) html.push('</ul></li>')
    subOpen = false
  }
  const closeList = () => {
    closeSub()
    if (list) html.push(`</${list}>`)
    list = null
  }

  for (const raw of m.content.split('\n')) {
    const line = raw.trim()
    const indented = /^(\s{2,}|\t)/.test(raw)
    const bullet = /^[-*+•]\s+(.*)$/.exec(line)
    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(line)
    const heading = /^#{1,6}\s+(.*?)\s*#*$/.exec(line)

    if ((bullet || numbered) && indented && list) {
      // Sub-point under the previous item: a real nested list inside that <li>,
      // so a numbered parent list keeps counting 1, 2, 3 correctly
      if (!subOpen) {
        const last = html.pop() ?? ''
        html.push(last.endsWith('</li>') ? `${last.slice(0, -5)}<ul>` : `${last}<li><ul>`)
        subOpen = true
      }
      html.push(`<li>${formatInline(bullet ? bullet[1]! : numbered![2]!)}</li>`)
    } else if (bullet || numbered) {
      flushPara()
      closeSub()
      const kind = bullet ? 'ul' : 'ol'
      if (list !== kind) {
        closeList()
        html.push(kind === 'ol' ? `<ol start="${numbered![1]}">` : '<ul>')
        list = kind
      }
      html.push(`<li>${formatInline(bullet ? bullet[1]! : numbered![2]!)}</li>`)
    } else if (!line || /^([-*_]\s*){3,}$/.test(line)) {
      // Blank line or --- divider. A list stays open across blank lines, since
      // models often space out "1." and "2.", and any other line closes it.
      flushPara()
    } else if (heading) {
      // "### Key points": shown as a bold line rather than a big heading
      flushPara()
      closeList()
      html.push(`<p class="answer-heading">${formatInline(heading[1]!)}</p>`)
    } else if (/^\|.*\|$/.test(line)) {
      // Tables are asked for "no", but if one slips through, keep the rows as
      // readable text instead of a wall of pipes
      if (/^\|[\s:|-]+\|$/.test(line)) continue
      closeList()
      para.push(formatInline(line.slice(1, -1).split('|').map(c => c.trim()).join(' · ')))
    } else {
      closeList()
      para.push(formatInline(line.replace(/^>\s?/, ''))) // "> quoted" lines: keep the text, drop the marker
    }
  }
  flushPara()
  closeList()
  return html.join('')
}

// Citation links inside v-html are plain <a>. Route internal ones through the router
function onThreadClick(e: MouseEvent) {
  const a = (e.target as HTMLElement).closest('a[data-internal]') as HTMLAnchorElement | null
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
  e.preventDefault()
  navigateTo(a.getAttribute('href')!)
}

// ---------- Layout helpers ----------

function growToFit() {
  const el = inputRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`
}

let scrollQueued = false
function scrollToBottom(force = false) {
  if (scrollQueued) return
  const doc = document.documentElement

  // Don't yank the page down if the visitor scrolled up to read something
  const nearBottom = doc.scrollHeight - (window.scrollY + window.innerHeight) < 160
  if (!force && !nearBottom) return

  scrollQueued = true
  requestAnimationFrame(() => {
    scrollQueued = false
    window.scrollTo({ top: doc.scrollHeight })
  })
}

onMounted(() => {
  inputRef.value?.focus()
  if (messages.value.length) nextTick(() => scrollToBottom(true))
})

onBeforeUnmount(() => controller?.abort())
</script>

<style scoped>
.chat-page {
  /* 80px = the layout's navbar offset. The page fills the rest of the screen */
  min-height: calc(100dvh - 80px);
  max-width: 820px;
  margin: 0 auto;
  padding: 0 1.5rem;
  display: flex;
  flex-direction: column;
}

.chat-thread {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 2rem 0 1.5rem;
}

/* ---------- Empty state ---------- */

.chat-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.75rem;
  padding-bottom: 4rem;
}

.chat-empty-icon {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
  color: #ffffff;
  background: var(--accent-gradient);
  box-shadow: 0 8px 24px rgba(59, 130, 246, 0.3);
  margin-bottom: 0.5rem;
}

.chat-title {
  font-size: 2rem;
  font-weight: 700;
}

.chat-subtitle {
  max-width: 28rem;
  line-height: 1.5;
}

.chat-dark .chat-subtitle { color: rgba(255, 255, 255, 0.6); }
.chat-light .chat-subtitle { color: rgba(0, 0, 0, 0.6); }

.chat-suggestions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 1rem;
  max-width: 34rem;
}

.chat-suggestion {
  font: inherit;
  font-size: 0.9rem;
  padding: 0.5rem 0.9rem;
  border-radius: 999px;
  border: 1px solid;
  cursor: pointer;
  transition: transform 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
}

.chat-dark .chat-suggestion {
  color: #93c5fd;
  background: rgba(59, 130, 246, 0.12);
  border-color: rgba(59, 130, 246, 0.35);
}

.chat-light .chat-suggestion {
  color: #1d4ed8;
  background: rgba(37, 99, 235, 0.08);
  border-color: rgba(37, 99, 235, 0.3);
}

.chat-suggestion:hover {
  transform: scale(1.04);
}

.chat-dark .chat-suggestion:hover { border-color: rgba(96, 165, 250, 0.8); }
.chat-light .chat-suggestion:hover { border-color: rgba(37, 99, 235, 0.7); }

/* ---------- Messages ---------- */

.chat-row {
  display: flex;
}

.row-user { justify-content: flex-end; }
.row-assistant { justify-content: flex-start; }

.bubble {
  max-width: min(85%, 640px);
  padding: 0.75rem 1rem;
  border-radius: 1rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.bubble-user {
  white-space: pre-wrap;
  color: #ffffff;
  background: linear-gradient(135deg, var(--accent) 0%, #2563eb 100%);
  border-bottom-right-radius: 0.35rem;
}

.bubble-assistant {
  border: 1px solid;
  border-bottom-left-radius: 0.35rem;
}

.chat-dark .bubble-assistant {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.9);
}

.chat-light .bubble-assistant {
  background: #ffffff;
  border-color: rgba(0, 0, 0, 0.06);
  color: rgba(0, 0, 0, 0.85);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.chat-dark .bubble-error { border-color: rgba(248, 113, 113, 0.4); color: #fca5a5; }
.chat-light .bubble-error { border-color: rgba(220, 38, 38, 0.3); color: #b91c1c; }

/* v-html content isn't scoped, so reach it with :deep() */
.answer :deep(p) { margin: 0; }
.answer :deep(p + p),
.answer :deep(p + ul),
.answer :deep(p + ol),
.answer :deep(ul + p),
.answer :deep(ol + p) { margin-top: 0.6rem; }
.answer :deep(ul),
.answer :deep(ol) { padding-left: 1.25rem; }

/* Tailwind's reset, from the tailwindcss import in main.css, strips list markers site-wide. Bring them back here */
.answer :deep(ul) { list-style: disc; }
.answer :deep(ol) { list-style: decimal; }
.answer :deep(li::marker) { color: var(--accent-light); }
.answer :deep(li ul) { list-style: circle; margin-top: 0.25rem; }
.answer :deep(li + li) { margin-top: 0.25rem; }
.answer :deep(strong) { font-weight: 600; }
.answer :deep(em) { font-style: italic; }
.answer :deep(.answer-heading) { font-weight: 600; }
.answer :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.85em;
  padding: 0.1rem 0.35rem;
  border-radius: 0.35rem;
}
.chat-dark .answer :deep(code) { background: rgba(255, 255, 255, 0.08); }
.chat-light .answer :deep(code) { background: rgba(0, 0, 0, 0.06); }

.answer :deep(.cite) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.15rem;
  height: 1.15rem;
  padding: 0 0.3rem;
  margin: 0 0.1rem;
  border-radius: 0.35rem;
  font-size: 0.7rem;
  font-weight: 600;
  vertical-align: 0.15em;
  text-decoration: none;
  transition: background-color 0.2s ease;
}

.chat-dark .answer :deep(.cite) { color: #93c5fd; background: rgba(59, 130, 246, 0.18); }
.chat-light .answer :deep(.cite) { color: #1d4ed8; background: rgba(37, 99, 235, 0.1); }
.chat-dark .answer :deep(.cite:hover) { background: rgba(59, 130, 246, 0.35); }
.chat-light .answer :deep(.cite:hover) { background: rgba(37, 99, 235, 0.2); }

.sources {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.75rem;
  padding-top: 0.6rem;
  border-top: 1px solid;
}

.chat-dark .sources { border-color: rgba(255, 255, 255, 0.06); }
.chat-light .sources { border-color: rgba(0, 0, 0, 0.06); }

.sources-label {
  font-size: 0.75rem;
  margin-right: 0.15rem;
}

.chat-dark .sources-label { color: rgba(255, 255, 255, 0.5); }
.chat-light .sources-label { color: rgba(0, 0, 0, 0.5); }

.source-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  padding: 0.25rem 0.6rem 0.25rem 0.3rem;
  border-radius: 999px;
  border: 1px solid;
  text-decoration: none;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.chat-dark .source-chip { color: #93c5fd; background: var(--accent-tint); border-color: rgba(59, 130, 246, 0.3); }
.chat-light .source-chip { color: #1d4ed8; background: rgba(37, 99, 235, 0.06); border-color: rgba(37, 99, 235, 0.25); }

.source-chip:hover { transform: scale(1.04); }
.chat-dark .source-chip:hover { border-color: rgba(96, 165, 250, 0.8); }
.chat-light .source-chip:hover { border-color: rgba(37, 99, 235, 0.7); }

.source-n {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.15rem;
  height: 1.15rem;
  border-radius: 50%;
  font-size: 0.65rem;
  font-weight: 700;
  color: #ffffff;
  background: var(--accent);
}

.source-crumb { opacity: 0.6; }

/* Typing indicator */
.typing {
  display: inline-flex;
  gap: 0.3rem;
  padding: 0.35rem 0.1rem;
}

.typing span {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: var(--accent-light);
  animation: typing 1.2s ease-in-out infinite;
}

.typing span:nth-child(2) { animation-delay: 0.15s; }
.typing span:nth-child(3) { animation-delay: 0.3s; }

@keyframes typing {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
  30% { transform: translateY(-4px); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .typing span { animation: none; opacity: 0.7; }
}

/* ---------- Composer dock ---------- */

.chat-dock {
  position: sticky;
  bottom: 0;
  padding: 1.25rem 0 0.75rem;
  z-index: 10;
}

/* Fade the scrolling conversation out behind the dock */
.chat-dark .chat-dock { background: linear-gradient(to bottom, rgba(17, 17, 17, 0) 0%, #111111 1.25rem); }
.chat-light .chat-dock { background: linear-gradient(to bottom, rgba(245, 245, 245, 0) 0%, #f5f5f5 1.25rem); }

/* Same frosted pill as the scrolled navbar */
.composer {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
  padding: 0.5rem 0.5rem 0.5rem 1.1rem;
  border-radius: 1rem;
  border: 1px solid;
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  backdrop-filter: blur(20px) saturate(180%);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.chat-dark .composer {
  background-color: rgba(17, 17, 17, 0.7);
  border-color: rgba(255, 255, 255, 0.08);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
}

.chat-light .composer {
  background-color: rgba(245, 245, 245, 0.7);
  border-color: rgba(0, 0, 0, 0.06);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
}

.chat-dark .composer:focus-within { border-color: rgba(96, 165, 250, 0.5); outline: 2px solid var(--accent-light); outline-offset: 2px; }
.chat-light .composer:focus-within { border-color: rgba(37, 99, 235, 0.4); outline: 2px solid #2563eb; outline-offset: 2px; }

.composer-input {
  flex: 1;
  resize: none;
  border: none;
  outline: none;
  background: transparent;
  font: inherit;
  line-height: 1.5;
  padding: 0.45rem 0;
  max-height: 160px;
  color: inherit;
}

.chat-dark .composer-input::placeholder { color: rgba(255, 255, 255, 0.4); }
.chat-light .composer-input::placeholder { color: rgba(0, 0, 0, 0.4); }

.composer-count {
  align-self: center;
  font-size: 0.75rem;
  opacity: 0.6;
}

.composer-send {
  flex-shrink: 0;
  width: 2.4rem;
  height: 2.4rem;
  border: none;
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  color: #ffffff;
  background: var(--accent-gradient);
  cursor: pointer;
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.composer-send:hover:not(:disabled) { transform: scale(1.06); }

.composer-send:disabled {
  opacity: 0.35;
  cursor: default;
}

.composer-send:focus-visible {
  outline: 2px solid var(--accent-light);
  outline-offset: 2px;
}

.dock-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 0.5rem;
  font-size: 0.75rem;
}

.chat-dark .dock-footer { color: rgba(255, 255, 255, 0.45); }
.chat-light .dock-footer { color: rgba(0, 0, 0, 0.5); }

.new-chat {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font: inherit;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  padding: 0.15rem 0.35rem;
  border-radius: 0.4rem;
  transition: color 0.2s ease;
}

.chat-dark .new-chat:hover { color: #93c5fd; }
.chat-light .new-chat:hover { color: #1d4ed8; }

.turnstile-container:empty { display: none; }

/* Block, not flex: the 'flexible' widget sizes itself to its container's width */
.turnstile-container {
  display: block;
  margin-bottom: 0.5rem;
}

@media (max-width: 768px) {
  .chat-page { padding: 0 0.75rem; }
  .chat-title { font-size: 1.6rem; }
  .bubble { max-width: 90%; }
  .dock-footer { flex-direction: column; gap: 0.25rem; }
}
</style>
