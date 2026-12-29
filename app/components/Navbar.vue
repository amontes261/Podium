<template>
  <nav :class="[isDark ? 'navbar-dark' : 'navbar-light', { 'navbar-scrolled': scrolled }]" class="navbar" data-navbar aria-label="Main">
    <div class="navbar-container">
      <NuxtLink to="/" class="navbar-brand" aria-label="Alex Montes, home">
        <img 
          :src="isDark ? '/logo_white.png' : '/logo_black.png'" 
          alt="" 
          class="navbar-logo"
        />
      </NuxtLink>
      
      <div class="navbar-links desktop-links">
        <NuxtLink v-for="link in navLinks" :key="link.to" :to="link.to" class="nav-link" data-dot-attractor>{{ link.label }}</NuxtLink>
        <a href="/resume.pdf" target="_blank" rel="noopener" class="nav-link" data-dot-attractor>Resume<span class="visually-hidden"> (opens in a new tab)</span></a>
        
        <div class="nav-actions">
          <!-- data-search-origin marks what the search panel grows out of. See SiteSearch.vue.
               The bar shows on wide screens. The icon takes its place on narrower ones. -->
          <button
            type="button"
            class="search-bar search-trigger"
            :class="{ 'is-open': searchOpen }"
            data-search-origin
            aria-keyshortcuts="/"
            title="Search (/ or Ctrl/⌘ K)"
            @click="openSearch"
          >Press / to search</button>

          <button
            type="button"
            class="theme-toggle search-trigger search-icon-btn"
            :class="{ 'is-open': searchOpen }"
            data-search-origin
            aria-label="Search the site"
            title="Search (/ or Ctrl/⌘ K)"
            @click="openSearch"
          >
            <Icon name="heroicons:magnifying-glass" class="theme-icon" />
          </button>

          <NuxtLink to="/chat" class="theme-toggle chat-link" aria-label="Chat with the site's AI assistant" title="Ask AI">
            <Icon name="heroicons:chat-bubble-oval-left-ellipsis" class="theme-icon" />
          </NuxtLink>

          <span class="theme-toggle-wrap">
            <button @click="toggleTheme" class="theme-toggle" :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'">
              <Icon v-if="isDark" name="heroicons:sun" class="theme-icon sun-icon" :class="{ 'animating': isAnimating }" />
              <Icon v-else name="heroicons:moon" class="theme-icon moon-icon" :class="{ 'animating': isAnimating }" />
            </button>
            <span class="theme-bubble-region" role="status">
              <Transition name="theme-bubble">
                <span v-if="confirmingLight" class="theme-bubble">Bad idea. Are you sure?</span>
              </Transition>
            </span>
          </span>
        </div>
      </div>

      <div class="mobile-controls">
        <button
          type="button"
          class="theme-toggle search-trigger"
          :class="{ 'is-open': searchOpen }"
          data-search-origin
          aria-label="Search the site"
          @click="openSearch"
        >
          <Icon name="heroicons:magnifying-glass" class="theme-icon" />
        </button>

        <NuxtLink to="/chat" class="theme-toggle chat-link" aria-label="Chat with the site's AI assistant" @click="mobileMenuOpen = false">
          <Icon name="heroicons:chat-bubble-oval-left-ellipsis" class="theme-icon" />
        </NuxtLink>

        <span class="theme-toggle-wrap">
          <button @click="toggleTheme" class="theme-toggle" :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'">
            <Icon v-if="isDark" name="heroicons:sun" class="theme-icon sun-icon" :class="{ 'animating': isAnimating }" />
            <Icon v-else name="heroicons:moon" class="theme-icon moon-icon" :class="{ 'animating': isAnimating }" />
          </button>
          <span class="theme-bubble-region" role="status">
            <Transition name="theme-bubble">
              <span v-if="confirmingLight" class="theme-bubble">Bad idea. Are you sure?</span>
            </Transition>
          </span>
        </span>
        
        <button
          type="button"
          ref="hamburgerRef"
          @click="mobileMenuOpen = !mobileMenuOpen"
          class="hamburger-toggle"
          :aria-label="mobileMenuOpen ? 'Close menu' : 'Open menu'"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-menu"
        >
          <Icon :name="mobileMenuOpen ? 'heroicons:x-mark' : 'heroicons:bars-3'" class="hamburger-icon" />
        </button>
      </div>
    </div>

    <!-- Mobile Menu -->
    <Transition name="mobile-menu">
      <div v-if="mobileMenuOpen" id="mobile-menu" class="mobile-menu">
        <NuxtLink v-for="link in navLinks" :key="link.to" :to="link.to" class="mobile-nav-link" @click="mobileMenuOpen = false">{{ link.mobileLabel ?? link.label }}</NuxtLink>
        <a href="/resume.pdf" target="_blank" rel="noopener" class="mobile-nav-link" @click="mobileMenuOpen = false">Resume<span class="visually-hidden"> (opens in a new tab)</span></a>
      </div>
    </Transition>

    <SiteSearch v-model:open="searchOpen" />
  </nav>
</template>

<script setup lang="ts">
import { useIsDark } from '~/composables/useIsDark'

const colorMode = useColorMode()

// The site's pages, in both the desktop links and the mobile menu. The mobile menu has
// room for a longer label. The resume link is separate because it opens the PDF in a
// new tab.
const navLinks: { to: string; label: string; mobileLabel?: string }[] = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About', mobileLabel: 'About Me' },
  { to: '/projects', label: 'Projects' },
  { to: '/contact', label: 'Contact' }
]

const isAnimating = ref(false)
const mobileMenuOpen = ref(false)
const scrolled = ref(false)
const searchOpen = ref(false)
const hamburgerRef = ref<HTMLElement | null>(null)

// Escape closes the mobile menu and hands focus back to the button that opened it
const onEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && mobileMenuOpen.value) {
    mobileMenuOpen.value = false
    hamburgerRef.value?.focus()
  }
}
onMounted(() => window.addEventListener('keydown', onEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', onEscape))

const openSearch = () => {
  mobileMenuOpen.value = false
  searchOpen.value = true
}

const isDark = useIsDark()

// Easter egg: going from dark to light first shows a speech bubble. Only a second click
// within CONFIRM_MS lets the switch through. Otherwise the bubble goes away and the
// next click starts over. Light to dark switches straight away.
const CONFIRM_MS = 5000
const confirmingLight = ref(false)
let confirmTimer: ReturnType<typeof setTimeout> | undefined

const clearConfirm = () => {
  clearTimeout(confirmTimer)
  confirmingLight.value = false
}
onBeforeUnmount(() => clearTimeout(confirmTimer))

const toggleTheme = () => {
  if (isDark.value && !confirmingLight.value) {
    confirmingLight.value = true
    confirmTimer = setTimeout(clearConfirm, CONFIRM_MS)
    return
  }
  clearConfirm()

  isAnimating.value = true
  colorMode.preference = isDark.value ? 'light' : 'dark'
  
  setTimeout(() => {
    isAnimating.value = false
  }, 600)
}

// Track scrolling, since the navbar turns into the floating pill once scrolled. Also
// close the mobile menu when the window grows past phone width.
onMounted(() => {
  const handleScroll = () => {
    scrolled.value = window.scrollY > 10
  }
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll() // check initial state

  const handleResize = () => {
    if (window.innerWidth > 768 && mobileMenuOpen.value) {
      mobileMenuOpen.value = false
    }
  }
  
  window.addEventListener('resize', handleResize)
  
  onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
    window.removeEventListener('resize', handleResize)
  })
})
</script>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: calc(100% - 3rem);
  max-width: 1200px;
  z-index: 1000;
  padding: 0.75rem 2rem;
  /* Only the docked <-> floating-pill properties animate. `all` also animated
     width/padding, so a momentary viewport resize made the navbar visibly morph. */
  transition-property: top, border-radius, border-color, box-shadow, background-color;
  transition-duration: 0.4s;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid transparent;
  border-radius: 0;
}

.navbar-scrolled {
  top: 0.75rem;
  border-radius: 1rem;
}

.navbar-scrolled.navbar-dark {
  border-color: rgba(255, 255, 255, 0.08);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
}

.navbar-scrolled.navbar-light {
  border-color: rgba(0, 0, 0, 0.06);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
}

.navbar-container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.navbar-brand {
  display: flex;
  align-items: center;
  text-decoration: none;
  transition: opacity 0.3s ease;
}

.navbar-brand:hover {
  opacity: 0.8;
}

.navbar-logo {
  height: 40px;
  width: auto;
  transition: opacity 0.3s ease;
}

.navbar-links {
  display: flex;
  align-items: center;
  gap: 2rem;
}

.nav-link {
  text-decoration: none;
  font-weight: 500;
  transition: all 0.3s ease;
  position: relative;
  padding-bottom: 4px;
}

.navbar-dark .nav-link {
  color: rgba(255, 255, 255, 0.8);
}

.navbar-light .nav-link {
  color: rgba(0, 0, 0, 0.7);
}

.nav-link::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0%;
  height: 2px;
  background: linear-gradient(90deg, var(--accent) 0%, var(--accent-light) 100%);
  transition: width 0.3s ease;
}

.nav-link:hover::after {
  width: 100%;
}

.nav-link:hover {
  opacity: 1;
}

.navbar-dark .nav-link:hover {
  color: #ffffff;
}

.navbar-light .nav-link:hover {
  color: #000000;
}

.nav-link.router-link-active {
  opacity: 1;
  font-weight: 600;
}

.navbar-dark .nav-link.router-link-active {
  color: #ffffff;
}

.navbar-light .nav-link.router-link-active {
  color: #000000;
}

.nav-link.router-link-active::after {
  width: 50%;
  background: linear-gradient(90deg, var(--accent) 0%, var(--accent-light) 100%);
  animation: pulse 2s ease-in-out infinite;
}

.nav-link.router-link-active:hover::after {
  width: 100%;
  animation: none;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scaleX(1);
  }
  50% {
    opacity: 0.7;
    transform: scaleX(0.95);
  }
}

/* Search, chat + theme toggle sit together, closer than the 2rem link gap */
.nav-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.theme-toggle {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s ease;
}

.navbar-dark .theme-toggle {
  color: #ffffff;
}

.navbar-light .theme-toggle {
  color: #111111;
}

.theme-toggle:hover {
  transform: scale(1.1);
}

/* ── "Are you sure?" speech bubble on the dark -> light switch ──
   The bubble hangs below the button with its tail pointing up at the icon. The region
   is a persistent live region so screen readers announce the text when it appears. */
.theme-toggle-wrap {
  position: relative;
  display: flex;
}

.theme-bubble-region {
  position: absolute;
  top: 100%;
  right: 0;
  width: 0;
  height: 0;
  pointer-events: none;
}

.theme-bubble {
  position: absolute;
  top: 0.65rem;
  right: 0;
  white-space: nowrap;
  padding: 0.5rem 0.85rem;
  border-radius: 0.75rem;
  background-color: #ffffff;
  color: #111111;
  font-size: 0.85rem;
  font-weight: 600;
  line-height: 1.2;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
  transform-origin: calc(100% - 1.25rem) 0;
}

/* tail: a rotated square centered under the 2.5rem-wide button */
.theme-bubble::before {
  content: '';
  position: absolute;
  top: -5px;
  right: calc(1.25rem - 5px);
  width: 10px;
  height: 10px;
  background-color: inherit;
  transform: rotate(45deg);
  border-radius: 2px;
}

.theme-bubble-enter-active {
  transition: opacity 0.2s ease, transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.theme-bubble-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.theme-bubble-enter-from,
.theme-bubble-leave-to {
  opacity: 0;
  transform: scale(0.85) translateY(-4px);
}

/* ── Search bar ──
   A rounded bar with just the hint text. The search panel grows out of it, so while
   the panel is open the bar fades out and leaves its space empty. */
.search-bar {
  display: flex;
  align-items: center;
  width: clamp(9.5rem, 15vw, 12.5rem);
  height: 2.25rem;
  margin-right: 0.5rem;
  padding: 0 0.9rem;
  font: inherit;
  font-size: 0.85rem;
  text-align: left;
  white-space: nowrap;
  border: 1px solid;
  border-radius: 0.75rem;
  cursor: text;
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, opacity 0.12s ease;
}

.navbar-dark .search-bar {
  color: rgba(255, 255, 255, 0.55);
  background-color: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.14);
}

.navbar-light .search-bar {
  color: rgba(0, 0, 0, 0.5);
  background-color: rgba(0, 0, 0, 0.04);
  border-color: rgba(0, 0, 0, 0.12);
}

.navbar-dark .search-bar:hover {
  color: rgba(255, 255, 255, 0.8);
  background-color: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.25);
}

.navbar-light .search-bar:hover {
  color: rgba(0, 0, 0, 0.75);
  background-color: rgba(0, 0, 0, 0.07);
  border-color: rgba(0, 0, 0, 0.22);
}

.search-trigger.is-open {
  opacity: 0;
  transition: opacity 0.12s ease;
}

/* Wide screens get the bar. The icon button is for the in-between widths */
.search-icon-btn {
  display: none;
}

@media (min-width: 769px) and (max-width: 960px) {
  .search-bar {
    display: none;
  }

  .search-icon-btn {
    display: flex;
  }
}

.navbar-dark .theme-toggle:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.navbar-light .theme-toggle:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

/* Chat icon turns blue while on /chat. This beats the forced white/black icon colors below. */
.navbar-dark .chat-link.router-link-active .theme-icon,
.navbar-dark .chat-link.router-link-active .theme-icon path,
.navbar-light .chat-link.router-link-active .theme-icon,
.navbar-light .chat-link.router-link-active .theme-icon path {
  color: var(--accent) !important;
  fill: var(--accent) !important;
  stroke: var(--accent) !important;
}

.theme-icon {
  width: 1.25rem;
  height: 1.25rem;
  transition: transform 0.3s ease;
}

.navbar-dark .theme-icon,
.navbar-dark .theme-icon svg,
.navbar-dark .theme-icon path {
  color: #ffffff !important;
  fill: #ffffff !important;
  stroke: #ffffff !important;
}

.navbar-light .theme-icon,
.navbar-light .theme-icon svg,
.navbar-light .theme-icon path {
  color: #111111 !important;
  fill: #111111 !important;
  stroke: #111111 !important;
}

.sun-icon.animating {
  animation: sunset 0.6s ease-in-out;
}

.moon-icon.animating {
  animation: moonset 0.6s ease-in-out;
}

@keyframes sunset {
  0% {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  50% {
    transform: translateY(8px) scale(0.9);
    opacity: 0.7;
  }
  100% {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes moonset {
  0%, 100% {
    transform: translateX(0) scale(1);
    opacity: 1;
  }
  25% {
    transform: translateX(-3px) scale(1.1);
    opacity: 0.8;
  }
  75% {
    transform: translateX(3px) scale(1.1);
    opacity: 0.8;
  }
}

.mobile-controls {
  display: none;
  align-items: center;
  gap: 0.5rem;
}

.hamburger-toggle {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.5rem;
  transition: all 0.3s ease;
}

.navbar-dark .hamburger-toggle {
  color: #ffffff !important;
}

.navbar-dark .hamburger-toggle svg {
  color: #ffffff !important;
  fill: #ffffff !important;
}

.navbar-light .hamburger-toggle {
  color: #111111 !important;
}

.navbar-light .hamburger-toggle svg {
  color: #111111 !important;
  fill: #111111 !important;
}

.hamburger-toggle:hover {
  transform: scale(1.05);
}

.navbar-dark .hamburger-toggle:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.navbar-light .hamburger-toggle:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.hamburger-icon {
  width: 1.5rem;
  height: 1.5rem;
}

.mobile-menu {
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  padding: 1rem;
  gap: 0.5rem;
  border-radius: 0.75rem;
  border: 1px solid;
  margin: 0 0.5rem;
}

/* Solid, same as the page background. A blur here can't work: the navbar above it
   already has a backdrop-filter, and a nested one only sees the navbar, not the page,
   so a see-through menu just showed the page text through it. */
.navbar-dark .mobile-menu {
  background-color: #111111;
  border-color: rgba(255, 255, 255, 0.08);
}

.navbar-light .mobile-menu {
  background-color: #f5f5f5;
  border-color: rgba(0, 0, 0, 0.06);
}

.mobile-nav-link {
  text-decoration: none;
  font-weight: 500;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  transition: all 0.3s ease;
}

.navbar-dark .mobile-nav-link {
  color: rgba(255, 255, 255, 0.8);
}

.navbar-light .mobile-nav-link {
  color: rgba(0, 0, 0, 0.7);
}

.navbar-dark .mobile-nav-link:hover,
.navbar-dark .mobile-nav-link.router-link-active {
  background-color: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

.navbar-light .mobile-nav-link:hover,
.navbar-light .mobile-nav-link.router-link-active {
  background-color: rgba(0, 0, 0, 0.05);
  color: #000000;
}

.mobile-menu-enter-active,
.mobile-menu-leave-active {
  transition: all 0.3s ease;
}

.mobile-menu-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

.mobile-menu-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (max-width: 768px) {
  .navbar {
    padding: 1rem;
  }
  
  .desktop-links {
    display: none;
  }
  
  .mobile-controls {
    display: flex;
  }
}
</style>
