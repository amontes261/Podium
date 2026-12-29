<template>
  <div>
    <Head>
      <Title>Blank | AM</Title>
    </Head>
    
    <div class="page-container">
      <img width="100" :src="isDark ? '/logo_white.png' : '/logo_black.png'" alt="Logo" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useIsDark } from '~/composables/useIsDark'

definePageMeta({
  layout: 'blank'
})

const isDark = useIsDark()
</script>

<style scoped>
.page-container {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>