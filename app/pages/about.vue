<template>
  <div>
    <Head>
      <Title>About | AM</Title>
    </Head>
    
    <div class="about-page">
      <article class="about-article">
        <div class="article-content">
          <h1 class="article-title">Who am I?</h1>
          
          <div class="content-with-image">
            <div class="text-content">
              <p class="article-paragraph">
                Hey! I'm Alex Montes, a passionate developer who loves creating beautiful and functional web experiences. 
                I believe that great design and clean code go hand in hand to create products that users love.
              </p>
              
              <p class="article-paragraph">
                With a focus on modern web technologies, I specialize in building responsive, accessible, and performant 
                applications. Whether it's crafting pixel-perfect interfaces or architecting scalable solutions, I'm always 
                excited to tackle new challenges.
              </p>
              
              <p class="article-paragraph">
                When I'm not coding, you can find me exploring new technologies, contributing to open source projects, 
                or sharing knowledge with the developer community. I'm constantly learning and evolving my skills to stay 
                at the forefront of web development.
              </p>
              
              <p class="article-paragraph">
                I'm always open to new opportunities and collaborations. If you'd like to work together or just chat 
                about tech, feel free to reach out!
              </p>
            </div>
            
            <div class="image-wrapper">
              <NuxtImg 
                src="/IMG_9543.jpg" 
                alt="Alex Montes" 
                class="about-image"
                @mousemove="handleMouseMove"
                @mouseleave="handleMouseLeave"
              />
            </div>
          </div>
        </div>
      </article>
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
  
  const rotateX = ((y - centerY) / centerY) * -10
  const rotateY = ((x - centerX) / centerX) * 10
  
  target.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
}

const handleMouseLeave = (e: MouseEvent) => {
  const target = e.currentTarget as HTMLElement
  target.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)'
}
</script>

<style scoped>
.about-page {
  min-height: calc(100vh - 80px);
  padding: 4rem 2rem;
}

.about-article {
  max-width: 1200px;
  margin: 0 auto;
}

.article-content {
  padding: 2rem 0;
}

.article-title {
  font-size: clamp(2.5rem, 4vw, 3.5rem);
  font-weight: 700;
  margin-bottom: 2.5rem;
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  white-space: nowrap;
}

.content-with-image {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 3rem;
  align-items: start;
}

.text-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.article-paragraph {
  font-size: 1.125rem;
  line-height: 1.8;
  opacity: 0.85;
}

.image-wrapper {
  position: sticky;
  top: 120px;
}

.about-image {
  width: 100%;
  height: auto;
  border-radius: 2rem;
  transition: all 0.1s ease;
  transform-style: preserve-3d;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

:global(.layout-dark) .about-image {
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
}

:global(.layout-light) .about-image {
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
}

@media (max-width: 968px) {
  .content-with-image {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  
  .article-title {
    text-align: center;
  }
  
  .image-wrapper {
    position: relative;
    top: 0;
    order: -1;
    max-width: 280px;
    margin: 0 auto;
  }
}

@media (max-width: 768px) {
  .about-page {
    padding: 2rem 1rem;
  }
  
  .article-paragraph {
    font-size: 1rem;
  }
  
  .image-wrapper {
    max-width: 240px;
  }
}
</style>