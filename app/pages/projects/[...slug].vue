<template>
  <div>
    <ProjectDetail
      v-if="page"
      :project-title="page.title"
      :project-subtitle="page.subtitle"
      :project-icon="page.projectIcon"
      :project-icon-dark="page.iconDark"
      :project-icon-light="page.iconLight"
      :icon-surround="page.iconSurround"
      :project-slug="page.projectSlug"
      :meta-icon="page.metaIcon"
      :meta-text="page.metaText"
      :meta-by-view="page.metaByView"
      :show-toc="page.showToc"
      :sections="page.sections"
      :show-view-toggle="page.showViewToggle"
    >
      <ContentRenderer :value="page" :prose="false" :components="contentComponents" />

      <template v-if="page.related.length" #related>
        <RelatedItems
          :items="page.related"
          :title="page.relatedTitle || undefined"
          :sorts="page.relatedSorts || undefined"
        />
      </template>
    </ProjectDetail>
  </div>
</template>

<script setup lang="ts">
import ExternalLink from '~/components/ExternalLink'

definePageMeta({
  layout: 'project'
})

const route = useRoute()
const path = computed(() => {
  const slug = route.params.slug
  const parts = Array.isArray(slug) ? slug : [slug]
  return `/projects/${parts.filter(Boolean).join('/')}`
})

const { data: page } = await useAsyncData(
  () => `project:${path.value}`,
  () => queryCollection('projects').path(path.value).first()
)

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Project not found', fatal: true })
}

useHead({
  title: () => page.value?.pageTitle ?? `${page.value?.title} | AM`
})

// Link previews: the subtitle becomes the description, and og:description follows it.
const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/+$/, '')
useSeoMeta({
  description: () => page.value?.subtitle,
  ogType: 'article',
  ogImage: () => page.value?.ogImage
    ? { url: new URL(page.value.ogImage, `${siteUrl}/`).href, alt: page.value.title }
    : undefined
})

const contentComponents = { a: ExternalLink }
</script>
