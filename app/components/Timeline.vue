<template>
  <div class="timeline" ref="timelineRef">
    <template v-for="(item, index) in items" :key="index">
      <div 
        class="timeline-item"
        :class="{ 'visible': visibleItems.has(index) }"
        :ref="el => setItemRef(el, index)"
      >
        <div class="timeline-item-row">
          <div class="timeline-marker">
            <div class="marker-image">
              <img :src="item.image" alt="" />
            </div>
          </div>
          <div class="timeline-content">
            <span class="timeline-date" v-html="formatDate(resolveDate(item))"></span>
            <div class="timeline-title-row">
              <h3 class="timeline-title">{{ item.title }}</h3>
            </div>
            <template v-if="item.details && item.details.length > 0">
              <template v-for="(detail, dIndex) in filterDetails(item.details)" :key="dIndex">
                <p v-if="detail.subtitle" class="timeline-subtitle"><strong v-html="detail.subtitle"></strong></p>
                <div v-if="detail.description" class="timeline-description" v-html="detail.description"></div>
              </template>
            </template>
          </div>
        </div>
        <div v-if="index < items.length - 1" class="timeline-divider"></div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
export interface TimelineDetail {
  subtitle?: string
  description?: string
  category?: string
}

export interface TimelineItem {
  date: string
  dateByCategory?: Record<string, string>
  title: string
  details?: TimelineDetail[]
  image: string
  category?: string
}

const props = withDefaults(defineProps<{
  items: TimelineItem[]
  filter?: string
}>(), {
  filter: 'all'
})

const filterDetails = (details: TimelineDetail[]): TimelineDetail[] => {
  if (props.filter === 'all') return details
  return details.filter(d => !d.category || d.category === 'all' || d.category === props.filter)
}

const monthMap: Record<string, number> = {
  'jan': 0, 'feb': 1, 'mar': 2, 'apr': 3, 'may': 4, 'june': 5, 'jun': 5,
  'july': 6, 'jul': 6, 'aug': 7, 'sept': 8, 'sep': 8, 'oct': 9, 'nov': 10, 'dec': 11
}

function parseDate(str: string): Date | null {
  const trimmed = str.trim().toLowerCase()
  if (trimmed === 'present') return new Date()

  // Match patterns like "Aug. 2024", "May 2023", "June 2023", "2023"
  const match = trimmed.match(/^([a-z]+)\.?\s+(\d{4})$/i)
  if (match) {
    const month = monthMap[match[1]!.toLowerCase()]
    const year = parseInt(match[2]!)
    if (month !== undefined && !isNaN(year)) return new Date(year, month, 1)
  }

  // Year only
  const yearMatch = trimmed.match(/^(\d{4})$/)
  if (yearMatch) return new Date(parseInt(yearMatch[1]!), 0, 1)

  return null
}

function computeDuration(dateStr: string): string {
  const parts = dateStr.split(/\s*-\s*/)
  if (parts.length !== 2) return ''

  const start = parseDate(parts[0]!)
  const end = parseDate(parts[1]!)
  if (!start || !end) return ''

  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
  months += 1 // Include the end month itself

  if (months < 1) return ''
  if (months < 12) return `(${months} mo)`

  const years = Math.floor(months / 12)
  const remaining = months % 12
  if (remaining === 0) return `(${years} yr)`
  return `(${years} yr, ${remaining} mo)`
}

const formatDate = (date: string): string => {
  const duration = computeDuration(date)
  const formatted = date.replace(/(present)/gi, '<span class="date-present">$1</span>')
  return duration ? `${formatted} <span class="date-duration">${duration}</span>` : formatted
}

const resolveDate = (item: TimelineItem): string => {
  if (item.dateByCategory && props.filter !== 'all' && item.dateByCategory[props.filter]) {
    return item.dateByCategory[props.filter]!
  }
  return item.date
}

const visibleItems = ref(new Set<number>())
const itemRefs = ref<(Element | null)[]>([])
let observer: IntersectionObserver | null = null

const setItemRef = (el: any, index: number) => {
  if (el) itemRefs.value[index] = el
}

const setupObserver = () => {
  if (observer) observer.disconnect()
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const index = itemRefs.value.indexOf(entry.target)
        if (entry.isIntersecting && index !== -1) {
          visibleItems.value = new Set([...visibleItems.value, index])
        }
      })
    },
    { threshold: 0.2 }
  )
  itemRefs.value.forEach((el) => {
    if (el) observer!.observe(el)
  })
}

// Reset and re-observe when items change on a filter switch
watch(() => props.items, () => {
  visibleItems.value = new Set()
  itemRefs.value = []
  nextTick(() => setupObserver())
})

onMounted(() => {
  nextTick(() => setupObserver())
  onUnmounted(() => { if (observer) observer.disconnect() })
})
</script>

<style scoped>
.timeline {
  position: relative;
  padding: 0;
}

@media (min-width: 769px) {
  .timeline {
    padding: 0 3rem;
  }
}

.timeline-item {
  opacity: 0;
  transform: translateY(30px);
  transition: opacity 0.5s ease, transform 0.5s ease;
  overflow: visible;
}

.timeline-item.visible {
  opacity: 1;
  transform: translateY(0);
}

.timeline-item-row {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.timeline-marker {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 76px;
  overflow: visible;
}

.marker-image {
  position: relative;
  z-index: 1;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  border: 2px solid var(--accent);
  box-shadow: 0 0 10px rgba(59, 130, 246, 0.3);
}

.marker-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.timeline-divider {
  height: 1px;
  min-height: 1px;
  margin: 0.75rem 0;
}

:global(.layout-dark .timeline-divider) {
  background-color: rgba(255, 255, 255, 0.15);
}

:global(.layout-light .timeline-divider) {
  background-color: rgba(0, 0, 0, 0.1);
}

.timeline-content {
  padding-top: 1rem;
  padding-bottom: 1rem;
}

.timeline-date {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: rgba(128, 128, 128, 0.7);
}

:global(.date-present) {
  color: #38a760;
}

:global(.date-duration) {
  opacity: 0.5;
  font-weight: 400;
}

.timeline-title {
  font-size: 1.75rem;
  font-weight: 600;
  margin: 0.25rem 0;
}

.timeline-title-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.timeline-subtitle {
  font-size: 0.95rem;
  color: var(--accent);
  font-weight: 600;
  opacity: 1;
  margin: 0.5rem 0 0.25rem 0;
}

.timeline-description {
  font-size: 1rem;
  line-height: 1.7;
  opacity: 0.8;
  margin: 0;
  padding: 0;
}

.timeline-description :deep(ul) {
  list-style-type: disc;
  padding-left: 1.25rem;
  margin: 0;
}

.timeline-description :deep(li) {
  text-wrap: balance;
}

@media (max-width: 768px) {
  .timeline-content {
    padding-bottom: 1rem;
  }

  .timeline-marker {
    display: none;
  }

  /* No logos on narrow screens: the marker column that holds the logo is hidden above */
  .timeline-title-row {
    margin: 0.5rem 0;
  }

  .timeline-title {
    font-size: 1.35rem;
  }
}
</style>
