<template>
  <div 
    class="inline-image-block"
    :class="{
      'with-text': !!textSide,
      'text-left': textSide === 'left',
      'text-right': textSide === 'right'
    }"
  >
    <div v-if="textSide" class="inline-image-text">
      <slot />
    </div>
    <div class="inline-image-wrapper" :style="wrapperStyle">
      <template v-for="(img, i) in resolvedImages" :key="i">
        <NuxtImg 
          :src="img.src" 
          :alt="img.alt" 
          class="inline-image"
          :style="img.style"
        />
        <span v-if="img.caption" class="inline-image-caption">{{ img.caption }}</span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useIsDark } from '~/composables/useIsDark'

interface Props {
  src: string | string[]
  srcLight?: string | string[]
  alt?: string | string[]
  caption?: string | string[]
  textSide?: 'left' | 'right'
  width?: string | string[]
  height?: string | string[]
}

const props = withDefaults(defineProps<Props>(), {
  srcLight: undefined,
  alt: '',
  caption: '',
  textSide: undefined,
  width: undefined,
  height: undefined
})

const isDark = useIsDark()

const resolvedImages = computed(() => {
  const srcs = Array.isArray(props.src) ? props.src : [props.src]
  const srcLights = Array.isArray(props.srcLight) ? props.srcLight : props.srcLight ? [props.srcLight] : []
  const alts = Array.isArray(props.alt) ? props.alt : [props.alt]
  const captions = Array.isArray(props.caption) ? props.caption : props.caption ? [props.caption] : []
  const widths = Array.isArray(props.width) ? props.width : props.width ? [props.width] : []
  const heights = Array.isArray(props.height) ? props.height : props.height ? [props.height] : []

  return srcs.map((s, i) => ({
    src: (!isDark.value && srcLights[i]) ? srcLights[i]! : s,
    alt: alts[i] || '',
    caption: captions[i] || '',
    style: {
      ...(widths[i] ? { width: widths[i] } : {}),
      ...(heights[i] ? { height: heights[i] } : {}),
      ...((widths[i] || heights[i]) ? { objectFit: 'cover' as const } : {})
    }
  }))
})

const wrapperStyle = computed(() => {
  const style: Record<string, string> = {}
  const w = Array.isArray(props.width) ? props.width[0] : props.width
  if (w) style.maxWidth = w
  return style
})
</script>

<style scoped>
.inline-image-block {
  margin: 1rem 0;
}

.inline-image-block:not(.with-text) {
  display: flex;
  justify-content: center;
}

.inline-image-block.with-text {
  display: flex;
  align-items: center;
  gap: 2rem;
}

.inline-image-block.text-left .inline-image-text {
  order: 1;
  flex: 1;
}

.inline-image-block.text-left .inline-image-wrapper {
  order: 2;
}

.inline-image-block.text-right .inline-image-text {
  order: 2;
  flex: 1;
}

.inline-image-block.text-right .inline-image-wrapper {
  order: 1;
}

.inline-image-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.inline-image-block.with-text .inline-image-wrapper {
  flex: 0 0 45%;
  max-width: 45%;
}

.inline-image {
  width: 100%;
  height: auto;
  border-radius: 1rem;
  object-fit: cover;
}

.inline-image-caption {
  font-size: 0.875rem;
  opacity: 0.6;
  font-style: italic;
  text-align: center;
}

@media (max-width: 768px) {
  .inline-image-block.with-text {
    flex-direction: column;
    gap: 0;
  }

  .inline-image-block.with-text .inline-image-wrapper {
    flex: none;
    max-width: 100%;
  }

  .inline-image-block.text-left .inline-image-text,
  .inline-image-block.text-right .inline-image-text {
    order: 2;
  }

  .inline-image-block.text-left .inline-image-wrapper,
  .inline-image-block.text-right .inline-image-wrapper {
    order: 1;
  }
}
</style>
