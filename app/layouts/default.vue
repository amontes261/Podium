<template>
  <div :class="isDark ? 'layout-dark' : 'layout-light'" class="layout">
    <LoadingOverlay />
    <main id="main-content" class="main-content" tabindex="-1">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useIsDark } from '~/composables/useIsDark'

const isDark = useIsDark()
</script>

<style>
/* Background & text color: .layout in assets/css/main.css */
.layout {
  min-height: 100vh;
  /* On phones 100vh is the height with the browser toolbars hidden, which is taller than
     the visible screen, so a page that exactly fills it still scrolls. svh is the
     visible height with the toolbars showing. */
  min-height: 100svh;
  transition: background-color 0.3s ease, color 0.3s ease;
}

.main-content {
  padding-top: 80px;
}
</style>
