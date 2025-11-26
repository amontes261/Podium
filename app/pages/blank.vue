<template>
  <div>
    <Head>
      <Title>Blank | AM</Title>
    </Head>
    
    <div class="page-container">
      <img width="75" :src="isDark ? '/logo_white.png' : '/logo_black.png'" alt="Logo" />
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'blank'
})

const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')
</script>

<style scoped>
.page-container {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>