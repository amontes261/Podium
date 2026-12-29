<template>
  <Transition name="fade" @after-leave="pageReady = true">
    <div v-if="isLoading" class="loading-overlay">
      <div class="loader-stack">
        <div class="loader"></div>

        <!-- Revealed purely by CSS after 5s: on a slow connection the JS that
             hides this overlay hasn't loaded yet, so a JS timer couldn't run. -->
        <p class="loader-hint">Slow connection, hang tight…</p>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const isLoading = ref(true)

// Only script can remove this overlay, so without JavaScript it would cover the page
// forever. Swap the spinner for a plain notice instead. This uses CSS rather than markup
// in a <noscript> tag, which Vue would have to hydrate.
useHead({
  noscript: [{
    innerHTML: '<style>.loader-stack{display:none}.loading-overlay::after{content:"This page requires JavaScript.";color:#fff;font-size:1rem;padding:0 1.5rem;text-align:center}html.light .loading-overlay::after{color:#111}</style>'
  }]
})

// Set once the overlay has finished fading out. The homepage waits for it before
// fading its content in. See "Fade-in" in pages/index.vue.
const pageReady = useState('page-ready', () => false)

onMounted(() => {
  setTimeout(() => {
    isLoading.value = false
  }, 100)
})
</script>

<style scoped>
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #111111;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

/* Light mode: same background as the page. Written as :global(html.light .x), not
   :global(html.light) .x, which would compile to just html.light. */
:global(html.light .loading-overlay) {
  background-color: #f5f5f5;
}

:global(html.light .loader-hint) {
  color: #111111;
}

.loader-stack {
  position: relative;
}

/* Absolutely positioned so the spinner stays dead-center when the text appears */
.loader-hint {
  position: absolute;
  top: calc(100% + 1.25rem);
  left: 50%;
  transform: translateX(-50%);
  margin: 0;
  white-space: nowrap;
  font-size: 0.8rem;
  color: #ffffff;
  opacity: 0;
  animation: hint-in 0.6s ease 5s forwards;
}

@keyframes hint-in {
  to { opacity: 0.85; }
}

.loader {
  width: 65px;
  aspect-ratio: 1;
  position: relative;
}

.loader:before,
.loader:after {
  content: "";
  position: absolute;
  border-radius: 50px;
  box-shadow: 0 0 0 3px inset var(--accent);
  animation: l4 2.5s infinite;
}

.loader:after {
  animation-delay: -1.25s;
}

@keyframes l4 {
  0%    { inset: 0 35px 35px 0; }
  12.5% { inset: 0 35px 0 0; }
  25%   { inset: 35px 35px 0 0; }
  37.5% { inset: 35px 0 0 0; }
  50%   { inset: 35px 0 0 35px; }
  62.5% { inset: 0 0 0 35px; }
  75%   { inset: 0 0 35px 35px; }
  87.5% { inset: 0 0 35px 0; }
  100%  { inset: 0 35px 35px 0; }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
