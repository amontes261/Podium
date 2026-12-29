<template>
  <template v-if="shouldShow">
    <slot />
  </template>
</template>

<script setup lang="ts">
const props = defineProps<{
  mode: 'extended' | 'summarized' | 'both'
}>()

const viewMode = inject<Ref<'extended' | 'summarized'>>('viewMode', ref('extended'))

const shouldShow = computed(() => {
  if (props.mode === 'both') return true
  return props.mode === viewMode.value
})
</script>
