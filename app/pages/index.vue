<template>
  <div>
    <Head>
      <Title>Home | AM</Title>
      <Meta name="description" content="The AM Portfolio." />
    </Head>

    <DotField />
    
    <div class="hero-section" :class="{ 'is-revealed': revealed }">
      <div class="hero-content hero-reveal" style="--reveal-delay: 0.15s">
        <h1 class="hero-title">
          Hi! <span class="highlight text-gradient">I'm Alex</span>.
        </h1>

        <!-- The typing animation is hidden from screen readers, which would read it letter by
             letter. They get the full set of phrases once instead. -->
        <p class="hero-description">
          <span aria-hidden="true">{{ typedHead }}<span class="cursor-tail">{{ typedTail }}<span class="cursor" :class="{ 'blinking': isWaiting }">|</span></span></span>
          <span class="visually-hidden">{{ phrases.join(' ') }}</span>
        </p>
        
        <div class="hero-buttons">
          <NuxtLink 
            to="/about" 
            class="btn btn-primary"
            data-dot-attractor
            @mousemove="photoTilt.onMove"
            @mouseleave="photoTilt.onLeave"
          >
            About Me
          </NuxtLink>
          <NuxtLink 
            to="/projects" 
            class="btn btn-secondary"
            data-dot-attractor
            @mousemove="photoTilt.onMove"
            @mouseleave="photoTilt.onLeave"
          >
            My Projects
          </NuxtLink>
        </div>
      </div>
      
      <div class="hero-visual hero-reveal">
        <div ref="profileWrapper" class="profile-wrapper">
          <div class="profile-aura"></div>
          <div class="profile-circle">
            <NuxtImg 
              src="/pictures_of_me/home_photo.webp" 
              alt="Alex Montes" 
              class="profile-image"
            />
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { createMouseTilt } from '~/utils/tilt'

const photoTilt = createMouseTilt({ maxDeg: 15, hover: 'translateY(-2px)', rest: 'translateY(0px)' })

const calculateAge = () => {
  // Calculate age so I don't need to constantly update it in the future
  const birthDate = new Date(2001, 5)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  
  if (monthDiff < 0) {
    age--
  }
  
  return age
}

const age = calculateAge()

// Typewriter effect
const phrases = [
  `I'm a ${age} year-old Software Engineer from Seattle.`,
  "I was born & raised in New York City.",
  "I designed and built this portfolio from scratch.",
  "Take a look around - there's plenty to explore."
]

const typedText = ref(phrases[0])

// The typed text split before its last word, so the template can keep that word & the
// cursor on the same line
const typedSplit = computed(() => {
  const text = typedText.value ?? ''
  const i = text.lastIndexOf(' ')
  return { head: text.slice(0, i + 1), tail: text.slice(i + 1) }
})
const typedHead = computed(() => typedSplit.value.head)
const typedTail = computed(() => typedSplit.value.tail)
const currentPhraseIndex = ref(0)
const isWaiting = ref(true)

const runTypewriter = async () => {
  await new Promise(resolve => setTimeout(resolve, 3000)) // Wait with blinking cursor on first phrase
  
  while (true) {
    const currentPhrase = phrases[currentPhraseIndex.value]
    if (currentPhrase === undefined) {
      return;
    }
    
    // Backspace
    isWaiting.value = false
    for (let i = currentPhrase.length; i >= 0; i--) {
      typedText.value = currentPhrase.substring(0, i)
      await new Promise(resolve => setTimeout(resolve, 15))
    }
    
    currentPhraseIndex.value = (currentPhraseIndex.value + 1) % phrases.length // Move to next phrase

    const nextPhrase = phrases[currentPhraseIndex.value]
    if (nextPhrase === undefined) {
      return;
    }
    
    await new Promise(resolve => setTimeout(resolve, 250)) // Small pause before next phrase
    
    // Type out the phrase
    for (let i = 0; i <= nextPhrase.length; i++) {
      typedText.value = nextPhrase.substring(0, i)
      await new Promise(resolve => setTimeout(resolve, 40))
    }
    
    // Wait with blinking cursor
    isWaiting.value = true
    await new Promise(resolve => setTimeout(resolve, 1250))
  }
}

// ---- Fade-in -------------------------------------------------------------
// The photo and the text beside it stay hidden until the loading overlay has
// finished fading out AND the photo has loaded and decoded. LoadingOverlay sets
// `page-ready` once it's gone. Waiting for both makes the photo fade in whole
// instead of popping in half way through.
const pageReady = useState('page-ready', () => false)
const profileWrapper = ref<HTMLElement | null>(null)
const imageReady = ref(false)
const revealed = computed(() => pageReady.value && imageReady.value)

const IMAGE_WAIT_MS = 3000 // The longest the page waits for the photo before fading in without it

async function waitForProfileImage() {
  const img = profileWrapper.value?.querySelector('img')

  // The server-rendered <img> may have finished loading before this code ran,
  // in which case its load event has already gone by
  if (img && !(img.complete && img.naturalWidth)) {
    await new Promise<void>((resolve) => {
      img.addEventListener('load', () => resolve(), { once: true })
      img.addEventListener('error', () => resolve(), { once: true })
      setTimeout(resolve, IMAGE_WAIT_MS)
    })
  }
  if (img && img.complete && img.naturalWidth) await img.decode().catch(() => {})
  imageReady.value = true
}

// Without JavaScript nothing would ever reveal the hero, so show it as is. The
// loading overlay still covers the page then, with a "requires JavaScript" notice.
useHead({
  noscript: [{ innerHTML: '<style>.hero-reveal{opacity:1!important;transform:none!important}</style>' }]
})

onMounted(() => {
  waitForProfileImage()

  // With "reduce motion" on, the text stays on its first phrase instead of typing and
  // deleting forever. Moving text that never stops is hard to read for some people.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    isWaiting.value = false
    return
  }

  runTypewriter()
})
</script>

<style scoped>
.hero-section {
  position: relative;
  z-index: 1; /* sit above the DotField canvas */
  min-height: calc(100vh - 80px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
  gap: 4rem;
}

.hero-content {
  flex: 1;
  max-width: 600px;
}

/* Fade-in: the photo and the text rise a little as they appear, the text a beat later
   by --reveal-delay. It starts once `.is-revealed` is set. See "Fade-in" in the script. */
.hero-reveal {
  opacity: 0;
  transform: translateY(14px);
  transition: opacity 0.9s ease, transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}

.is-revealed .hero-reveal {
  opacity: 1;
  transform: none;
  transition-delay: var(--reveal-delay, 0s);
}

@media (prefers-reduced-motion: reduce) {
  .hero-reveal {
    transform: none;
    transition: opacity 0.2s ease;
  }
}

.hero-title {
  font-size: clamp(2.5rem, 5vw, 4rem);
  font-weight: 700;
  margin-bottom: 1rem;
  line-height: 1.2;
  white-space: nowrap;
}

.highlight {
  white-space: nowrap;
  font-weight: 700;
}

.hero-description {
  font-size: clamp(1rem, 1.5vw, 1.125rem);
  margin-bottom: 2rem;
  opacity: 0.7;
  line-height: 1.6;
  min-height: 3em;
}

.cursor-tail {
  white-space: nowrap;
}

.cursor {
  display: inline-block;
  margin-left: 2px;
  opacity: 0.3;
}

.cursor.blinking {
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  0%, 50% {
    opacity: 0.3;
  }
  51%, 100% {
    opacity: 0;
  }
}

.hero-buttons {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.btn {
  padding: 0.875rem 2rem;
  border-radius: 0.5rem;
  text-decoration: none;
  font-weight: 600;
  transition: all 0.1s ease;
  display: inline-block;
  transform-style: preserve-3d;
}

.btn-primary {
  background: var(--accent-gradient);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
}

.btn-secondary {
  border: 2px solid currentColor;
  color: inherit;
}

.btn-secondary:hover {
  transform: translateY(-2px);
  background-color: rgba(102, 126, 234, 0.1);
}

.hero-visual {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.profile-wrapper {
  position: relative;
  width: 350px;
  height: 350px;
}

.profile-aura {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 400px;
  height: 400px;
  border-radius: 50%;
  /* A plain blue disc, a little bigger than the photo circle and blurred: only the
     part sticking out around the circle shows, as an even glow. It doesn't turn. */
  background: var(--accent);
  transform: translate(-50%, -50%);
  opacity: 0.2;
  filter: blur(30px);
  animation: pulseAura 4s ease-in-out infinite;
  z-index: 0;
}

@keyframes pulseAura {
  0%, 100% {
    opacity: 0.2;
  }
  50% {
    opacity: 0.4;
  }
}

.profile-circle {
  position: relative;
  width: 350px;
  height: 350px;
  border-radius: 50%;
  border: 4px solid;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  background-color: inherit;
}

.profile-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: relative;
  z-index: 2;
}

/* Phones: everything should fit on one screen without scrolling. The section fills the
   visible height with the browser toolbars showing. It uses svh for that, since vh
   assumes the toolbars are hidden. The gaps are tighter, and the photo shrinks with
   the screen's height. On a very short or odd-sized screen the minimum sizes win and
   the page scrolls as a fallback. */
@media (max-width: 768px) {
  .hero-section {
    --photo: clamp(170px, min(64vw, 34svh), 280px);
    min-height: calc(100svh - 80px);
    flex-direction: column-reverse;
    justify-content: center;
    text-align: center;
    padding: 1rem 1.5rem 1.5rem;
    gap: 1.75rem;
  }

  .hero-content {
    max-width: 100%;
  }

  .hero-title {
    margin-bottom: 0.5rem;
  }

  .hero-description {
    margin-bottom: 1.25rem;
  }

  .hero-buttons {
    justify-content: center;
  }

  .profile-wrapper {
    width: var(--photo);
    height: var(--photo);
  }

  .profile-circle {
    width: var(--photo);
    height: var(--photo);
  }

  .profile-aura {
    width: calc(var(--photo) + 40px);
    height: calc(var(--photo) + 40px);
  }
}
</style>