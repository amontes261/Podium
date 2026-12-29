<template>
  <Transition name="privacy-notice">
    <section
      v-if="visible"
      data-privacy-notice
      class="privacy-notice"
      :class="isDark ? 'privacy-notice-dark' : 'privacy-notice-light'"
      aria-label="Privacy notice"
    >
      <p class="privacy-notice-text">
        This site uses <b>Functional Cookies only</b>.
        <NuxtLink
          to="/privacy"
          class="privacy-notice-link"
          aria-label="Click here to learn more about how this site handles privacy"
        >Click here</NuxtLink>
        to learn more.
      </p>
      <button
        type="button"
        class="privacy-notice-close"
        aria-label="Dismiss privacy notice"
        @click="dismiss"
      >
        <Icon name="heroicons:x-mark" class="privacy-notice-close-icon" aria-hidden="true" />
      </button>
    </section>
  </Transition>
</template>

<script setup lang="ts">
import { STORAGE_KEYS } from '~/utils/storageKeys'
import { useIsDark } from '~/composables/useIsDark'

// A one-line notice pinned to the bottom of the screen until the visitor dismisses it.
// The dismissal is remembered in localStorage under a key the privacy page lists. It starts
// hidden and is only shown after mount, so server and client render the same HTML.
const STORAGE_KEY = STORAGE_KEYS.privacyNoticeDismissed

const isDark = useIsDark()

const visible = ref(false)

onMounted(() => {
  try {
    visible.value = localStorage.getItem(STORAGE_KEY) !== '1'
  } catch {
    visible.value = true // Storage blocked by private mode or strict settings: show the notice each visit
  }
})

const dismiss = () => {
  visible.value = false
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Nothing to do. The notice just comes back on the next visit
  }

  // The button is gone now, so hand keyboard focus to the page instead of losing it
  document.getElementById('main-content')?.focus({ preventScroll: true })
}
</script>

<style scoped>
/* Same width as the navbar and the page content: 1200px, with 1.5rem of margin on narrow
   screens. It sits on the bottom edge with rounded top corners. */
.privacy-notice {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  width: calc(100% - 3rem);
  max-width: 1200px;
  margin: 0 auto;
  /* above page content, below the skip link at 10000 and the navbar's dropdowns */
  z-index: 900;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 0.85rem 3.5rem 0.85rem 1.5rem;
  padding-bottom: calc(0.85rem + env(safe-area-inset-bottom, 0px));
  border: 1px solid;
  border-bottom: none;
  border-radius: 1rem 1rem 0 0;
  font-size: 0.95rem;
  line-height: 1.4;
  text-align: center;
  /* The frosted-glass background and blur are set in overrides.css under
     data-privacy-notice, next to the navbar's matching glass. */
}

.privacy-notice-dark {
  border-color: rgba(255, 255, 255, 0.08);
  box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.3);
  color: #ffffff;
}

.privacy-notice-light {
  border-color: rgba(0, 0, 0, 0.06);
  box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.06);
  color: #111111;
}

.privacy-notice-text {
  margin: 0;
}

.privacy-notice-link {
  color: cornflowerblue;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.privacy-notice-link:hover {
  opacity: 0.8;
}

.privacy-notice-close {
  position: absolute;
  top: 50%;
  right: 0.75rem;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: none;
  border-radius: 50%;
  background: none;
  color: inherit;
  cursor: pointer;
  opacity: 0.7;
  transition: opacity 0.2s ease, background-color 0.2s ease;
}

.privacy-notice-close:hover {
  opacity: 1;
  background-color: rgba(128, 128, 128, 0.2);
}

.privacy-notice-close-icon {
  width: 1.25rem;
  height: 1.25rem;
}

.privacy-notice-enter-active,
.privacy-notice-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.privacy-notice-enter-from,
.privacy-notice-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

@media (max-width: 640px) {
  .privacy-notice {
    justify-content: flex-start;
    text-align: left;
    padding-left: 1rem;
    font-size: 0.9rem;
  }
}
</style>
