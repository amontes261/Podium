<template>
  <!-- Toggle buttons with aria-pressed rather than tabs: real tabs need arrow-key
       handling, and plain buttons already work with Tab, Enter and Space. -->
  <div
    class="segmented-control"
    :style="{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }"
    role="group"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="modelValue === option.value"
      class="segment"
      :class="{ active: modelValue === option.value }"
      @click="$emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
    <div class="segment-indicator" :style="indicatorStyle" aria-hidden="true"></div>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
/**
 * The sliding-pill switcher used for the projects filter, the About page's skill
 * categories and journey filter, and a project page's Extended / Summarized toggle.
 *
 * Per-page tweaks go through CSS variables set on the component from the page:
 *   --segment-padding, --segment-min-width, --segment-font-size: the buttons
 *   --segment-color: text of the buttons that aren't selected
 *   --segment-indicator-transition
 */
const props = defineProps<{
  modelValue: T
  options: { label: string; value: T }[]
  label: string // Accessible name of the group, e.g. "Filter projects"
  indicatorBackground?: string // Background of the sliding pill. Defaults to the accent gradient
}>()

defineEmits<{ 'update:modelValue': [value: T] }>()

const indicatorStyle = computed(() => {
  const index = props.options.findIndex(o => o.value === props.modelValue)
  return {
    // The buttons sit inside the control's 0.25rem padding, so the pill starts there
    // and is exactly one button wide. translateX(n * 100%) then lands on button n.
    width: `calc((100% - 0.5rem) / ${props.options.length})`,
    transform: `translateX(${index * 100}%)`,

    ...(props.indicatorBackground && { background: props.indicatorBackground })
  }
})
</script>

<style scoped>
.segmented-control {
  position: relative;
  display: inline-grid;
  background-color: var(--accent-tint);
  border-radius: 2rem;
  padding: 0.25rem;
}

.segment {
  position: relative;
  z-index: 1;
  padding: var(--segment-padding, 0.5rem 1.5rem);
  border: none;
  background: none;
  cursor: pointer;
  font-weight: 500;
  /* 1em and currentColor are what the button would inherit anyway */
  font-size: var(--segment-font-size, 1em);
  color: var(--segment-color, currentColor);
  transition: color 0.3s ease;
  border-radius: 1.75rem;
  min-width: var(--segment-min-width, 100px);
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}

.segment.active {
  color: white;
}

.segment-indicator {
  position: absolute;
  top: 0.25rem;
  left: 0.25rem;
  bottom: 0.25rem;
  /* width + translateX set inline */
  background: var(--accent-gradient);
  border-radius: 1.75rem;
  transition: var(--segment-indicator-transition, transform 0.3s ease, background 0.3s ease);
  z-index: 0;
}
</style>
