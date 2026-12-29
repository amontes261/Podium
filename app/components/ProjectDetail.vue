<template>
  <div class="project-detail">
    <div class="project-container">
      <div class="content-wrapper">
        <div class="content-card-container">
          <article class="project-content-card" ref="contentCard">
            <!-- Header Section -->
            <div class="project-header">
              <div class="header-content">
                <div class="project-icon-wrapper" :class="{ 'has-surround': iconSurround }">
                  <img 
                    :src="projectIcon"
                    alt="" 
                    class="project-icon"
                  />
                </div>
                <div class="header-text">
                  <h1 class="project-name text-gradient">{{ projectTitle }}</h1>
                  <div v-if="projectSubtitle" class="project-subtitle"><i>{{projectSubtitle }}</i></div>
                  <div v-if="activeMetaText" class="project-meta">
                    <span v-if="activeMetaIcon && isEmoji(activeMetaIcon)" class="meta-emoji">{{ activeMetaIcon }}</span>
                    <Icon v-else-if="activeMetaIcon" :name="activeMetaIcon" class="meta-icon" />
                    <span>{{ activeMetaText }}</span>
                  </div>
                </div>
              </div>
            </div>

            <hr class="divider" />

            <!-- View mode toggle -->
            <div v-if="showViewToggle" class="view-toggle-wrapper">
              <SegmentedControl v-model="viewMode" :options="viewModes" label="Article length" />
            </div>

            <!-- Inline Table of Contents -->
            <div v-if="showToc && sections.length > 0" class="toc-inline-wrapper">
              <button type="button" class="toc-inline-toggle" :aria-expanded="tocExpanded" aria-controls="article-contents" @click="tocExpanded = !tocExpanded">
                <span class="toc-inline-label"><strong>Jump to Section</strong></span>
                <Icon :name="tocExpanded ? 'heroicons:chevron-up' : 'heroicons:chevron-down'" class="toc-inline-chevron" />
              </button>
              <Transition name="toc-expand">
                <nav v-if="tocExpanded" id="article-contents" class="toc-inline-nav" aria-label="Jump to section">
                  <a
                    v-for="section in sections"
                    :key="section.id"
                    :href="`#${section.id}`"
                    class="toc-inline-link"
                    :class="{ active: activeSection === section.id }"
                    @click.prevent="handleTocClick(section.id)"
                  >
                    {{ section.title }}
                  </a>
                </nav>
              </Transition>
            </div>

            <slot />
          </article>

          <!-- Related Items -->
          <slot name="related" />

          <!-- Comments Section -->
          <CommentSection v-if="projectSlug" :project-slug="projectSlug" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Imported explicitly: a new utils/ file isn't auto-imported until the dev server restarts
import { copyToClipboard } from '~/utils/clipboard'
import { useIsDark } from '~/composables/useIsDark'
const isDark = useIsDark()

interface Section {
  id: string
  title: string
}

interface Props {
  projectTitle: string
  projectSubtitle?: string
  projectIconDark?: string
  projectIconLight?: string
  projectIcon?: string
  iconSurround?: boolean
  projectSlug?: string
  metaIcon?: string
  metaText?: string
  metaByView?: Record<string, { icon?: string; text?: string }>
  showViewToggle?: boolean
  showToc?: boolean
  sections?: Section[]
}

const props = withDefaults(defineProps<Props>(), {
  showToc: true,
  sections: () => []
})

const tocExpanded = ref(false)
const activeSection = ref('')
const contentCard = ref<HTMLElement | null>(null)

// View mode: extended or summarized
const route = useRoute()
const router = useRouter()
const viewMode = ref<'extended' | 'summarized'>(
  route.query.view === 'summarized' ? 'summarized' : 'extended'
)
provide('viewMode', viewMode)

const viewModes = [
  { label: 'Extended', value: 'extended' as const },
  { label: 'Summarized', value: 'summarized' as const }
]

watch(viewMode, (mode) => {
  const query = { ...route.query }
  if (mode === 'summarized') {
    query.view = 'summarized'
  } else {
    delete query.view
  }
  router.replace({ query })
})

const activeMetaIcon = computed(() => {
  if (props.metaByView && props.metaByView[viewMode.value]?.icon) return props.metaByView[viewMode.value]!.icon!
  return props.metaIcon || ''
})

const activeMetaText = computed(() => {
  if (props.metaByView && props.metaByView[viewMode.value]?.text) return props.metaByView[viewMode.value]!.text!
  return props.metaText || ''
})

const projectIcon = computed(() => {
  if (props.projectIconDark && props.projectIconLight) {
    return isDark.value ? props.projectIconDark : props.projectIconLight
  }
  return props.projectIcon || ''
})

// Check if a string is an emoji rather than a heroicon/icon name
function isEmoji(str: string): boolean {
  // Icon names follow the pattern "prefix:name" with only ASCII chars
  if (str.includes(':') && /^[a-zA-Z0-9][a-zA-Z0-9_-]*:[a-zA-Z0-9_-]+$/.test(str)) return false

  return /[^\x00-\x7F]/.test(str) // If it contains non-ASCII characters, it's likely an emoji
}

// Jumping to a section uses our own scroll animation instead of `behavior: 'smooth'`,
// whose length is picked by the browser, so long jumps take close to a second. The
// duration scales with the distance between these two limits.
const SCROLL_MIN_MS = 180
const SCROLL_MAX_MS = 400
let scrollFrame = 0
let stopScroll: (() => void) | null = null

const animateScrollTo = (target: number) => {
  stopScroll?.() // Finish off any animation still running, and its listeners, before starting another
  const maxTop = document.documentElement.scrollHeight - window.innerHeight
  const end = Math.max(0, Math.min(target, maxTop))
  const start = window.scrollY
  const distance = end - start
  if (Math.abs(distance) < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo(0, end)
    return
  }

  const duration = Math.min(SCROLL_MAX_MS, Math.max(SCROLL_MIN_MS, Math.abs(distance) * 0.2))
  const startTime = performance.now()
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

  // Grabbing the page with wheel, touch or keys stops the animation so it never fights the reader
  const stop = () => {
    cancelAnimationFrame(scrollFrame)
    window.removeEventListener('wheel', stop)
    window.removeEventListener('touchstart', stop)
    window.removeEventListener('keydown', stop)
    if (stopScroll === stop) stopScroll = null
  }
  stopScroll = stop
  window.addEventListener('wheel', stop, { passive: true })
  window.addEventListener('touchstart', stop, { passive: true })
  window.addEventListener('keydown', stop)

  const step = (now: number) => {
    const progress = Math.min(1, (now - startTime) / duration)
    window.scrollTo(0, start + distance * ease(progress))
    if (progress < 1) {
      scrollFrame = requestAnimationFrame(step)
    } else {
      stop()
    }
  }
  scrollFrame = requestAnimationFrame(step)
}

const scrollToSection = (id: string) => {
  const element = document.getElementById(id)
  if (element) {
    const offset = 100
    const elementPosition = element.getBoundingClientRect().top
    const offsetPosition = elementPosition + window.pageYOffset - offset

    animateScrollTo(offsetPosition)
    activeSection.value = id
  }
}

// The contents list closes first, taking 0.25s. Then the page scrolls. The scroll waits for
// the list to finish closing because closing it moves everything below it up, and the
// target position is measured when the scroll starts.
const handleTocClick = (id: string) => {
  tocExpanded.value = false
  setTimeout(() => {
    scrollToSection(id)
  }, 300)
}

onBeforeUnmount(() => stopScroll?.())

// Track active section on scroll
onMounted(() => {
  const handleScroll = () => {
    const sections = props.sections
    const scrollPosition = window.scrollY + 150
    
    for (let i = sections.length - 1; i >= 0; i--) {
      const element = document.getElementById(sections[i]!.id)
      if (element && element.offsetTop <= scrollPosition) {
        activeSection.value = sections[i]!.id
        break
      }
    }
  }
  
  // Auto-close TOC on mobile when window is resized
  const handleResize = () => {
    if (window.innerWidth <= 768 && tocExpanded.value) {
      tocExpanded.value = false
    }
  }
  
  window.addEventListener('scroll', handleScroll)
  window.addEventListener('resize', handleResize)
  
  // Scroll to section if URL has a hash fragment
  const hash = window.location.hash.slice(1)
  if (hash) {
    setTimeout(() => {
      scrollToSection(hash)
    }, 300)
  }

  // Handle hash changes on already-loaded page
  const handleHashChange = () => {
    const newHash = window.location.hash.slice(1)
    if (newHash) {
      scrollToSection(newHash)
    }
  }

  window.addEventListener('hashchange', handleHashChange)

  // Inject permalink icons into each h2 inside a section with an id
  if (contentCard.value) {
    const headings = contentCard.value.querySelectorAll('section[id] > h2')
    headings.forEach((el) => {
      const h2 = el as HTMLElement
      const section = h2.parentElement
      if (!section?.id) return

      const link = document.createElement('a')
      link.className = 'heading-permalink'
      link.href = `#${section.id}`
      link.setAttribute('aria-label', `Copy link to ${h2.textContent}`)
      link.innerHTML = `<svg class="permalink-icon permalink-copy" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><svg class="permalink-icon permalink-check" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`

      link.addEventListener('click', async (e) => {
        e.preventDefault()
        e.stopImmediatePropagation() // Don't let the in-page hash handler below also scroll to the section
        const basePath = window.location.pathname.endsWith('/') ? window.location.pathname : window.location.pathname + '/'
        const url = `${window.location.origin}${basePath}${window.location.search}#${section.id}`

        if (!(await copyToClipboard(url))) return
        link.classList.add('copied')
        setTimeout(() => link.classList.remove('copied'), 2000)
      })

      h2.style.display = 'flex'
      h2.style.alignItems = 'center'
      h2.style.gap = '0.5rem'
      h2.appendChild(link)
    })
  }

  // Intercept in-page hash link clicks for smooth scrolling with offset
  if (contentCard.value) {
    // The copy-link icons above are hash links too, but they only copy
    contentCard.value.querySelectorAll('a[href^="#"]:not(.heading-permalink)').forEach((el) => {
      el.addEventListener('click', (e) => {
        const href = el.getAttribute('href')
        if (!href) return
        const id = href.slice(1)
        if (!id) return
        e.preventDefault()
        scrollToSection(id)

        // Keep Vue Router's history.state
        history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}#${id}`)
      })
    })
  }
  
  onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('hashchange', handleHashChange)
  })
})
</script>

<style scoped>
.project-detail {
  min-height: calc(100vh - 80px);
  padding: 6rem 2rem 2rem 2rem;
}

.project-container {
  max-width: 1600px;
  margin: 0 auto;
}

.project-header {
  padding: 0 0 2rem 0;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 2rem;
}

.project-icon-wrapper {
  width: 120px;
  height: 120px;
  flex-shrink: 0;
}

/* Optional "app icon" tile around the icon: set `iconSurround: true` in the page's
   front matter. Without it the icon is shown on its own. */
.project-icon-wrapper.has-surround {
  border-radius: 1.5rem;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.project-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.header-text {
  flex: 1;
}

.project-name {
  font-size: clamp(2rem, 4vw, 3rem);
  font-weight: 700;
  margin: 0 0 0.5rem 0;
  line-height: 1.2;
}

.project-subtitle {
  font-size: clamp(1rem, 2vw, 1.25rem);
  opacity: 0.7;
  margin: 0;
}

.project-meta {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.875rem;
  opacity: 0.45;
  margin: 0.5rem 0 0 0;
}

.meta-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.meta-emoji {
  font-size: 0.9rem;
  line-height: 1;
  flex-shrink: 0;
}

.divider {
  height: 1px;
  margin: 0 0 2rem 0;
}

.view-toggle-wrapper {
  display: flex;
  justify-content: center;
  margin: 1.5rem 0 0 0;
}

.content-wrapper {
  position: relative;
  width: 100%;
  display: flex;
  justify-content: center;
}

.content-card-container {
  position: relative;
  width: 100%;
  max-width: 1200px;
  /* transform only. `all` also animated max-width, so any momentary viewport
     resize visibly re-grew the card. Arc on macOS does such a resize on tab switch. */
  transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.project-content-card {
  position: relative;
  padding: 4rem;
  border-radius: 1.5rem;
  border: 1px solid;
  z-index: 2;
  width: 100%;
}

/* ── Inline Table of Contents ── */
.toc-inline-wrapper {
  width: 26%;
  /* keeps "JUMP TO SECTION" and the chevron on one line when the card is narrow */
  min-width: 14rem;
  margin: 1.5rem auto 0 auto;
  border: 1px solid rgba(128, 128, 128, 0.2);
  border-radius: 0.75rem;
  overflow: hidden;
}

.toc-inline-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0.75rem 1.25rem;
  border: none;
  background: none;
  cursor: pointer;
  color: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.toc-inline-toggle:hover {
  opacity: 0.9;
}

.toc-inline-chevron {
  width: 18px;
  height: 18px;
  transition: transform 0.2s;
}

.toc-inline-label {
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 0.8rem;
}

.toc-inline-nav {
  display: flex;
  flex-direction: column;
  padding: 0 0.75rem 0.75rem;
}

.toc-inline-link {
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  text-decoration: none;
  font-size: 0.9rem;
  transition: all 0.15s ease;
  color: inherit;
  opacity: 0.55;
}

.toc-inline-link:hover {
  opacity: 1;
  background-color: rgba(59, 130, 246, 0.08);
}

.toc-inline-link.active {
  opacity: 1;
  color: var(--accent);
  font-weight: 600;
  background-color: var(--accent-tint);
}

.toc-expand-enter-active,
.toc-expand-leave-active {
  transition: all 0.25s ease;
  overflow: hidden;
}

.toc-expand-enter-from,
.toc-expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.toc-expand-enter-to,
.toc-expand-leave-from {
  opacity: 1;
  max-height: 600px;
}

@media (max-width: 768px) {
  .toc-inline-wrapper {
    width: 64%;
  }
}

.project-content-card :deep(h2) {
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 600;
  margin: 2rem 0 0 0;
  scroll-margin-top: 100px;
}

.project-content-card :deep(section) {
  scroll-margin-top: 100px;
}

/* Search results link straight to ### subsections too */
.project-content-card :deep(h3) {
  scroll-margin-top: 100px;
}

.project-content-card :deep(section + section) {
  border-top: 1px solid rgba(128, 128, 128, 0.2);
  margin-top: 2rem;
}

.project-content-card :deep(h3) {
  font-size: clamp(1.25rem, 2.5vw, 1.5rem);
  font-weight: 600;
  margin: 1rem 0;
}

.project-content-card :deep(p) {
  font-size: 1.125rem;
  font-weight: var(--prose-weight);
  line-height: 1.7;
  margin: 0.25rem 0 1.5rem 0;
  opacity: var(--prose-opacity);
}

.project-content-card :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 1rem;
  margin: 1rem 0 0 ;
}

.project-content-card :deep(ul),
.project-content-card :deep(ol) {
  margin: 1rem 0;
  padding-left: 2.5rem;
}

.project-content-card :deep(ul) {
  list-style-type: disc;
}

.project-content-card :deep(ol) {
  list-style-type: decimal;
}

.project-content-card :deep(li) {
  font-size: 1.125rem;
  font-weight: var(--prose-weight);
  line-height: 1.7;
  margin: 0.5rem 0;
  opacity: var(--prose-opacity);
}

/* Emphasis and links inside the article's paragraphs, lists and tables stay a clear
   step above the body weight. Scoped to those elements so the page header, the
   contents list and the buttons keep their own weights. */
.project-content-card :deep(:is(p, li, td) :is(strong, b)) {
  font-weight: var(--prose-strong-weight);
}

.project-content-card :deep(:is(p, li, td) :is(em, i)) {
  font-weight: var(--prose-italic-weight);
}

.project-content-card :deep(:is(p, li, td) a) {
  font-weight: var(--prose-link-weight);
}

.project-content-card :deep(a) {
  color: cornflowerblue;
  text-decoration: none;
  transition: opacity 0.2s ease;
}

.project-content-card :deep(a:hover) {
  opacity: 0.8;
}

.project-content-card :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1.5rem 0;
  font-size: 1rem;
}

.project-content-card :deep(th),
.project-content-card :deep(td) {
  padding: 0.65rem 1rem;
  text-align: left;
  border: 1px solid;
}

.project-content-card :deep(tfoot td) {
  font-weight: 600;
}

.project-content-card :deep(.heading-permalink) {
  color: cornflowerblue;
  opacity: 0;
  transition: opacity 0.2s ease, color 0.3s ease;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  align-self: center;
  line-height: 1;
}

.project-content-card :deep(h2:hover .heading-permalink) {
  opacity: 1;
}

.project-content-card :deep(.heading-permalink:hover) {
  opacity: 0.8;
}

.project-content-card :deep(.heading-permalink.copied) {
  color: #22c55e;
  opacity: 1;
}

.project-content-card :deep(.permalink-check) {
  display: none;
}

.project-content-card :deep(.heading-permalink.copied .permalink-copy) {
  display: none;
}

.project-content-card :deep(.heading-permalink.copied .permalink-check) {
  display: inline;
}

@media (max-width: 1024px) {
  .project-content-card {
    padding: 2rem;
  }
}

@media (max-width: 768px) {
  .project-detail {
    padding: 5rem 1rem 1rem 1rem;
  }
  
  .header-content {
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    text-align: center;
  }

  .project-meta {
    justify-content: center;
  }
  
  .project-icon-wrapper {
    width: 200px;
    height: 200px;
  }
  
  .content-card-container {
    max-width: 100%;
  }
  
  .project-content-card {
    padding: 2rem;
  }
}
</style>
