<template>
  <UModal
    v-model:open="open"
    title="Search the site"
    description="Search pages, sections, skills, experience and the resume"
    :ui="{ overlay: 'site-search-overlay', content: 'site-search-modal' }"
  >
    <template #content>
      <UCommandPalette
        v-model:search-term="term"
        :groups="groups"
        :fuse="fuse"
        :placeholder="placeholder"
        :loading="pending && hasTerm"
        :class="['site-search', { 'site-search--idle': !hasTerm, 'site-search--fading': fading }]"
        :ui="{
          input: 'site-search-input',
          label: 'site-search-label',
          item: 'site-search-item',
          empty: 'site-search-empty',
          footer: 'site-search-footer'
        }"
        @update:open="open = $event"
      >
        <!-- Title + breadcrumb only. The default label slot would also show the
             highlighted content match beside the title, Nuxt UI's suffixHtml. That
             would duplicate the snippet shown below it. -->
        <template #item-label="{ item, ui: slotUi }">
          <!-- eslint-disable-next-line vue/no-v-html -- same labelHtml the default slot renders -->
          <span v-if="item.labelHtml" data-slot="itemLabelBase" :class="slotUi.itemLabelBase()" v-html="item.labelHtml" />
          <span v-else data-slot="itemLabelBase" :class="slotUi.itemLabelBase()">{{ item.label }}</span>
          <span v-if="item.suffix" data-slot="itemLabelSuffix" :class="slotUi.itemLabelSuffix()">{{ item.suffix }}</span>
        </template>

        <template #item-description="{ item }">
          <!-- eslint-disable-next-line vue/no-v-html -- buildSnippet() escapes all text -->
          <span v-html="buildSnippet(item.description, term)" />
        </template>

        <template #empty>
          <span v-if="error">Search is unavailable right now.</span>
          <span v-else-if="pending">Loading…</span>
          <span v-else>No results for “{{ term.trim() }}”</span>
        </template>

        <template #footer>
          <div class="site-search-hints">
            <span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
            <span><kbd>↵</kbd> to open</span>
            <span><kbd>esc</kbd> to close</span>
          </div>
        </template>
      </UCommandPalette>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { SearchChunk } from '#shared/types/search'
import { escapeHtml } from '~/utils/safeMarkdown'

/**
 * Raycast-style site search. Opened from the navbar search bar, the `/` key or
 * Ctrl/⌘ K. Shows only the input until something is typed, then grouped results.
 * The panel grows out of the navbar's search bar when it opens. See "Opening
 * animation" below.
 * The index comes from /api/search-index, built by server/utils/searchIndex.ts, and
 * is fetched once, the first time the popup opens.
 */
const open = defineModel<boolean>('open', { default: false })
const term = ref('')
const hasTerm = computed(() => term.value.trim().length > 0)

// ---- Index ---------------------------------------------------------------
const index = useState<SearchChunk[] | null>('site-search-index', () => null)
const pending = ref(false)
const error = ref(false)

async function loadIndex() {
  if (index.value || pending.value) return
  pending.value = true
  error.value = false
  try {
    index.value = await $fetch<SearchChunk[]>('/api/search-index')
  } catch {
    error.value = true
  } finally {
    pending.value = false
  }
}

// ---- Results -------------------------------------------------------------
const GROUPS: { id: string, label: string, kind: SearchChunk['kind'], icon: string }[] = [
  { id: 'pages', label: 'Pages', kind: 'page', icon: 'i-heroicons-document-text' },
  { id: 'sections', label: 'Sections', kind: 'section', icon: 'i-heroicons-hashtag' },
  { id: 'skills', label: 'Skills', kind: 'skill', icon: 'i-heroicons-code-bracket' },
  { id: 'experience', label: 'Experience', kind: 'experience', icon: 'i-heroicons-briefcase' },
  { id: 'resume', label: 'Resume', kind: 'resume', icon: 'i-heroicons-document-arrow-down' }
]

// Nothing is listed until the visitor types. The palette then fuzzy-matches
// these items itself with Fuse.js and drops empty groups.
const groups = computed(() => {
  if (!hasTerm.value || !index.value) return []
  return GROUPS.map(group => ({
    id: group.id,
    label: group.label,
    items: index.value!
      .filter(chunk => chunk.kind === group.kind)
      .map(chunk => ({
        label: chunk.title,
        suffix: chunk.breadcrumb.join(' › '),
        description: chunk.content,
        content: chunk.content,
        icon: group.icon,
        onSelect: () => go(chunk)
      }))
  }))
})

const fuse = {
  fuseOptions: {
    includeMatches: true,
    ignoreLocation: true,
    threshold: 0.25,
    minMatchCharLength: 2,

    // The palette merges these with its own default keys, 'label' and 'suffix' at
    // weight 1 each, by concatenating the arrays, so the effective weights are
    // label 3, suffix 1 and content 0.5. The suffix is the breadcrumb.
    keys: [
      { name: 'label', weight: 2 },
      { name: 'content', weight: 0.5 }
    ]
  },
  resultLimit: 6
}

function go(chunk: SearchChunk) {
  open.value = false
  if (chunk.external) {
    window.open(chunk.to, '_blank', 'noopener')
  } else {
    navigateTo(chunk.to)
  }
}

// A short window of the chunk text around the first literal match, with the
// match marked, so it's clear why a result came up.
function buildSnippet(text: string | undefined, query: string) {
  if (!text) return ''
  const q = query.trim()
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (at < 0) return escapeHtml(text.slice(0, 160))
  const start = Math.max(0, at - 40)
  const end = Math.min(text.length, at + q.length + 120)
  return (start > 0 ? '…' : '')
    + escapeHtml(text.slice(start, at))
    + `<mark>${escapeHtml(text.slice(at, at + q.length))}</mark>`
    + escapeHtml(text.slice(at + q.length, end))
}

// ---- Rotating placeholder ------------------------------------------------
const PLACEHOLDERS = [
  'Looking for something?',
  'Search projects, skills and more…',
  'Try “TrueNAS” or “Python”…',
  'What are you curious about?',
  'Jump to a page or section…',
  'You look great today ;)'
]
const ROTATE_MS = 3500
const FADE_MS = 250

const placeholderIndex = ref(0)
const placeholder = computed(() => PLACEHOLDERS[placeholderIndex.value])
const fading = ref(false)
let rotateTimer: ReturnType<typeof setInterval> | undefined
let fadeTimer: ReturnType<typeof setTimeout> | undefined

const pickRandomOther = () => {
  let next = placeholderIndex.value
  while (next === placeholderIndex.value) next = Math.floor(Math.random() * PLACEHOLDERS.length)
  return next
}

function rotate() {
  if (hasTerm.value) return // placeholder isn't visible while typing
  fading.value = true
  fadeTimer = setTimeout(() => {
    placeholderIndex.value = pickRandomOther()
    fading.value = false
  }, FADE_MS)
}

function stopRotation() {
  clearInterval(rotateTimer)
  clearTimeout(fadeTimer)
  fading.value = false
}

watch(open, (isOpen) => {
  stopRotation()
  if (isOpen) {
    placeholderIndex.value = Math.floor(Math.random() * PLACEHOLDERS.length)
    rotateTimer = setInterval(rotate, ROTATE_MS)
    loadIndex()
  } else {
    term.value = ''
  }
})

// ---- Opening animation -----------------------------------------------------
// The panel starts exactly on top of the navbar's search bar, with the same position,
// size and corner radius. It grows into its place over a quarter second, fast at first
// and settling slowly. The origin is whichever trigger marked data-search-origin
// is on screen: the bar on desktop, the magnifier button on narrow screens.
// Position, size and radius are animated for real instead of scaled, so the text
// never stretches. The panel is clipped while it grows.
const OPEN_MS = 250
const OPEN_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

let openAnimation: Animation | undefined
let panelObserver: MutationObserver | undefined
let observerTimeout: ReturnType<typeof setTimeout> | undefined

// Dev-only note when the animation is skipped, so "nothing happens" has a reason
const logSkip = (why: string) => {
  if (import.meta.dev) console.info(`[site-search] open animation skipped: ${why}`)
}

function findOrigin(): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>('[data-search-origin]')) {
    if (el.getClientRects().length) return el
  }
  return null
}

function playOpenAnimation(panel: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return logSkip('reduced motion is on')
  const origin = findOrigin()
  if (!origin) return logSkip('no visible [data-search-origin] element')
  if (typeof panel.animate !== 'function') return logSkip('Element.animate is not available')

  const from = origin.getBoundingClientRect()
  const to = panel.getBoundingClientRect()
  if (!to.width || !to.height) return logSkip('the panel has no size yet')
  const fromRadius = getComputedStyle(origin).borderRadius
  const toRadius = getComputedStyle(panel).borderRadius

  // The panel is centred with `left: 50%` plus `translate: -50% 0`, so `left` is
  // the horizontal centre.
  const buildKeyframe = (r: DOMRect, radius: string) => ({
    left: `${r.left + r.width / 2}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    borderRadius: radius
  })

  panel.style.overflow = 'hidden'
  const animation = panel.animate(
    [
      { ...buildKeyframe(from, fromRadius), opacity: 0 },
      { opacity: 1, offset: 0.1 }, // appears in the first moments, as the bar fades out
      { ...buildKeyframe(to, toRadius), opacity: 1 }
    ],
    { duration: OPEN_MS, easing: OPEN_EASING }
  )
  openAnimation = animation
  const cleanUp = () => {
    panel.style.overflow = ''
    if (openAnimation === animation) openAnimation = undefined
  }
  animation.addEventListener('finish', cleanUp)
  animation.addEventListener('cancel', cleanUp)
}

// The panel is rendered by the dialog a moment after `open` turns true, so watch the
// page for it. A MutationObserver callback runs before the browser paints the
// change, so the panel never shows at its final spot for a frame before moving.
function stopWatchingForPanel() {
  panelObserver?.disconnect()
  panelObserver = undefined
  clearTimeout(observerTimeout)
}

function armOpenAnimation() {
  stopWatchingForPanel()
  const find = () => document.querySelector<HTMLElement>('.site-search-modal[data-state="open"]')
  const ready = find()
  if (ready) return playOpenAnimation(ready)

  panelObserver = new MutationObserver(() => {
    const panel = find()
    if (!panel) return
    stopWatchingForPanel()
    playOpenAnimation(panel)
  })
  panelObserver.observe(document.body, { childList: true, subtree: true })
  observerTimeout = setTimeout(() => {
    stopWatchingForPanel()
    logSkip('the panel never appeared')
  }, 1500)
}

watch(open, (isOpen) => {
  if (isOpen) armOpenAnimation()
  else stopWatchingForPanel()
})

// Typing makes results appear. Don't hold them back behind the animation
watch(hasTerm, (typing) => { if (typing) openAnimation?.finish() })

// ---- Shortcuts -----------------------------------------------------------
// `/` opens the search, except while typing somewhere or with another dialog open.
function onSlash(event: KeyboardEvent) {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.repeat || event.isComposing || open.value) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return
  if (document.querySelector('[role="dialog"][data-state="open"]')) return
  event.preventDefault()
  open.value = true
}

onMounted(() => window.addEventListener('keydown', onSlash))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onSlash)
  stopWatchingForPanel()
  stopRotation()
})

defineShortcuts({
  meta_k: {
    usingInput: true,
    handler: () => { open.value = !open.value }
  }
})
</script>

<!-- Not scoped: the modal is teleported to <body>, outside this component's
     root. Plain (unlayered) CSS also wins over Nuxt UI's Tailwind utilities. -->
<style>
.site-search-overlay {
  z-index: 1100; /* above the fixed navbar, which is at 1000 */
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

html.light .site-search-overlay {
  background: rgba(0, 0, 0, 0.45);
}

/* Raycast-like panel: wide, upper third of the screen, frosted */
.site-search-modal {
  z-index: 1101;
  top: 14vh;
  translate: -50% 0;
  width: calc(100vw - 2rem);
  max-width: 40rem;
  max-height: 70vh;
  border-radius: 14px;
  background: rgba(24, 24, 27, 0.9);
  backdrop-filter: blur(20px) saturate(1.4);
  -webkit-backdrop-filter: blur(20px) saturate(1.4);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 24px 64px rgba(0, 0, 0, 0.55);
}

html.light .site-search-modal {
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08), 0 24px 64px rgba(0, 0, 0, 0.15);
}

/* Opening is animated in script, so Nuxt UI's own scale-in is turned off. The script
   grows the panel out of the navbar's search bar. Nuxt UI's closing animation stays. */
.site-search-modal[data-state="open"] {
  animation: none;
}

@media (max-width: 640px) {
  .site-search-modal {
    top: 5rem;
  }
}

.site-search {
  max-height: inherit;
}

/* Input row */
/* Explicit padding: main.css's unlayered `* { padding: 0 }` reset beats Nuxt
   UI's padding utilities, which put the icon and the text on top of each other. */
.site-search-input > input {
  height: 3.5rem;
  padding-inline: 3rem 1rem;
  font-size: 1.0625rem;
}

.site-search-input > [data-slot="leading"] {
  padding-inline-start: 1.125rem;
}

.site-search-input > [data-slot="trailing"] {
  padding-inline-end: 1rem;
}

.site-search [data-slot="group"] {
  padding: 0.25rem;
}

/* Gap between the title and its breadcrumb. Nuxt UI spaces them with margins,
   which the same global reset removes with `margin: 0`. */
.site-search [data-slot="itemLabelSuffix"] {
  margin-inline-start: 0.6rem;
}

.site-search-input > input::placeholder {
  transition: opacity 0.25s ease;
}

.site-search--fading .site-search-input > input::placeholder {
  opacity: 0;
}

/* Nothing typed: just the bar */
.site-search--idle [data-slot="content"],
.site-search--idle [data-slot="footer"] {
  display: none;
}

/* Results */
.site-search-label {
  padding: 0.6rem 0.6rem 0.3rem;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ui-text-dimmed);
}

.site-search-item {
  padding: 0.55rem 0.6rem;
}

.site-search-item[data-highlighted]::before {
  background: rgba(96, 165, 250, 0.14);
}

html.light .site-search-item[data-highlighted]::before {
  background: var(--accent-tint);
}

.site-search-item[data-highlighted] [data-slot="itemLeadingIcon"] {
  color: var(--accent-light);
}

html.light .site-search-item[data-highlighted] [data-slot="itemLeadingIcon"] {
  color: var(--accent);
}

.site-search mark {
  background: transparent;
  color: var(--accent-light);
  font-weight: 600;
}

html.light .site-search mark {
  color: #2563eb;
}

.site-search-empty {
  padding: 1.5rem 1rem;
}

/* Footer hints */
.site-search-footer {
  padding: 0.5rem 0.875rem;
}

.site-search-hints {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  font-size: 0.72rem;
  color: var(--ui-text-dimmed);
}

.site-search-hints kbd {
  display: inline-block;
  min-width: 1.25rem;
  margin-right: 0.2rem;
  padding: 0.05rem 0.3rem;
  border-radius: 4px;
  font-family: inherit;
  font-size: 0.7rem;
  text-align: center;
  background: rgba(255, 255, 255, 0.08);
}

html.light .site-search-hints kbd {
  background: rgba(0, 0, 0, 0.06);
}

@media (max-width: 640px) {
  .site-search-footer {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-search-input > input::placeholder {
    transition: none;
  }
}
</style>
