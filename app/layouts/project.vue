<template>
  <div :class="isDark ? 'layout-dark' : 'layout-light'" class="project-layout">
    <LoadingOverlay />
    <main id="main-content" tabindex="-1">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useIsDark } from '~/composables/useIsDark'

const isDark = useIsDark()
</script>

<style>
/* Background & text color: .project-layout in assets/css/main.css */
.project-layout {
  min-height: 100vh;
  transition: background-color 0.3s ease, color 0.3s ease;
}
</style>
