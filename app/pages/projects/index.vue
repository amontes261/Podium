<template>
  <div>
    <Head>
      <Title>Projects | AM</Title>
      <Meta name="description" content="A laundry list of personal projects." />
    </Head>
    
    <div class="projects-page">
      <div class="projects-header">
        <h1 class="page-title text-gradient">My Projects</h1>
        <p class="page-subtitle">Things I've built, broken & learned from along the way</p>
        
        <SegmentedControl
          class="projects-filter"
          :model-value="selectedFilter"
          :options="filters"
          label="Filter projects"
          :indicator-background="selectedFilter === 'school' ? UNIVERSITY_GRADIENT : undefined"
          @update:model-value="selectFilter"
        />
      </div>

      <!-- Major projects as cards -->
      <template v-if="majorProjects.length > 0">
        <h2 v-if="selectedFilter === 'all'" class="section-label">Featured Projects</h2>
        <div class="projects-grid">
          <div 
            v-for="project in displayedMajorProjects" 
            :key="project.id"
            class="project-card"
            :class="{ 'expanded': expandedProject === project.id }"
            @click="toggleProject(project.id)"
          >
            <div class="card-preview">
              <div class="project-header">
                <div class="project-image-wrapper">
                  <img 
                    :src="project.image" 
                    alt="" 
                    class="project-image"
                    @mousemove="cardLogoTilt.onMove"
                    @mouseleave="cardLogoTilt.onLeave"
                  />
                </div>
                <div class="project-title-wrapper">
                  <h3 class="project-title">
                    <button type="button" class="card-toggle" :aria-expanded="expandedProject === project.id" @click.stop="toggleProject(project.id)">{{ project.title }}</button>
                  </h3>
                </div>
              </div>
              <p v-if="expandedProject !== project.id" class="project-short-desc">{{ project.shortDescription }}</p>
              <div class="project-tags">
                <span v-for="tag in project.tags" :key="tag" class="tag">{{ tag }}</span>
              </div>
            </div>
            <div v-if="expandedProject === project.id" class="card-expanded">
              <ExpandedContent :project="project" />
            </div>
          </div>
        </div>
      </template>

      <!-- Small projects as list -->
      <template v-if="smallProjects.length > 0">  
        <h2 v-if="selectedFilter === 'all'" class="section-label">Smaller Projects</h2>
        <div class="projects-list">
          <div 
            v-for="project in smallProjects" 
            :key="project.id"
            class="list-item"
            :class="{ 'expanded': expandedProject === project.id }"
            @click="toggleProject(project.id)"
          >
            <div class="list-item-preview">
              <div class="list-image-wrapper">
                <img 
                  :src="project.image" 
                  alt="" 
                  class="list-image"
                  @mousemove="listLogoTilt.onMove"
                  @mouseleave="listLogoTilt.onLeave"
                />
              </div>
              <div class="list-title-wrapper">
                <h3 class="list-title">
                  <button type="button" class="card-toggle" :aria-expanded="expandedProject === project.id" @click.stop="toggleProject(project.id)">{{ project.title }}</button>
                </h3>
                <p v-if="expandedProject !== project.id" class="list-type">{{ project.shortDescription }}</p>
              </div>
              <div class="list-tags">
                <span v-for="tag in project.tags" :key="tag" class="tag">{{ tag }}</span>
              </div>
            </div>
            <div v-if="expandedProject === project.id" class="card-expanded">
              <ExpandedContent :project="project" />
            </div>
          </div>
        </div>
      </template>

      <!-- University projects as list -->
      <template v-if="schoolProjects.length > 0">
        <h2 v-if="selectedFilter === 'all'" class="section-label">University Projects</h2>
        <div class="projects-list">
          <div 
            v-for="project in schoolProjects" 
            :key="project.id"
            class="list-item"
            :class="{ 'expanded': expandedProject === project.id }"
            @click="toggleProject(project.id)"
          >
            <div class="list-item-preview">
              <div class="list-image-wrapper">
                <img 
                  :src="project.image" 
                  alt="" 
                  class="list-image"
                  @mousemove="listLogoTilt.onMove"
                  @mouseleave="listLogoTilt.onLeave"
                />
              </div>
              <div class="list-title-wrapper">
                <h3 class="list-title">
                  <button type="button" class="card-toggle" :aria-expanded="expandedProject === project.id" @click.stop="toggleProject(project.id)">{{ project.title }}</button>
                </h3>
                <p v-if="expandedProject !== project.id" class="list-type">{{ project.shortDescription }}</p>
              </div>
              <div class="list-tags">
                <span v-for="tag in project.tags" :key="tag" class="tag">{{ tag }}</span>
              </div>
            </div>
            <div v-if="expandedProject === project.id" class="card-expanded">
              <ExpandedContent :project="project" />
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { createMouseTilt } from '~/utils/tilt'
import { useIsDark } from '~/composables/useIsDark'

const isDark = useIsDark()

const expandedProject = ref<string | null>(null)

const filters = [
  { label: 'All', value: 'all' },
  { label: 'Featured', value: 'major' },
  { label: 'Smaller', value: 'small' },
  { label: 'University', value: 'school' }
]

const selectedFilter = ref('all')

const selectFilter = (value: string) => {
  selectedFilter.value = value
  expandedProject.value = null
}

// The filter's sliding pill turns burgundy on University
const UNIVERSITY_GRADIENT = 'linear-gradient(135deg, #800020 0%, #a3324b 100%)'

const expandedSlot = ref(0) // Where the open Featured card goes in the grid's order. See displayedMajorProjects.

const toggleProject = (id: string) => {
  if (expandedProject.value === id) {
    expandedProject.value = null
    return
  }
  if (majorProjects.value.some(p => p.id === id)) {
    expandedSlot.value = computeSlotForRow(computeVisualRow(id), id)
  }
  expandedProject.value = id
}

// ---------- Featured grid order ----------
// An open Featured card spans the whole row. It should open on the row it was on when
// clicked, so the other cards keep their order and it never jumps above a card that
// was above it. Rows are worked out from the order on screen and the grid's real
// column count (can be 1 on phone). The order on screen already accounts for any
// card that was open.
const MOBILE_GRID = '(max-width: 768px)' // keep in step with the .projects-grid media query

const getGridColumns = () => (import.meta.client && window.matchMedia(MOBILE_GRID).matches ? 1 : 2)

// Row the card is on right now
const computeVisualRow = (id: string) => {
  const cols = getGridColumns()
  let row = 0
  let col = 0
  for (const p of displayedMajorProjects.value) {
    const fullRow = p.id === expandedProject.value
    if (fullRow && col > 0) { row++; col = 0 } // a full-width card starts a new row
    if (p.id === id) return row
    col = fullRow ? cols : col + 1
    if (col >= cols) { row++; col = 0 }
  }
  return row
}

// Index to insert the card at, among the others in their usual order, so it lands on `row`.
const computeSlotForRow = (row: number, id: string) =>
  Math.min(row * getGridColumns(), majorProjects.value.filter(p => p.id !== id).length)

// Logo tilt on the Featured cards, and a stronger one on the smaller list logos
const cardLogoTilt = createMouseTilt({ maxDeg: 20, perspective: 500, hover: 'scale(1.05)', rest: 'scale(1)' })
const listLogoTilt = createMouseTilt({ maxDeg: 30, perspective: 300, hover: 'scale(1.1)', rest: 'scale(1)' })

const getProjectImage = (project: any) => {
  if (project.imageDark && project.imageLight) {
    return isDark.value ? project.imageDark : project.imageLight
  }
  return project.image
}

const allProjectsData = [
  {
    id: '1', slug: 'thunderbird', title: 'Thunderbird',
    size: 'major',
    shortDescription: 'A high-capacity homelab built on self-sourced components that helps me replace subscription services.',
    longDescription: 'Thunderbird was supposed to be a place to back-up family photos & basic files. Now it\'s a server that runs, stores & protects the digital lives of my family & me, powered by <a target="_blank" rel="noopener noreferrer" href="https://www.truenas.com/truenas-community-edition/">TrueNAS Community Edition</a>.',
    imageDark: '/projects/thunderbird/logo_white.webp', imageLight: '/projects/thunderbird/logo_black.webp',
    tags: ['Self-Hosting', 'Infrastructure', 'Docker', 'Cybersecurity', 'TrueNAS', 'Linux', 'Networking'],
    status: [{ icon: 'heroicons:check-circle', text: 'Live since <strong>May 2023</strong>' }]
  },
  {
    id: '2', slug: 'watchdog', title: 'Watchdog',
    size: 'major',
    shortDescription: 'The brain of my smart-home, tying together an ecosystem of 100+ devices spanning across 12+ services.',
    longDescription: 'Watchdog is a <a target="_blank" rel="noopener noreferrer" href="https://www.home-assistant.io/">Home Assistant</a> instance that unifies & monitors home security, lighting, climate control, power, 3D printing, and more into a single interface.',
    imageDark: '/projects/watchdog/logo_white.webp', imageLight: '/projects/watchdog/logo_black.webp',
    tags: ['Home Automation', 'IoT', 'UX Design', 'Interoperability'],
    status: [{ icon: 'heroicons:check-circle', text: 'Live since <strong>March 2023</strong>' }],
    additionalButtons: [
      { text: 'Demo', link: 'https://demo.home-assistant.io/#/lovelace/home' }
    ]
  },
  {
    id: '3', slug: 'podium', title: 'Podium',
    size: 'major',
    shortDescription: 'You\'re looking at it! This website serves as my personal portfolio, designed to both showcase skills & share knowledge.',
    longDescription: 'A portfolio & project showcase built from-scratch using Nuxt, Vue, TypeScript & FastAPI, featuring a custom comment system & a protected, self-hosted backend.',
    imageDark: '/projects/podium/logo_white.webp', imageLight: '/projects/podium/logo_black.webp',
    tags: ['Full-Stack', 'UX Design', 'API Design', 'Cloudflare', 'TypeScript', 'Vue.js', 'Nuxt'],
    status: [{ icon: 'heroicons:check-circle', text: 'Live since <strong>Dec 2026</strong>' }],
    additionalButtons: [
      { text: 'Repository', link: 'https://github.com/amontes261/Podium' }
    ]
  },
  {
    id: '4', slug: 'mqtt-heatpump-controllers', title: 'MQTT Heatpump Controllers',
    size: 'small',
    shortDescription: 'Arduino-based web-servers wired to Mitsubishi heat pumps for control over Wi-Fi.',
    longDescription: 'I wired ESP8266 microcontrollers into my <a target="_blank" rel="noopener noreferrer" href="https://www.mitsubishicomfort.com/products/ducted-solutions">Mitsubishi mini-split heat pumps</a> using its CN105 connector, enabling remote control using Home Assistant via the MQTT protocol, substituting $180 proprietary adapters with $5 Arduino boards.',
    image: '/projects/mqtt_heatpumps/logo.webp',
    tags: ['IoT', 'Home Assistant', 'MQTT', 'CAD'],
    status: [{ icon: 'heroicons:check-circle', text: 'Deployed since <strong>2025</strong>' }]
  },
  {
    id: '5', slug: 'crucible', title: 'Crucible',
    size: 'small',
    shortDescription: 'A self-hostable file & media converter.',
    longDescription: 'Crucible is a file & media batch-converter with support for things like compression, channel manipulation, flipping, and file cleanup. It\'s expected to be both Docker-deployable for self-hosting & installable as a desktop app.',
    image: '/projects/crucible/logo_white.webp',
    tags: ['Self-Hosting', 'Docker', 'FFmpeg'],
    status: [{ icon: 'heroicons:wrench', text: 'Work in Progress since <strong>2026</strong>' }]
  },
  {
    id: '6', slug: 'group-matching', title: 'Group Matching',
    size: 'school',
    shortDescription: 'A research-backed platform that fairly matches individuals into groups based on both sides\' preferences.',
    longDescription: 'Group Matching is a full-stack platform built with Vuetify & Django that collects preferences from both individuals & groups, then uses an Integer Programming model to find the most stable many-to-many matching, under the guidance of <a href="https://scholar.google.com/citations?user=C19mgCgAAAAJ" target="_blank" rel="noopener noreferrer">Prof. Lirong Xia</a>.',
    image: '/projects/groupmatching/logo.webp',
    tags: ['Algorithms', 'Research', 'Game Theory', 'Optimization', 'Mathematics'],
    status: [{ icon: 'heroicons:rocket-launch', text: 'Started in <strong>2023</strong>' }, { icon: 'heroicons:flag', text: 'Concluded in <strong>2024</strong>' }, { icon: 'heroicons:trophy', text: 'Voted <b>top-presentation</b> among Rensselaer Graduate Projects' }]
  },
  {
    id: '12', slug: 'smartrider', title: 'Smartrider',
    size: 'school',
    shortDescription: 'An all-in-one Rensselaer transportation app for campus buses, shuttles & rideshare.',
    longDescription: 'Smartrider is an open-source Flutter & Firebase app built through <a href="https://rcos.io/" target="_blank" rel="noopener noreferrer">RCOS</a> to make getting around campus safer & more intuitive, with live shuttle & bus tracking, searchable schedules & Uber-like <a target="_blank" rel="noopener noreferrer" href="https://poly.rpi.edu/news/2018/02/projected-cost-of-saferide-120k">SafeRide</a> requests. I led the app\'s UI theming & onboarding screens, and fixed iOS build issues.',
    image: '/projects/smartrider/logo.webp',
    tags: ['Mobile Dev.', 'UI Design', 'Flutter', 'Firebase'],
    status: [{ icon: 'heroicons:rocket-launch', text: 'Started in <strong>2019</strong>' }, { icon: 'heroicons:arrow-right-start-on-rectangle', text: 'Departed in <strong>2022</strong>' }]
  },
  {
    id: '7', slug: 'battlebots', title: 'Battlebots',
    size: 'school',
    shortDescription: 'Award-winning AI bot arena with blockchain-based betting on Algorand.',
    longDescription: 'A platform where AI agents trained via Q-Learning compete head-to-head in Connect Four, with bets & bot ownership (as NFTs) handled by Algorand smart contracts. I built the Vue & Vuetify frontend, including the game board, on top of a Python backend that handles the training pipeline, oracle & blockchain integration.',
    image: '/projects/battlebots/logo.webp',
    tags: ['Machine Learning', 'Blockchain', 'Smart Contracts', 'Oracle'],
    status: [{ icon: 'heroicons:academic-cap', text: 'Completed in <strong>2023</strong>' }, { icon: 'heroicons:trophy', text: 'Voted <b>Most Creative Solution</b> in the Algorand Mega-ACE Hackathon' }]
  },
  {
    id: '11', slug: 'hass-pathways', title: 'HASS Pathways',
    size: 'school',
    shortDescription: 'A course-planning tool built for 4,000+ RPI students, since passed on to new student teams.',
    longDescription: 'I helped build the original version of Rensselaer\'s HASS Integrative Pathways navigator as one of four students under <a href="https://faculty.rpi.edu/bram-van-heuveln" target="_blank" rel="noopener noreferrer">Prof. Bram Van Heuveln</a>: a Vue & Python web app that helps students plan their humanities, arts & social sciences coursework. I redesigned the My Pathways page & built pathway editing.',
    imageDark: '/projects/hasspathways/logo_black.webp', imageLight: '/projects/hasspathways/logo_white.webp',
    tags: ['UX Design', 'CI/CD', 'Netlify'],
    status: [{ icon: 'heroicons:rocket-launch', text: 'Started in <strong>2021</strong>' }, { icon: 'heroicons:arrow-path', text: 'Handed off in <strong>2022</strong>' }]
  },
  {
    id: '10', slug: 'symptom-match', title: 'Symptom Match',
    size: 'school',
    shortDescription: 'A symptom-to-diagnosis web app prototype I co-led for a software design course.',
    longDescription: 'Symptom Match was a Software Design & Documentation project where a team of five designed a web app that suggests likely conditions based on a user\'s symptoms. I co-led the team as project manager & built the React frontend, from the home & diagnose pages to login, registration & the user dashboard, while the backend paired Flask with machine-learning models trained on disease data.',
    image: '/projects/symptommatch/logo.webp',
    tags: ['Management', 'Agile', 'HealthTech'],
    status: [{ icon: 'heroicons:rocket-launch', text: 'Started in <strong>June 2021</strong>' }, { icon: 'heroicons:archive-box-x-mark', text: 'Binned in <strong>Aug. 2021</strong>' }]
  },
  {
    id: '8', slug: 'dice-tracker', title: 'Dice Tracker',
    size: 'school',
    shortDescription: 'A stat-tracking & league platform for dice games played across college campuses.',
    longDescription: 'Dice Tracker is a full-stack web app, built by a team of four with Vue, Vuetify & Django, that lets players log their stats, compare them with friends & compete in structured leagues for dice games like Snappa. I set up the app\'s page structure & league dashboard pages, then built the REST API behind leagues, teams & live scoreboards.',
    imageDark: '/projects/dicetracker/logo_black.webp', imageLight: '/projects/dicetracker/logo_white.webp',
    tags: ['Full-Stack', 'API Design', 'Data Modeling'],
    status: [{ icon: 'heroicons:rocket-launch', text: 'Started in <strong>2021</strong>' }, { icon: 'heroicons:archive-box-x-mark', text: 'Binned in <strong>2022</strong>' }]
  },
]

const allProjects = computed(() =>
  allProjectsData.map(p => ({ ...p, image: getProjectImage(p) }))
)

const majorProjects = computed(() => {
  const f = selectedFilter.value
  if (f === 'small' || f === 'school') return []
  return allProjects.value.filter(p => p.size === 'major')
})

const smallProjects = computed(() => {
  const f = selectedFilter.value
  if (f === 'major' || f === 'school') return []
  return allProjects.value.filter(p => p.size === 'small')
})

const schoolProjects = computed(() => {
  const f = selectedFilter.value
  if (f === 'major' || f === 'small') return []
  return allProjects.value.filter(p => p.size === 'school')
})

// The open Featured card sits at expandedSlot. The rest keep their usual order
const displayedMajorProjects = computed(() => {
  const open = majorProjects.value.find(p => p.id === expandedProject.value)
  if (!open) return majorProjects.value
  const others = majorProjects.value.filter(p => p !== open)
  others.splice(Math.min(expandedSlot.value, others.length), 0, open)
  return others
})
</script>

<style scoped>
.projects-page {
  min-height: calc(100vh - 80px);
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.projects-header {
  text-align: center;
  margin-bottom: 3rem;
}

.page-title {
  font-size: clamp(2.5rem, 4vw, 3.5rem);
  font-weight: 700;
  margin-bottom: 1rem;
}

.page-subtitle {
  font-size: clamp(1rem, 1.5vw, 1rem);
  opacity: 0.7;
  margin-bottom: 2rem;
}

/* Section labels */
.section-label {
  font-size: 1.25rem;
  font-weight: 600;
  opacity: 0.5;
  margin: 2.5rem 0 1rem 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* ===== MAJOR PROJECT CARDS (grid) ===== */
.projects-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 2rem;
}

.project-card {
  position: relative;
  border-radius: 1.25rem;
  padding: 2rem;
  transition: all 0.4s ease;
  overflow: hidden;
  border: 1px solid;
}

.project-card:not(.expanded) {
  cursor: pointer;
}

.project-card:hover:not(.expanded) {
  transform: translateY(-5px);
}

.project-card.expanded {
  grid-column: 1 / -1;
  z-index: 10;
  cursor: default;
  /* Same blue as an expanded Smaller or University .list-item */
  border-color: rgba(59, 130, 246, 0.3);
}

.card-preview { position: relative; }

.project-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.project-image-wrapper {
  width: 80px;
  height: 80px;
  flex-shrink: 0;
  border-radius: 0.75rem;
  overflow: hidden;
  perspective: 1000px;
}

.project-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform 0.1s ease;
  transform-style: preserve-3d;
}

.project-title-wrapper { flex: 1; }

/* The title is a real button, so keyboard users can open the card, styled as plain text */
.card-toggle {
  font: inherit;
  letter-spacing: inherit;
  line-height: inherit;
  text-transform: inherit;
  text-align: inherit;
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  margin: 0;
  cursor: pointer;
}

.project-title {
  position: relative;
  font-size: 1.9rem;
  font-weight: 600;
  margin: 0;
  line-height: 1.2;
}

/* When a Featured card opens, its buttons start fading in the moment the expanded
   content's 0.3s slide-down on .card-expanded ends. Keep the two durations in step. */
.project-card.expanded :deep(.button-group) {
  animation: card-buttons-in 0.3s ease 0.3s both;
}

@keyframes card-buttons-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .project-card.expanded :deep(.button-group) { animation: none; }
}

.project-short-desc {
  opacity: 0.7;
  line-height: 1.6;
  margin-bottom: 1rem;
}

.project-tags, .list-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

/* One blue style for every tag, same as the About page's Proficient pills */
.tag {
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  border: 1px solid;
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  transition: transform 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.layout-dark .tag {
  background-color: rgba(96, 165, 250, 0.16);
  border-color: rgba(96, 165, 250, 0.6);
  color: var(--accent-light);
}

.layout-light .tag {
  background-color: rgba(59, 130, 246, 0.12);
  border-color: rgba(59, 130, 246, 0.6);
  color: #2563eb;
}

.tag:hover {
  transform: scale(1.05);
}

.layout-dark .tag:hover {
  border-color: var(--accent-light);
}

.layout-light .tag:hover {
  border-color: var(--accent);
}

/* ===== LIST VIEW (small + school) ===== */
.projects-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  list-style: none;
  padding: 0;
  margin: 0;
}

.list-item {
  border-radius: 1rem;
  padding: 1rem 1.5rem;
  border: 1px solid;
  cursor: pointer;
  transition: all 0.3s ease;
  list-style: none;
}

.list-item:not(.expanded):hover {
  transform: translateY(-3px);
}

.list-item.expanded {
  cursor: default;
  border-color: rgba(59, 130, 246, 0.3);
}

.list-item-preview {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.list-image-wrapper {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 0.5rem;
  overflow: hidden;
  perspective: 300px;
}

.list-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform 0.1s ease;
  transform-style: preserve-3d;
}

/* Title/description take whatever the tags leave. Tags size to their own
   content instead of a fixed 1/3 share, so they stay on one line. */
.list-title-wrapper {
  flex: 1;
  min-width: 0;
}

.list-title {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
  line-height: 1.2;
}

.list-type {
  font-size: 0.8rem;
  opacity: 0.6;
  margin: 0.15rem 0 0 0;
  font-style: italic;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.list-tags {
  flex: 0 0 auto;
  flex-wrap: nowrap;
  justify-content: flex-end;
}

/* ===== SHARED EXPANDED CONTENT ===== */
.card-expanded {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 2px solid;
  animation: slideDown 0.3s ease;
}

@keyframes slideDown {
  from { opacity: 0; max-height: 0; margin-top: 0; padding-top: 0; }
  to { opacity: 1; max-height: 1000px; margin-top: 1.5rem; padding-top: 1.5rem; }
}

/* ===== EXPANDED CONTENT STYLES ===== */
.expanded-content { clear: both; }

:deep(.expanded-description) {
  font-size: 1.125rem;
  line-height: 1.8;
  opacity: 0.8;
}

:deep(.expanded-description a) {
  color: cornflowerblue;
  text-decoration: none;
  transition: opacity 0.2s ease;
}

:deep(.expanded-description a:hover) {
  opacity: 0.8;
}

:deep(.project-details) {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  border-radius: 0.5rem;
}

:deep(.detail-item) {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

:deep(.detail-icon) {
  width: 20px;
  height: 20px;
  color: var(--accent) !important;
}

:deep(.button-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
}

:deep(.learn-more-btn) {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.875rem 2rem;
  border-radius: 0.5rem;
  text-decoration: none;
  font-weight: 600;
  background: var(--accent-gradient);
  color: white;
  transition: all 0.3s ease;
  position: relative;
}

:deep(.learn-more-btn:hover) {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.4);
}

/* Coming-soon placeholder from ExpandedContent.vue: greyed out, no hover lift */
:deep(.learn-more-btn.is-disabled) {
  cursor: not-allowed;
  user-select: none;
  box-shadow: none;
  transform: none;
}

/* Whole selector inside :global(): Vue compiles ":global(.a) .b" to just ".a". */
:global(.layout-dark .learn-more-btn.is-disabled) {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.5);
}

:global(.layout-light .learn-more-btn.is-disabled) {
  background: rgba(0, 0, 0, 0.06);
  color: rgba(0, 0, 0, 0.42);
}

:deep(.learn-more-btn.is-disabled:hover) {
  transform: none;
  box-shadow: none;
}

:deep(.learn-more-btn.is-disabled:hover .arrow-icon) {
  transform: none;
}

:deep(.additional-btn) {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.875rem 2rem;
  border-radius: 0.5rem;
  text-decoration: none;
  font-weight: 600;
  background: transparent;
  border: 2px solid var(--accent);
  color: var(--accent);
  transition: all 0.3s ease;
  position: relative;
}

:deep(.additional-btn:hover) {
  background: var(--accent-gradient);
  color: white;
  border-color: transparent;
}

:deep(.arrow-icon) {
  width: 20px;
  height: 20px;
  transition: transform 0.3s ease;
}

:deep(.learn-more-btn:hover .arrow-icon),
:deep(.additional-btn:hover .arrow-icon) {
  transform: translateX(4px);
}

@media (max-width: 768px) {
  .projects-page { padding: 1rem; }
  .projects-grid { grid-template-columns: 1fr; }
  .projects-filter { --segment-min-width: 80px; --segment-padding: 0.5rem 1rem; --segment-font-size: 0.875rem; }
  
  .list-item-preview {
    flex-wrap: wrap;
  }
  
  .list-tags {
    flex-basis: 100%;
    flex-wrap: wrap;
    justify-content: flex-start;
    margin-top: 0.5rem;
  }
}
</style>
