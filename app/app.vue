<template>
  <a v-if="showNavbar" href="#main-content" class="skip-link" @click.prevent="skipToMain">Skip to main content</a>
  <NuxtRouteAnnouncer />
  <Navbar v-if="showNavbar" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <PrivacyNotice v-if="showNavbar" />
</template>

<script setup lang="ts">
const route = useRoute()
const showNavbar = computed(() => route.path !== '/blank')

// ---------- Link previews & SEO: site-wide defaults ----------
// og:title & og:description follow each page's <title> & description via plugins/seo-infer.ts
// Project pages override the description, type & image in pages/projects/[...slug].vue
// Preview scrapers need absolute URLs, so they're built from the public site URL
const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/+$/, '')
const pageUrl = computed(() => siteUrl + route.path)

useSeoMeta({
  description: 'By Alex Montes.', // Each page should set one in its own <Head>, this should just be a fallback
  ogSiteName: 'The AM Portfolio',
  ogType: 'website',
  ogUrl: pageUrl,
  ogImage: {
    url: `${siteUrl}/og-image.png`,
    alt: 'The AM logo'
  },
  twitterCard: 'summary'
})

useHead({
  link: [
    { rel: 'canonical', href: pageUrl },

    // iOS home-screen icon / fallback icon for some link previews
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
  ]
})

function skipToMain() {
  const main = document.getElementById('main-content')
  if (!main) return
  main.focus()
  main.scrollIntoView({ block: 'start' })
}
</script>
