<template>
  <div :class="isDark ? 'layout-dark' : 'layout-light'" class="layout">
    <main>
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const colorMode = useColorMode()

const isDark = computed(() => colorMode.value === 'dark')
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.layout {
  min-height: 100vh;
  transition: background-color 0.3s ease, color 0.3s ease;
}

.layout-dark {
  background-color: #2d2d2d;
  color: #ffffff;
}

.layout-light {
  background-color: #f5f5f5;
  color: #111111;
}
</style>
