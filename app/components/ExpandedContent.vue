<template>
  <div class="expanded-content">
    <p class="expanded-description" v-html="project.longDescription"></p>
    
    <div v-if="project.status && project.status.length > 0" class="project-details">
      <div v-for="(item, index) in project.status" :key="index" class="detail-item">
        <Icon :name="item.icon" class="detail-icon" style="color: var(--accent);" />
        <span v-html="item.text"></span>
      </div>
    </div>
    
    <div class="button-group">
      <span
        v-if="comingSoon"
        class="learn-more-btn is-disabled"
        @click.stop
      >
        More Info Coming Soon
        <Icon name="heroicons:clock" class="arrow-icon" />
      </span>
      <NuxtLink 
        v-else
        :to="detailPath" 
        class="learn-more-btn"
        :prefetch="false"
        @click.stop
      >
        Learn More
        <Icon name="heroicons:arrow-right" class="arrow-icon" style="color: white;" />
      </NuxtLink>
      
      <template v-if="project.additionalButtons && project.additionalButtons.length > 0">
        <a
          v-for="(btn, btnIndex) in project.additionalButtons"
          :key="btnIndex"
          :href="btn.link"
          :target="isExternalUrl(btn.link) ? '_blank' : '_self'"
          :rel="isExternalUrl(btn.link) ? 'noopener noreferrer' : undefined"
          class="additional-btn"
          @click.stop
        >
          {{ btn.text }}<span v-if="isExternalUrl(btn.link)" class="visually-hidden"> (opens in a new tab)</span>
          <Icon 
            :name="isExternalUrl(btn.link) ? 'heroicons:arrow-top-right-on-square' : 'heroicons:arrow-right'" 
            class="arrow-icon" 
            style="color: white;" 
          />
        </a>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { isComingSoon } from '#shared/utils/comingSoon'
import { isExternalUrl } from '~/utils/links'

const props = defineProps<{
  project: any
}>()

const detailPath = computed(() => `/projects/${props.project.slug}`)
const comingSoon = computed(() => isComingSoon(detailPath.value))
</script>
