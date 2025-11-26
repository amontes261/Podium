<template>
  <div>
    <Head>
      <Title>Home | AM</Title>
    </Head>
    
    <div class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">
          Hi, I'm <span class="highlight">Alex Montes</span>
        </h1>
        <p class="hero-description">
          {{ typedText }}<span class="cursor" :class="{ 'blinking': isWaiting }">|</span>
        </p>
        
        <div class="hero-buttons">
          <NuxtLink 
            to="/about" 
            class="btn btn-primary"
            @mousemove="handleMouseMove"
            @mouseleave="handleMouseLeave"
          >
            About Me
          </NuxtLink>
          <NuxtLink 
            to="/projects" 
            class="btn btn-secondary"
            @mousemove="handleMouseMove"
            @mouseleave="handleMouseLeave"
          >
            My Projects
          </NuxtLink>
        </div>
      </div>
      
      <div class="hero-visual">
        <div class="profile-wrapper">
          <div class="profile-aura"></div>
          <div class="profile-aura-dark"></div>
          <div class="profile-circle">
            <NuxtImg 
              src="/ra_shoot_tsp copy.png" 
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
const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const handleMouseMove = (e: MouseEvent) => {
  const target = e.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const centerX = rect.width / 2
  const centerY = rect.height / 2
  
  const rotateX = ((y - centerY) / centerY) * -15
  const rotateY = ((x - centerX) / centerX) * 15
  
  target.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`
}

const handleMouseLeave = (e: MouseEvent) => {
  const target = e.currentTarget as HTMLElement
  target.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)'
}

const calculateAge = () => {
  // Calculate age so I don't need to constantly update it in the future
  const birthDate = new Date(2001, 4)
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
  "I've always loved programming, automation & modern design.",
  "Learn more about me or my personal projects using these buttons!"
]

const typedText = ref(phrases[0])
const currentPhraseIndex = ref(0)
const isTyping = ref(false)
const isWaiting = ref(true)

const typeWriter = async () => {
  // Wait with blinking cursor on first phrase
  await new Promise(resolve => setTimeout(resolve, 2500))
  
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
    
    // Move to next phrase
    currentPhraseIndex.value = (currentPhraseIndex.value + 1) % phrases.length

    const nextPhrase = phrases[currentPhraseIndex.value]
    if (nextPhrase === undefined) {
      return;
    }
    
    // Small pause before next phrase
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // Type out the phrase
    isTyping.value = true
    for (let i = 0; i <= nextPhrase.length; i++) {
      typedText.value = nextPhrase.substring(0, i)
      await new Promise(resolve => setTimeout(resolve, 40))
    }
    
    // Wait with blinking cursor
    isWaiting.value = true
    await new Promise(resolve => setTimeout(resolve, 2500))
  }
}

onMounted(() => {
  typeWriter()
})
</script>

<style scoped>
.hero-section {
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

.hero-title {
  font-size: clamp(2.5rem, 5vw, 4rem);
  font-weight: 700;
  margin-bottom: 1rem;
  line-height: 1.2;
  white-space: nowrap;
}

.highlight {
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  white-space: nowrap;
}

.hero-description {
  font-size: clamp(1rem, 1.5vw, 1.125rem);
  margin-bottom: 2rem;
  opacity: 0.7;
  line-height: 1.6;
  min-height: 3em;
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
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.4);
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
  background: conic-gradient(
    from 0deg,
    #3b82f6,
    #60a5fa,
    #3b82f6,
    transparent,
    transparent,
    #60a5fa,
    #3b82f6
  );
  opacity: 0.3;
  filter: blur(30px);
  animation: rotateAura 8s linear infinite, pulseAura 4s ease-in-out infinite;
  z-index: 0;
}

@keyframes rotateAura {
  from {
    transform: translate(-50%, -50%) rotate(0deg) scale(1);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg) scale(1);
  }
}

@keyframes pulseAura {
  0%, 100% {
    opacity: 0.3;
  }
  50% {
    opacity: 0.5;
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

:global(.layout-dark) .profile-circle {
  border-color: rgba(255, 255, 255, 0.2);
  background-color: #2d2d2d;
}

:global(.layout-light) .profile-circle {
  border-color: rgba(0, 0, 0, 0.2);
  background-color: #f5f5f5;
}

.profile-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: relative;
  z-index: 2;
}

@keyframes morph2 {
  0%, 100% {
    border-radius: 50% 50% 33% 67% / 55% 27% 73% 45%;
  }
  25% {
    border-radius: 33% 67% 58% 42% / 63% 68% 32% 37%;
  }
  50% {
    border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%;
  }
  75% {
    border-radius: 58% 42% 75% 25% / 76% 46% 54% 24%;
  }
}

@keyframes morph {
  0%, 100% {
    border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%;
  }
  25% {
    border-radius: 58% 42% 75% 25% / 76% 46% 54% 24%;
  }
  50% {
    border-radius: 50% 50% 33% 67% / 55% 27% 73% 45%;
  }
  75% {
    border-radius: 33% 67% 58% 42% / 63% 68% 32% 37%;
  }
}

.hero-photo {
  width: 300px;
  height: auto;
  position: relative;
  z-index: 2;
  filter: drop-shadow(0 10px 30px rgba(0, 0, 0, 0.3));
  transition: transform 0.3s ease;
  align-self: flex-end;
}

@media (max-width: 768px) {
  .hero-section {
    flex-direction: column-reverse;
    text-align: center;
    padding-top: 2rem;
  }
  
  .hero-content {
    max-width: 100%;
  }
  
  .hero-buttons {
    justify-content: center;
  }
  
  .profile-wrapper {
    width: 280px;
    height: 280px;
    margin-bottom: 2rem;
  }
  
  .profile-circle {
    width: 280px;
    height: 280px;
  }
  
  .profile-aura {
    width: 320px;
    height: 320px;
  }
}
</style>