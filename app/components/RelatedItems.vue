<template>
  <div v-if="items.length" id="related" class="related-section">
    <div class="related-header">
      <h2 class="related-heading">{{ title }}</h2>

      <!-- Only pages that declare `relatedSorts` get the sort control -->
      <div v-if="sortOptions.length" class="related-sort">
        <label class="related-sort-label" for="related-sort">Sort By</label>
        <div class="related-sort-control">
          <select id="related-sort" v-model="selectedSort" class="related-sort-select">
            <option v-for="option in sortOptions" :key="option.id" :value="option.id">{{ option.label }}</option>
          </select>
          <Icon name="heroicons:chevron-down" class="related-sort-icon" />
        </div>
      </div>
    </div>
    <div class="related-list">
      <!-- A linked page listed in shared/utils/comingSoon.ts only redirects to
           /coming-soon, so its card is a greyed-out, non-clickable placeholder.
           Cards are keyed by position, not by item: when the sort changes, the
           text in each card swaps at once and only the logo cross-fades. -->
      <!-- The cards come in two groups. The extras of a long list sit in a second group that
           starts collapsed at zero height and opens with an animation -->
      <div
        v-for="group in groups"
        :key="group.id"
        class="related-group"
        :class="group.extra ? ['is-extra', { 'is-open': expanded }] : undefined"
      >
        <div class="related-group-inner">
          <component
            :is="isComingSoonItem(item) ? 'div' : LinkComponent"
            v-for="(item, index) in group.items"
            :key="index"
            :style="{ '--i': index }"
            :to="isComingSoonItem(item) ? undefined : item.link"
            :aria-disabled="isComingSoonItem(item) ? 'true' : undefined"
            class="related-item"
            :class="{ 'is-coming-soon': isComingSoonItem(item) }"
          >
            <div class="related-image-wrapper">
              <Transition name="logo-fade">
                <img
                  :key="item.title"
                  :src="isDark && item.imageDark ? item.imageDark : (item.imageLight || item.image)"
                  :alt="item.title"
                  class="related-image"
                />
              </Transition>
            </div>
            <div class="related-info">
              <h3 class="related-title">{{ item.title }}</h3>
              <p v-if="item.description" class="related-desc">{{ item.description }}</p>
            </div>
            <div v-if="isComingSoonItem(item)" class="related-tags">
              <span class="related-tag is-filled">Page Coming Soon</span>
            </div>
            <div v-else-if="item.tags?.length" class="related-tags">
              <span v-for="tag in item.tags" :key="tag" class="related-tag">{{ tag }}</span>
            </div>
            <Icon name="heroicons:arrow-right" class="related-arrow" />
          </component>
        </div>
      </div>

      <!-- With a long list only the top few show. This takes the place of the next card.
           Once pressed it fades out and its row collapses as the extras open. -->
      <div v-if="hasExtra" class="related-more-wrap" :class="{ 'is-gone': expanded }" :inert="expanded">
        <div class="related-more-inner">
          <button type="button" class="related-more" :aria-expanded="expanded" @click="expanded = true">
            Show More
            <Icon name="heroicons:chevron-down" class="related-more-icon" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { isComingSoon } from '#shared/utils/comingSoon'
import { useIsDark } from '~/composables/useIsDark'

const isDark = useIsDark()
const LinkComponent = resolveComponent('NuxtLink')

const isComingSoonItem = (item: RelatedItem) => isComingSoon(item.link)

export interface RelatedItem {
  title: string
  description?: string
  link: string
  image?: string
  imageDark?: string
  imageLight?: string
  tags?: string[]
  sort?: Record<string, number> // Rank per sort id, 1 = first. Only read when the page declares `relatedSorts`.
}

export interface RelatedSort {
  id: string
  label: string
}

const props = withDefaults(defineProps<{
  items: RelatedItem[]
  title?: string // Section heading. Pages that don't set one get "Related".

  /**
   * Sort choices for the dropdown, first one is the default. Leave unset for no
   * dropdown. "A-Z" is always added as the last choice.
   */
  sorts?: RelatedSort[]
}>(), {
  title: 'Related'
})

// ---------- Sorting ----------
// Items are ranked per sort id, e.g. `sort: { practical: 1, nerds: 4 }`. Lower is first.
// Equal ranks fall back to A-Z. Items with no rank for the chosen sort go to the
// end in the order they are written. A-Z needs no ranks.

const ALPHABETICAL = 'a-z'

const sortOptions = computed<RelatedSort[]>(() =>
  props.sorts?.length
    ? [...props.sorts.filter(s => s.id !== ALPHABETICAL), { id: ALPHABETICAL, label: 'A-Z' }]
    : [])

const expanded = ref(false) // Whether "Show More" has been pressed. See "Long lists" below.

// A fresh choice every visit: nothing is stored, and a different page's list of
// sorts starts over at its own first option.
const selectedSort = ref(sortOptions.value[0]?.id ?? '')
watch(sortOptions, (options) => {
  selectedSort.value = options[0]?.id ?? ''
  expanded.value = false
})

const compareByTitle = (a: RelatedItem, b: RelatedItem) =>
  a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })

const sortedItems = computed<RelatedItem[]>(() => {
  const id = selectedSort.value
  if (!sortOptions.value.length || !id) return props.items

  const entries = props.items.map((item, index) => ({ item, index }))
  if (id === ALPHABETICAL) {
    return entries.sort((a, b) => compareByTitle(a.item, b.item)).map(e => e.item)
  }

  const getRank = (item: RelatedItem) => {
    const value = item.sort?.[id]
    return typeof value === 'number' && Number.isFinite(value) ? value : null
  }
  return entries
    .sort((a, b) => {
      const ra = getRank(a.item)
      const rb = getRank(b.item)
      if (ra === null && rb === null) return a.index - b.index
      if (ra === null) return 1
      if (rb === null) return -1
      return ra - rb || compareByTitle(a.item, b.item)
    })
    .map(e => e.item)
})

// ---------- Long lists ----------
// With 6 or more items only the top 4 in the chosen sort order show, and a
// "Show More" button takes the place of the 5th card. The extras are always in the
// page but collapsed. Pressing the button opens them, and changing the sort afterwards
// keeps them open.

const COLLAPSE_AT = 6
const SHOWN_WHEN_COLLAPSED = 4

const hasExtra = computed(() => sortedItems.value.length >= COLLAPSE_AT)
const groups = computed(() => hasExtra.value
  ? [
      { id: 'head', extra: false, items: sortedItems.value.slice(0, SHOWN_WHEN_COLLAPSED) },
      { id: 'extra', extra: true, items: sortedItems.value.slice(SHOWN_WHEN_COLLAPSED) }
    ]
  : [{ id: 'head', extra: false, items: sortedItems.value }])
</script>

<style scoped>
.related-section {
  margin-top: 1rem;
  width: 100%;
  padding: 3rem 0;
  border-radius: 1.5rem;
  border: 1px solid;
  scroll-margin-top: 100px;
}

/* Heading on the left, sort dropdown on the right. The row has the same side
   padding as the cards' margin, so both ends line up with the cards below. */
.related-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin: 0 0 1rem 0;
  padding: 0 4rem;
}

.related-heading {
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 600;
  margin: 0;
}

.related-sort {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  margin-left: auto;
}

.related-sort-label {
  font-size: 1rem;
  font-weight: 500;
  opacity: 0.7;
  white-space: nowrap;
}

.related-sort-control {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.related-sort-select {
  appearance: none;
  -webkit-appearance: none;
  font: inherit;
  font-size: 1rem;
  color: inherit;
  background-color: transparent;
  border: 1px solid rgba(128, 128, 128, 0.3);
  /* Same corner radius as the .related-item cards below */
  border-radius: 1rem;
  padding: 0.7rem 2.75rem 0.7rem 1.1rem;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.related-sort-select:hover {
  background-color: rgba(128, 128, 128, 0.12);
}

.related-sort-select:focus-visible {
  outline: 2px solid rgba(128, 128, 128, 0.6);
  outline-offset: 2px;
}

/* Makes the native option list follow the site's dark / light mode */
:global(.layout-dark .related-sort-select) {
  color-scheme: dark;
}

:global(.layout-light .related-sort-select) {
  color-scheme: light;
}

.related-sort-icon {
  position: absolute;
  right: 1rem;
  width: 18px;
  height: 18px;
  opacity: 0.6;
  pointer-events: none;
}

.related-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* Long lists: the extra cards live in a group that starts at zero height. Animating the grid's
   row from 0fr to 1fr grows it to its natural height, so the section's bottom edge slides down. */
.related-group.is-extra {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden; /* keeps the collapsed cards out of the tab order */
  transition: grid-template-rows 0.35s ease, visibility 0s linear 0.35s;
}

.related-group.is-extra > .related-group-inner {
  min-height: 0;
  overflow: hidden;
}

.related-group.is-extra.is-open {
  grid-template-rows: 1fr;
  visibility: visible;
  transition: grid-template-rows 0.35s ease;
}

/* The extra cards fade in one after another. The card's place in the group is --i. */
.related-group.is-extra .related-item {
  opacity: 0;
  transition: background-color 0.2s ease, opacity 0.3s ease;
}

.related-group.is-extra.is-open .related-item {
  opacity: 1;
  transition-delay: 0s, min(calc(var(--i) * 70ms + 120ms), 700ms);
}

/* The "Show More" row fades out while its height collapses to nothing */
.related-more-wrap {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 0.35s ease, opacity 0.2s ease;
}

.related-more-wrap.is-gone {
  grid-template-rows: 0fr;
  opacity: 0;
  visibility: hidden;
  transition: grid-template-rows 0.35s ease, opacity 0.2s ease, visibility 0s linear 0.35s;
}

.related-more-inner {
  min-height: 0;
  overflow: hidden;
}

.related-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 4rem;
  text-decoration: none;
  color: inherit;
  border-radius: 1rem;
  border: 1px solid rgba(128, 128, 128, 0.3);
  margin: 0 4rem 0.5rem 4rem;
  transition: background-color 0.2s ease;
  cursor: pointer;
}

.related-image-wrapper {
  position: relative;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 0.75rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.25s ease;
}

/* Stacked on top of each other, so the old logo can fade out while the new one fades in */
.related-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.logo-fade-enter-active,
.logo-fade-leave-active {
  transition: opacity 0.25s ease;
}

.logo-fade-enter-from,
.logo-fade-leave-to {
  opacity: 0;
}

/* "Show More": a card-sized button that sits where the next card would be */
.related-more {
  box-sizing: border-box;
  width: calc(100% - 8rem);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: calc(48px + 2rem + 2px);
  margin: 0 4rem 0.5rem 4rem;
  font: inherit;
  font-weight: 600;
  color: inherit;
  background: transparent;
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 1rem;
  cursor: pointer;
  opacity: 0.75;
  transition: background-color 0.2s ease, opacity 0.2s ease;
}

.related-more:hover {
  opacity: 1;
  background-color: rgba(128, 128, 128, 0.12);
}

.related-more:focus-visible {
  outline: 2px solid rgba(128, 128, 128, 0.6);
  outline-offset: 2px;
}

.related-more-icon {
  width: 18px;
  height: 18px;
}

@media (prefers-reduced-motion: reduce) {
  .logo-fade-enter-active,
  .logo-fade-leave-active,
  .related-group.is-extra,
  .related-group.is-extra.is-open,
  .related-group.is-extra .related-item,
  .related-more-wrap,
  .related-more-wrap.is-gone {
    transition: none !important;
  }
}

.related-info {
  flex: 1;
  min-width: 0;
  transition: transform 0.25s ease;
}

.related-item:hover .related-image-wrapper,
.related-item:hover .related-info {
  transform: translateX(6px);
}

.related-title {
  font-size: 1rem;
  font-weight: 600;
  margin: 0;
  line-height: 1.3;
}

.related-desc {
  font-size: 0.85rem;
  opacity: 0.5;
  margin: 0.15rem 0 0 0;
  /* Wraps onto more lines only when the text doesn't fit. On a wide card it stays on one line */
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.related-tags {
  display: flex;
  gap: 0.4rem;
  flex-shrink: 0;
}

.related-tag {
  font-size: 0.7rem;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  opacity: 0.5;
  border: 1px solid;
}

/* Coming-soon cards: greyed out, not clickable, no hover effects */
.related-item.is-coming-soon {
  cursor: default;
}

:global(.layout-dark .related-item.is-coming-soon:hover),
:global(.layout-light .related-item.is-coming-soon:hover) {
  background-color: transparent;
}

.is-coming-soon .related-image-wrapper {
  filter: grayscale(1);
  opacity: 0.45;
}

.is-coming-soon .related-title {
  opacity: 0.55;
}

.related-item.is-coming-soon:hover .related-image-wrapper,
.related-item.is-coming-soon:hover .related-info {
  transform: none;
}

.related-item.is-coming-soon:hover .related-arrow {
  opacity: 0.25;
  transform: none;
}

/* The "Page Coming Soon" pill is filled grey instead of transparent */
.related-tag.is-filled {
  opacity: 0.8;
}

:global(.layout-dark .related-tag.is-filled) {
  background-color: rgba(255, 255, 255, 0.14);
}

:global(.layout-light .related-tag.is-filled) {
  background-color: rgba(0, 0, 0, 0.09);
}

.related-arrow {
  width: 18px;
  height: 18px;
  opacity: 0.25;
  flex-shrink: 0;
  transition: opacity 0.2s, transform 0.2s;
}

.related-item:hover .related-arrow {
  opacity: 0.6;
  transform: translateX(3px);
}

@media (max-width: 768px) {
  .related-header {
    padding: 0 2rem;
  }

  .related-item {
    padding: 1rem;
    margin: 0 2rem 0.5rem 2rem;
  }

  .related-more {
    width: calc(100% - 4rem);
    margin: 0 2rem 0.5rem 2rem;
  }

  .related-tags {
    display: none;
  }
}
</style>
