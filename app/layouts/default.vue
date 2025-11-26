<template>
  <div :class="isDark ? 'layout-dark' : 'layout-light'" class="layout">
    <LoadingOverlay />
    <Navbar />
    <main class="main-content">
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

html,
body {
  background-color: #111111;
  color: #ffffff;
  transition: background-color 0.3s ease, color 0.3s ease;
}

html.light,
body.light {
  background-color: #f5f5f5;
  color: #111111;
}

.layout-dark {
  background-color: #111111;
  color: #ffffff;
}

.layout-light {
  background-color: #f5f5f5;
  color: #111111;
}

.main-content {
  padding-top: 80px;
}
</style>
