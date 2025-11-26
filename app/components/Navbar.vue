<template>
  <nav :class="isDark ? 'navbar-dark' : 'navbar-light'" class="navbar">
    <div class="navbar-container">
      <NuxtLink to="/" class="navbar-brand">
        <img 
          :src="isDark ? '/logo_white.png' : '/logo_black.png'" 
          alt="AM Logo" 
          class="navbar-logo"
        />
      </NuxtLink>
      
      <div class="navbar-links">
        <NuxtLink to="/" class="nav-link">Home</NuxtLink>
        <NuxtLink to="/about" class="nav-link">About Me</NuxtLink>
        <NuxtLink to="/projects" class="nav-link">Projects</NuxtLink>
        <a href="/resume.pdf" target="_blank" class="nav-link">Resume</a>
        <NuxtLink to="/contact" class="nav-link">Contact</NuxtLink>
        
        <button @click="toggleTheme" class="theme-toggle" :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'">
          <Icon v-if="isDark" name="heroicons:sun" class="theme-icon sun-icon" :class="{ 'animating': isAnimating }" />
          <Icon v-else name="heroicons:moon" class="theme-icon moon-icon" :class="{ 'animating': isAnimating }" />
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
const colorMode = useColorMode()
const isAnimating = ref(false)

const isDark = computed({
  get() {
    return colorMode.value === 'dark'
  },
  set() {
    colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
  }
})

const toggleTheme = () => {
  isAnimating.value = true
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
  
  setTimeout(() => {
    isAnimating.value = false
  }, 600)
}
</script>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 1rem 2rem;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.navbar-dark {
  background-color: rgba(17, 17, 17, 0.95);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.navbar-light {
  background-color: rgba(255, 255, 255, 0.95);
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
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
  background: linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%);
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
  background: linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%);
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

.navbar-dark .theme-toggle:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.navbar-light .theme-toggle:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.theme-icon {
  width: 1.25rem;
  height: 1.25rem;
  transition: transform 0.3s ease;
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

@media (max-width: 768px) {
  .navbar {
    padding: 1rem;
  }
  
  .navbar-links {
    gap: 1rem;
  }
  
  .nav-link {
    font-size: 0.9rem;
  }
}
</style>
