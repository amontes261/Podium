<template>
  <main id="main-content" class="error-page">
    <div class="error-container">
      <div class="error-card">
        <div class="cat-image-wrapper">
          <img
            v-if="catSrc"
            :src="catSrc"
            alt="Confused cat"
            class="cat-image"
          />
          <div v-else class="cat-placeholder">🐱</div>
        </div>
        <h1 class="error-title text-gradient">Page Not Found</h1>
        <p class="error-message">{{ catName }} could not find what you were looking for.</p>
        <button class="home-btn" @click="handleGoBack">{{ canGoBack ? 'Go Back' : 'Go Home' }}</button>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
defineProps<{ error: { statusCode: number; message: string } }>()

const catNames = [
  'Shadow', 'Luna', 'Mochi', 'Biscuit', 'Noodle',
  'Pickles', 'Waffles', 'Beans', 'Tofu', 'Mango',
  'Pepper', 'Olive', 'Cleo', 'Ziggy', 'Pumpkin',
  'Gizmo', 'Nugget', 'Sage', 'Basil', 'Clover',
  'Maple', 'Hazel', 'Juniper', 'Jasper', 'Miso',
  'Kiwi', 'Peach', 'Plum', 'Chai', 'Mocha',
  'Latte', 'Espresso', 'Boba', 'Roux', 'Sable',
  'Ember', 'Ash', 'Flint', 'Onyx', 'Slate',
  'Pebble', 'Dusk', 'Haze', 'Fog', 'Nimbus',
  'Cosmo', 'Nova', 'Orbit', 'Comet', 'Soleil',
  'Rio', 'Indie', 'Scout', 'Remy', 'Frankie',
  'Louie', 'Otis', 'Archie', 'Theo', 'Milo',
  'Felix', 'Oscar', 'Rudy', 'Gus', 'Benny',
  'Coco', 'Taro', 'Sesame', 'Truffle', 'Sorbet',
  'Matcha', 'Honey', 'Butterscotch', 'Cashew', 'Walnut'
]

// Picked once on the server and carried to the browser with useState, so hydration
// doesn't swap in a different name.
const catName = useState('error-cat-name', () => catNames[Math.floor(Math.random() * catNames.length)]!)

const catSrc = ref('')

// A random GIF from TheCatAPI. If that fails, the 🐱 placeholder stays.
if (import.meta.client) {
  $fetch<{ url?: string }>('/api/cat')
    .then((data) => {
      if (data?.url) catSrc.value = data.url
    })
    .catch(() => {})
}

// "Go Back" only when the previous page is one of ours. Otherwise it's "Go Home": the
// link came from another site, or the address was typed or opened in a new tab.
// - history.state.back: Vue Router records the previous in-app page there.
// - A same-origin referrer covers arriving from one of our pages with a full page load.
// Decided after mounting, since the server can't know. Until then it says "Go Home".
const canGoBack = ref(false)

onMounted(() => {
  const cameFromRouter = !!window.history.state?.back
  let cameFromSite = false
  try {
    cameFromSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin
  } catch {
    // Unparseable referrer: treat as another site
  }
  canGoBack.value = cameFromRouter || (cameFromSite && window.history.length > 1)
})

function handleGoBack() {
  if (canGoBack.value) {
    clearError()
    window.history.back()
  } else {
    clearError({ redirect: '/' })
  }
}
</script>

<style scoped>
.error-page {
  min-height: 100vh;
  background-color: #111111;
  color: #ffffff;
}

.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 2rem;
}

.error-card {
  text-align: center;
  max-width: 500px;
  width: 100%;
}

.cat-image-wrapper {
  margin-bottom: 2rem;
  display: flex;
  justify-content: center;
}

.cat-image {
  max-width: 100%;
  max-height: 350px;
  object-fit: contain;
  border-radius: 1.5rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

.cat-placeholder {
  font-size: 5rem;
  opacity: 0.3;
}

.error-title {
  font-size: clamp(3rem, 8vw, 4rem);
  font-weight: 700;
  margin: 0 0 0.5rem 0;
}

.error-message {
  font-size: 1.2rem;
  opacity: 0.7;
  margin: 0 0 2rem 0;
}

.home-btn {
  display: inline-block;
  padding: 0.75rem 2rem;
  border-radius: 0.75rem;
  border: none;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  background: linear-gradient(135deg, var(--accent) 0%, #2563eb 100%);
  color: white;
  transition: opacity 0.2s ease, transform 0.15s ease;
}

.home-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

@media (max-width: 480px) {
  .cat-image {
    max-height: 250px;
  }
}
</style>
