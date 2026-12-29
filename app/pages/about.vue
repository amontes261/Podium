<template>
  <div>
    <Head>
      <Title>About | AM</Title>
      <Meta name="description" content="Background, experience & skills." />
    </Head>
    
    <div class="about-page">
      <article class="about-article">
        <div class="article-content">
          <h1 class="article-title text-gradient">{{ intro?.title }}</h1>
          <div class="content-with-image">
            <ContentRenderer
              v-if="intro"
              :value="intro"
              :prose="false"
              :components="contentComponents"
              class="text-content"
            />

            <div class="image-wrapper">
              <NuxtImg 
                :src="intro?.image" 
                :alt="intro?.imageAlt" 
                class="about-image"
                @mousemove="photoTilt.onMove"
                @mouseleave="photoTilt.onLeave"
              />
            </div>
          </div>

        </div>
      </article>

      <hr class="section-divider" />

      <section id="skills" class="skills-section">
        <h2 class="skills-heading text-gradient">Tech I've Used</h2>

        <!-- Category switcher, with the same sliding-pill pattern as My Journey -->
        <div class="skills-filter-wrapper">
          <SegmentedControl
            v-model="selectedSkillFilter"
            class="skills-filter"
            :options="skillFilters"
            label="Skill categories"
          />
        </div>

        <!-- Tiered rows: the row a skill sits in is its proficiency -->
        <div ref="tiersEl" class="skill-tiers">
          <div
            v-for="tier in skillTiers"
            :key="tier.value"
            class="skill-tier"
            :class="'tier-' + tier.value"
            :data-tier="tier.value"
          >
            <div class="skill-tier-label">
              <span class="skill-meter" aria-hidden="true">
                <span
                  v-for="n in 3"
                  :key="n"
                  class="skill-meter-dot"
                  :class="{ 'filled': n <= tier.strength }"
                ></span>
              </span>
              <span>{{ tier.label }}</span>
            </div>
            <ul class="skill-pills">
              <li v-for="skill in tier.skills" :key="skill" class="skill-pill">{{ skill }}</li>

              <!-- Pills that just dropped out stay for a moment, pinned where they were,
                   and fade away while the rest slide over. -->
              <li
                v-for="gone in leavingPills[tier.value] ?? []"
                :key="'leaving-' + gone.name"
                class="skill-pill skill-pill-leaving"
                aria-hidden="true"
                :style="{ left: gone.x + 'px', top: gone.y + 'px', width: gone.w + 'px', height: gone.h + 'px' }"
              >{{ gone.name }}</li>
            </ul>
          </div>
        </div>

        <!-- AWS has no proficiency levels, so it lives outside the tier system -->
        <div class="aws-services">
          <h3 class="aws-services-title">AWS Services I've Worked With</h3>

          <!-- Easter egg: the pills can be dragged & thrown around the strip -->
          <ul ref="awsListEl" class="skill-pills" :class="{ 'pills-physics': awsPillsActive }">
            <li v-for="service in awsServices" :key="service" class="skill-pill" :style="{ '--dot-color': getTagColor(service) }">
              <span class="aws-dot" aria-hidden="true"></span>
              {{ service }}
            </li>
          </ul>

          <!-- Space is always reserved, so nothing below jumps when the button appears -->
          <div class="aws-reset-row">
            <button
              type="button"
              class="aws-reset-btn"
              :class="{ 'is-visible': awsPillsMoved }"
              :tabindex="awsPillsMoved ? 0 : -1"
              :aria-hidden="!awsPillsMoved"
              @click="resetAwsPills"
            >
              <Icon name="heroicons:arrow-path" class="aws-reset-icon" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </section>

      <hr class="section-divider" />

      <section id="journey" class="timeline-section">
        <h2 class="timeline-heading text-gradient">My Journey</h2>
        
        <div class="timeline-filter-wrapper">
          <SegmentedControl
            v-model="selectedTimelineFilter"
            :options="timelineFilters"
            label="Filter journey"
          />
        </div>

        <Timeline :items="filteredTimelineItems" :filter="selectedTimelineFilter" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import ExternalLink from '~/components/ExternalLink'
import { useFloatingPills } from '~/composables/useFloatingPills'
import { createMouseTilt } from '~/utils/tilt'


const { getTagColor } = useTagColors()

// Intro text + photo come from content/about/index.md
const { data: intro } = await useAsyncData('about-intro', () =>
  queryCollection('about').first()
)

const contentComponents = { a: ExternalLink }

type SkillLevel = 'strong' | 'intermediate' | 'weak'

interface SkillTag {
  name: string
  level: SkillLevel
}

interface SkillCategory {
  key: string
  label: string
  tags: SkillTag[]
}

// Display order of the tiers. `strength` drives the 3-dot meter
const skillLevels: { value: SkillLevel; label: string; strength: number }[] = [
  { value: 'strong', label: 'Proficient', strength: 3 },
  { value: 'intermediate', label: 'Intermediate', strength: 2 },
  { value: 'weak', label: 'Familiar', strength: 1 },
]

// Skill data lives in content/about/skills.yml, grouped by tier for easy editing.
// flatten it back into tagged skills for the switcher below
const { data: skillsData } = await useAsyncData('about-skills', () =>
  queryCollection('skills').first()
)

const skillCategories = computed<SkillCategory[]>(() =>
  (skillsData.value?.categories ?? []).map(c => ({
    key: c.key,
    label: c.label,
    tags: [
      ...c.proficient.map(name => ({ name, level: 'strong' as const })),
      ...c.intermediate.map(name => ({ name, level: 'intermediate' as const })),
      ...c.familiar.map(name => ({ name, level: 'weak' as const })),
    ],
  }))
)

// Shown as its own strip under the tiers. Dot color comes from useTagColors
const awsServices = computed(() => skillsData.value?.aws ?? [])

// Easter egg: floating & throwable AWS pills
const awsListEl = ref<HTMLElement | null>(null)
const { active: awsPillsActive, anyMoved: awsPillsMoved, reset: resetAwsPills } = useFloatingPills(awsListEl)

const skillFilters = computed(() => [
  { label: 'All', value: 'all' },
  ...skillCategories.value.map(c => ({ label: c.label, value: c.key })),
])

const selectedSkillFilter = ref('all')

// Skills for the selected category or for every category, grouped into tiers
const skillTiers = computed(() => {
  const tags = selectedSkillFilter.value === 'all'
    ? skillCategories.value.flatMap(c => c.tags)
    : skillCategories.value.find(c => c.key === selectedSkillFilter.value)?.tags ?? []

  return skillLevels
    .map(level => ({
      ...level,
      skills: tags
        .filter(t => t.level === level.value)
        .map(t => t.name)
        .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })),
    }))
    .filter(tier => tier.skills.length > 0)
})

// --- Smooth category switching ----------------------------------------------
// Pills have stable keys, so a pill that stays visible is the same element before and
// after a switch. Before the DOM changes, every pill's position is recorded. Pills that
// are about to drop out are re-rendered as "leaving" copies pinned at their recorded
// spot. They fade out and are then removed. The pills that stay slide from their
// old spot to the new one. All of it is driven from those recorded positions with the
// Web Animations API, so nothing depends on when Vue removes an element. Pill moves
// are measured against their own row, so they stay correct while the rows above them
// are still resizing.
const tiersEl = ref<HTMLElement | null>(null)
const SKILL_ANIM: KeyframeAnimationOptions = {
  duration: 450,
  easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
}
const LEAVE_MS = 260

interface PillBox { x: number; y: number; w: number; h: number }
interface SkillSnapshot {
  box: number
  tiers: Map<string, number>
  pills: Map<string, PillBox>
}

const leavingPills = ref<Record<string, (PillBox & { name: string })[]>>({})
let leavingTimer: ReturnType<typeof setTimeout> | undefined
let skillSnapshot: SkillSnapshot | null = null
let skillAnims: Animation[] = []

onBeforeUnmount(() => clearTimeout(leavingTimer))

const buildPillKey = (tier: HTMLElement, pill: HTMLElement) =>
  `${tier.dataset.tier}|${pill.textContent?.trim()}`

// Pill position inside its own row, including any animation currently running
const measurePillBox = (pill: HTMLElement): PillBox => {
  const list = pill.parentElement as HTMLElement
  const p = pill.getBoundingClientRect()
  const l = list.getBoundingClientRect()
  return { x: p.left - l.left, y: p.top - l.top, w: pill.offsetWidth, h: pill.offsetHeight }
}

// Pills that are actually part of the current list, not the fading "leaving" copies
const getLivePills = (box: HTMLElement) =>
  Array.from(box.querySelectorAll<HTMLElement>('.skill-tier')).flatMap(tier =>
    Array.from(tier.querySelectorAll<HTMLElement>('.skill-pill:not(.skill-pill-leaving)'))
      .map(pill => ({ tier, pill }))
  )

const animateSkillSwitch = () => {
  const box = tiersEl.value
  const snap = skillSnapshot
  skillSnapshot = null
  if (!box || !snap) return

  // Read everything first: starting an animation changes the layout being measured
  const entering: HTMLElement[] = []
  const moves = getLivePills(box).flatMap(({ tier, pill }) => {
    const from = snap.pills.get(buildPillKey(tier, pill))
    if (!from) {
      entering.push(pill)
      return []
    }
    const to = measurePillBox(pill)
    const dx = from.x - to.x
    const dy = from.y - to.y
    return Math.abs(dx) > 1 || Math.abs(dy) > 1 ? [{ pill, dx, dy }] : []
  })
  const resizes = [
    { el: box, from: snap.box, to: box.offsetHeight },
    ...Array.from(box.querySelectorAll<HTMLElement>('.skill-tier')).map(tier => ({
      el: tier,
      from: snap.tiers.get(tier.dataset.tier ?? '') ?? tier.offsetHeight,
      to: tier.offsetHeight,
    })),
  ]

  for (const { pill, dx, dy } of moves) {
    skillAnims.push(
      pill.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        SKILL_ANIM
      )
    )
  }

  // New pills fade in once the others have started to slide
  for (const pill of entering) {
    skillAnims.push(
      pill.animate(
        [
          { opacity: 0, transform: 'scale(0.85)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 300, delay: 150, easing: 'ease', fill: 'backwards' }
      )
    )
  }

  for (const { el, from, to } of resizes) {
    if (Math.abs(from - to) < 1) continue
    el.style.overflow = 'hidden'
    const anim = el.animate([{ height: `${from}px` }, { height: `${to}px` }], SKILL_ANIM)
    const cleanUp = () => { el.style.overflow = '' }
    anim.onfinish = cleanUp
    anim.oncancel = cleanUp
    skillAnims.push(anim)
  }
}

// Runs before Vue patches the DOM, so the snapshot still has the old layout
watch(selectedSkillFilter, async () => {
  const box = tiersEl.value
  if (!box || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const pills = new Map(
    getLivePills(box).map(({ tier, pill }) => [buildPillKey(tier, pill), measurePillBox(pill)] as const)
  )
  skillSnapshot = {
    box: box.offsetHeight,
    tiers: new Map(
      Array.from(box.querySelectorAll<HTMLElement>('.skill-tier'))
        .map(tier => [tier.dataset.tier ?? '', tier.offsetHeight] as const)
    ),
    pills,
  }

  // Pills in the old list that are not in the new one become "leaving" copies pinned at
  // the spot they were in. They are rendered in this same update and dropped after the fade
  const stillShown = new Set(
    skillTiers.value.flatMap(tier => tier.skills.map(name => `${tier.value}|${name}`))
  )
  const gone: Record<string, (PillBox & { name: string })[]> = {}
  for (const [key, pillPos] of pills) {
    if (stillShown.has(key)) continue
    const split = key.indexOf('|')
    const tierValue = key.slice(0, split)
    ;(gone[tierValue] ??= []).push({ name: key.slice(split + 1), ...pillPos })
  }
  leavingPills.value = gone
  clearTimeout(leavingTimer)
  leavingTimer = setTimeout(() => { leavingPills.value = {} }, LEAVE_MS)

  // Measured first, so a click in the middle of an animation continues from where
  // things visually are
  skillAnims.forEach(anim => anim.cancel())
  skillAnims = []

  await nextTick()
  animateSkillSwitch()
})

const photoTilt = createMouseTilt({ maxDeg: 10 })

const timelineFilters = [
  { label: 'All', value: 'all' },
  { label: 'Employment', value: 'employment' },
  { label: 'School', value: 'school' }
]

const selectedTimelineFilter = ref('all')

// Timeline entries live in content/about/journey.yml. Bullet lists are turned back
// into the <ul> HTML string that <Timeline> renders with v-html.
const { data: journeyData } = await useAsyncData("about-journey", () =>
  queryCollection("journey").first()
)

const toList = (bullets: string[]) => `<ul>${bullets.map(b => `<li>${b}</li>`).join("")}</ul>`

const timelineItems = computed(() =>
  (journeyData.value?.entries ?? []).map(entry => ({
    ...entry,
    details: entry.details.map(d =>
      d.bullets
        ? { description: toList(d.bullets), category: d.category }
        : { subtitle: d.subtitle, category: d.category }
    ),
  }))
)

const filteredTimelineItems = computed(() => {
  if (selectedTimelineFilter.value === 'all') return timelineItems.value
  return timelineItems.value.filter(item =>
    item.category === selectedTimelineFilter.value || item.category === 'all'
  )
})
</script>

<style scoped>
.about-page {
  min-height: calc(100vh - 80px);
  padding: 2rem;
}

.about-article {
  max-width: 1200px;
  margin: 0 auto;
  padding-bottom: 2rem;
}

.article-title {
  font-size: clamp(2.5rem, 4vw, 3.5rem);
  font-weight: 700;
  margin-bottom: 2.5rem;
  white-space: nowrap;
  text-align: center;
}

.content-with-image {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 3rem;
  align-items: center;
}

.text-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* Intro paragraphs are rendered from Markdown, so they're reached with :deep() */
.text-content :deep(p) {
  font-size: 1.125rem;
  font-weight: var(--prose-weight);
  line-height: 1.8;
  opacity: var(--prose-opacity);
}

.text-content :deep(strong),
.text-content :deep(b) {
  font-weight: var(--prose-strong-weight);
}

.text-content :deep(em),
.text-content :deep(i) {
  font-weight: var(--prose-italic-weight);
}

.text-content :deep(p a) {
  font-weight: var(--prose-link-weight);
  color: cornflowerblue;
  text-decoration: none;
  transition: opacity 0.2s ease;
}

.text-content :deep(p a:hover) {
  opacity: 0.8;
}

.image-wrapper {
  position: sticky;
  top: 120px;
}

.about-image {
  width: 100%;
  height: auto;
  border-radius: 2rem;
  transition: all 0.1s ease;
  transform-style: preserve-3d;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

@media (max-width: 968px) {
  .content-with-image {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  
  .article-title {
    text-align: center;
  }
  
  .image-wrapper {
    position: relative;
    top: 0;
    order: -1;
    max-width: 280px;
    margin: 0 auto;
  }
}

@media (max-width: 768px) {
  .about-page {
    padding: 2rem 1rem;
  }
  
  .text-content :deep(p) {
    font-size: 1rem;
  }
  
  .image-wrapper {
    max-width: 240px;
  }
}

/* ── Section dividers ── */
.section-divider {
  border: none;
  height: 1px;
  background-color: rgb(128, 128, 128);
  max-width: 1200px;
  margin: 2rem auto;
}

/* ── Skills section ── */
.skills-section {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 0 3rem 0;
}

.skills-heading {
  font-size: clamp(2.5rem, 4vw, 3.5rem);
  font-weight: 700;
  margin-bottom: 1rem;
  text-align: center;
}

/* Category switcher: a little less padding than the other sliders, and dimmed text on
   the categories that aren't selected */
.skills-filter-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 2rem;
}

.skills-filter {
  --segment-padding: 0.5rem 1.25rem;
}

.layout-dark .skills-filter {
  --segment-color: rgba(255, 255, 255, 0.6);
}

.layout-light .skills-filter {
  --segment-color: rgba(0, 0, 0, 0.6);
}

/* Tiered rows */
.skill-tiers {
  display: flex;
  flex-direction: column;
  position: relative;
}

/* Rows stay flat with faint dividers. The pills carry the tier color */
.skill-tier {
  display: grid;
  grid-template-columns: 150px 1fr;
  gap: 1.5rem;
  align-items: start;
  padding: 1.25rem 0;
  border-bottom: 1px solid;
}

.layout-dark .skill-tier {
  border-color: rgba(255, 255, 255, 0.04);
}

.layout-light .skill-tier {
  border-color: rgba(0, 0, 0, 0.05);
}

.skill-tier:last-child {
  border-bottom: none;
}

.skill-tier-label {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  /* line up with the first row of pills */
  min-height: 2rem;
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.layout-dark .skill-tier-label {
  color: rgba(255, 255, 255, 0.7);
}

.layout-light .skill-tier-label {
  color: rgba(0, 0, 0, 0.65);
}

.skill-meter {
  display: inline-flex;
  gap: 3px;
}

.skill-meter-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.layout-dark .skill-meter-dot {
  background-color: #3f3f46;
}

.layout-light .skill-meter-dot {
  background-color: #d4d4d8;
}

.layout-dark .skill-meter-dot.filled {
  background-color: var(--accent-light);
}

.layout-light .skill-meter-dot.filled {
  background-color: var(--accent);
}

.skill-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
  /* positioning context for the leaving pills in .skill-pill-leaving */
  position: relative;
}

.skill-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  border: 1px solid;
  font-size: 0.85rem;
  font-weight: 500;
  /* The hover grow uses `scale`, not `transform`, so it doesn't fight the `transform`
     animation that slides pills when the category changes. */
  transition: scale 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.layout-dark .skill-pill {
  background-color: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.85);
}

.layout-light .skill-pill {
  background-color: rgba(0, 0, 0, 0.02);
  border-color: rgba(0, 0, 0, 0.1);
  color: rgba(0, 0, 0, 0.8);
}

.skill-pill:hover {
  scale: 1.05;
}

.layout-dark .skill-pill:hover {
  color: var(--accent-light);
  border-color: rgba(96, 165, 250, 0.5);
}

.layout-light .skill-pill:hover {
  color: var(--accent);
  border-color: rgba(59, 130, 246, 0.5);
}

/* Tier pills: blue border, text and fill. Higher proficiency = more opaque blue.
   The AWS strip pills sit outside .skill-tier and keep the neutral style. */
.layout-dark .skill-tier.tier-strong .skill-pill {
  background-color: rgba(96, 165, 250, 0.16);
  border-color: rgba(96, 165, 250, 0.6);
  color: var(--accent-light);
}

.layout-dark .skill-tier.tier-intermediate .skill-pill {
  background-color: rgba(96, 165, 250, 0.08);
  border-color: rgba(96, 165, 250, 0.35);
  color: rgba(96, 165, 250, 0.82);
}

.layout-dark .skill-tier.tier-weak .skill-pill {
  background-color: rgba(96, 165, 250, 0.03);
  border-color: rgba(96, 165, 250, 0.18);
  color: rgba(96, 165, 250, 0.65);
}

.layout-light .skill-tier.tier-strong .skill-pill {
  background-color: rgba(59, 130, 246, 0.12);
  border-color: rgba(59, 130, 246, 0.6);
  color: #2563eb;
}

.layout-light .skill-tier.tier-intermediate .skill-pill {
  background-color: rgba(59, 130, 246, 0.06);
  border-color: rgba(59, 130, 246, 0.35);
  color: rgba(37, 99, 235, 0.82);
}

.layout-light .skill-tier.tier-weak .skill-pill {
  background-color: rgba(59, 130, 246, 0.02);
  border-color: rgba(59, 130, 246, 0.18);
  color: rgba(37, 99, 235, 0.65);
}

/* Hover brings any tier pill up to full strength */
.layout-dark .skill-tier .skill-pill:hover {
  color: var(--accent-light);
  border-color: var(--accent-light);
}

.layout-light .skill-tier .skill-pill:hover {
  color: #2563eb;
  border-color: var(--accent);
}

/* AWS strip */
.aws-services {
  margin-top: 2.5rem;
}

.aws-services-title {
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  opacity: 0.6;
  margin: 0 0 1rem 0;
  text-align: center;
}

.aws-services .skill-pills {
  justify-content: center;
}

/* On hover an AWS pill's border takes its own dot color instead of the shared blue.
   The color is set inline as --dot-color. */
.layout-dark .aws-services .skill-pill:hover,
.layout-light .aws-services .skill-pill:hover {
  border-color: var(--dot-color);
}

/* Easter egg from useFloatingPills: pills are draggable. touch-action: none lets a finger
   drag a pill instead of scrolling the page. The gaps between pills still scroll. */
.aws-services .skill-pills.pills-physics .skill-pill {
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  will-change: transform;
}

.aws-services .skill-pills.pills-physics .skill-pill.is-dragging {
  cursor: grabbing;
  z-index: 1;
}

/* Reset button under the strip, only visible once a pill has been moved */
.aws-reset-row {
  display: flex;
  justify-content: center;
  min-height: 2rem;
  margin-top: 1rem;
}

.aws-reset-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.85rem;
  border: 1px solid rgba(96, 165, 250, 0.6);
  border-radius: 999px;
  background-color: rgba(96, 165, 250, 0.12);
  color: var(--accent-light);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.25s ease, visibility 0s linear 0.25s, background-color 0.2s ease, border-color 0.2s ease;
}

.layout-light .aws-reset-btn {
  color: #2563eb;
}

.aws-reset-btn.is-visible {
  opacity: 1;
  visibility: visible;
  transition: opacity 0.25s ease, visibility 0s, background-color 0.2s ease, border-color 0.2s ease;
}

.aws-reset-btn:hover {
  background-color: rgba(96, 165, 250, 0.22);
  border-color: var(--accent-light);
}

.aws-reset-icon {
  width: 0.9rem;
  height: 0.9rem;
}

.aws-dot {
  background-color: var(--dot-color);
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Category switch: a pill that drops out is re-rendered as a copy pinned where it was,
   and it fades away. Its position comes from inline left/top/width/height. The sliding,
   the fade-in of new pills and the row resizing are all in the script. */
.skill-pill-leaving {
  position: absolute;
  pointer-events: none;
  white-space: nowrap;
  animation: skill-pill-out 0.2s ease forwards;
}

@keyframes skill-pill-out {
  to {
    opacity: 0;
    scale: 0.85;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skills-filter {
    --segment-indicator-transition: none;
  }

  .skill-pill {
    transition: none;
  }
}

/* Narrow the lists on wide screens only. Below this they use the full width */
@media (min-width: 1024px) {
  .skill-tiers,
  .aws-services {
    max-width: 900px;
    margin-left: auto;
    margin-right: auto;
  }
}

@media (max-width: 768px) {
  .skills-filter {
    --segment-min-width: 0;
    --segment-padding: 0.45rem 0.75rem;
    --segment-font-size: 0.85rem;
  }

  .skill-tier {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }

  /* Rows stack on narrow screens, so center each tier's label and its pills */
  .skill-tier-label {
    min-height: 0;
    justify-content: center;
  }

  .skill-tier .skill-pills {
    justify-content: center;
  }
}

.timeline-section {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 0;
}

.timeline-heading {
  font-size: clamp(2.5rem, 4vw, 3.5rem);
  font-weight: 700;
  margin-bottom: 1.5rem;
  text-align: center;
}

.timeline-filter-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 2rem;
}

</style>