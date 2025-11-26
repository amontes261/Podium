<template>
  <div>
    <Head>
      <Title>Projects | AM</Title>
    </Head>
    
    <div class="projects-page">
      <div class="projects-header">
        <h1 class="page-title">My Projects</h1>
        <p class="page-subtitle">The things that keep me busy & make me happy.</p>
      </div>
      
      <section class="projects-section">
        <h2 class="section-title">Main Projects</h2>
        <div class="projects-grid">
          <div 
            v-for="(project, index) in displayMajorProjects" 
            :key="project.id"
            class="project-card"
            :class="{ 
              'expanded': expandedProject === project.id,
              'right-column': isRightColumn(majorProjects.indexOf(project))
            }"
            @click="toggleProject(project.id, majorProjects.indexOf(project), 'major')"
          >
            <div class="card-preview">
              <div class="project-header">
                <div class="project-image-wrapper">
                  <img 
                    :src="project.image" 
                    :alt="project.title" 
                    class="project-image"
                    @mousemove="handleImageMouseMove"
                    @mouseleave="handleImageMouseLeave"
                  />
                </div>
                <h3 class="project-title">{{ project.title }}</h3>
              </div>
              <p class="project-short-desc">{{ project.shortDescription }}</p>
              <div class="project-tags">
                <span v-for="tag in project.tags" :key="tag" class="tag">{{ tag }}</span>
              </div>
            </div>
            
            <div v-if="expandedProject === project.id" class="card-expanded">
              <div class="expanded-content">
                <p class="expanded-description">{{ project.longDescription }}</p>
                
                <div class="project-details">
                  <div class="detail-item">
                    <Icon name="heroicons:calendar" class="detail-icon" />
                    <span>{{ project.date }}</span>
                  </div>
                  <div class="detail-item">
                    <Icon name="heroicons:code-bracket" class="detail-icon" />
                    <span>{{ project.tech }}</span>
                  </div>
                </div>
                
                <NuxtLink 
                  :to="`/projects/${project.slug}`" 
                  class="learn-more-btn"
                  @click.stop
                >
                  Learn More
                  <Icon name="heroicons:arrow-right" class="arrow-icon" />
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr class="section-divider" />

      <section class="projects-section">
        <h2 class="section-title">Smaller Projects</h2>
        <div class="projects-grid">
          <div 
            v-for="(project, index) in displayMinorProjects" 
            :key="project.id"
            class="project-card"
            :class="{ 
              'expanded': expandedProject === project.id,
              'right-column': isRightColumn(minorProjects.indexOf(project))
            }"
            @click="toggleProject(project.id, minorProjects.indexOf(project), 'minor')"
          >
            <div class="card-preview">
              <div class="project-header">
                <div class="project-image-wrapper">
                  <img 
                    :src="project.image" 
                    :alt="project.title" 
                    class="project-image"
                    @mousemove="handleImageMouseMove"
                    @mouseleave="handleImageMouseLeave"
                  />
                </div>
                <h3 class="project-title">{{ project.title }}</h3>
              </div>
              <p class="project-short-desc">{{ project.shortDescription }}</p>
              <div class="project-tags">
                <span v-for="tag in project.tags" :key="tag" class="tag">{{ tag }}</span>
              </div>
            </div>
            
            <div v-if="expandedProject === project.id" class="card-expanded">
              
              <div class="expanded-content">
                <p class="expanded-description">{{ project.longDescription }}</p>
                
                <div class="project-details">
                  <div class="detail-item">
                    <Icon name="heroicons:calendar" class="detail-icon" />
                    <span>{{ project.date }}</span>
                  </div>
                  <div class="detail-item">
                    <Icon name="heroicons:code-bracket" class="detail-icon" />
                    <span>{{ project.tech }}</span>
                  </div>
                </div>
                
                <NuxtLink 
                  :to="`/projects/${project.slug}`" 
                  class="learn-more-btn"
                  @click.stop
                >
                  Learn More
                  <Icon name="heroicons:arrow-right" class="arrow-icon" />
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const expandedProject = ref<string | null>(null)
const expandedProjectIndex = ref<number | null>(null)
const expandedProjectType = ref<'major' | 'minor' | null>(null)

const toggleProject = (id: string | null, index?: number, type?: 'major' | 'minor') => {
  if (expandedProject.value === id) {
    expandedProject.value = null
    expandedProjectIndex.value = null
    expandedProjectType.value = null
  } else {
    expandedProject.value = id
    expandedProjectIndex.value = index ?? null
    expandedProjectType.value = type ?? null
  }
}

const isRightColumn = (index: number) => {
  // On desktop (2 columns), odd indices are in the right column
  // On mobile (1 column), this doesn't apply
  return (index % 2) === 1
}

const handleImageMouseMove = (e: MouseEvent) => {
  const target = e.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  const centerX = rect.width / 2
  const centerY = rect.height / 2
  
  const rotateX = ((y - centerY) / centerY) * -20
  const rotateY = ((x - centerX) / centerX) * 20
  
  target.style.transform = `perspective(500px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`
}

const handleImageMouseLeave = (e: MouseEvent) => {
  const target = e.currentTarget as HTMLElement
  target.style.transform = 'perspective(500px) rotateX(0deg) rotateY(0deg) scale(1)'
}

const displayMajorProjects = computed(() => {
  if (expandedProjectIndex.value === null || expandedProjectType.value !== 'major') {
    return majorProjects.value
  }
  
  const index = expandedProjectIndex.value
  const isRight = isRightColumn(index)
  
  if (!isRight) {
    return majorProjects.value
  }
  
  const reordered = [...majorProjects.value]
  const [item] = reordered.splice(index, 1)
  reordered.splice(index - 1, 0, item)
  
  return reordered
})

const displayMinorProjects = computed(() => {
  if (expandedProjectIndex.value === null || expandedProjectType.value !== 'minor') {
    return minorProjects.value
  }
  
  const index = expandedProjectIndex.value
  const isRight = isRightColumn(index)
  
  if (!isRight) {
    return minorProjects.value
  }
  
  const reordered = [...minorProjects.value]
  const [item] = reordered.splice(index, 1)
  reordered.splice(index - 1, 0, item)
  
  return reordered
})

// Sample major projects data - replace with your actual projects
const majorProjects = ref([
  {
    id: '1',
    slug: 'project-one',
    title: 'Project One',
    shortDescription: 'A brief description of this amazing project',
    longDescription: 'This is a more detailed description of the project. It explains the problem it solves, the technologies used, and the impact it has made. You can add multiple paragraphs here to give users a comprehensive overview.',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=400&fit=crop',
    tags: ['Vue', 'TypeScript', 'Nuxt'],
    date: '2024',
    tech: 'Vue.js, Nuxt, TypeScript'
  },
  {
    id: '2',
    slug: 'project-two',
    title: 'Project Two',
    shortDescription: 'Another interesting project with cool features',
    longDescription: 'This project showcases advanced techniques and innovative solutions. It demonstrates proficiency in modern web development practices and delivers exceptional user experience.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=400&fit=crop',
    tags: ['React', 'Node.js', 'API'],
    date: '2023',
    tech: 'React, Node.js, Express'
  }
])

// Sample minor projects data
const minorProjects = ref([
  {
    id: '3',
    slug: 'project-three',
    title: 'Project Three',
    shortDescription: 'A creative solution to a complex problem',
    longDescription: 'An innovative approach to solving real-world challenges. This project combines cutting-edge technology with thoughtful design to create a seamless experience.',
    image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=400&fit=crop',
    tags: ['Python', 'AI', 'ML'],
    date: '2024',
    tech: 'Python, TensorFlow, FastAPI'
  },
  {
    id: '4',
    slug: 'project-four',
    title: 'Project Four',
    shortDescription: 'An experimental prototype exploring new ideas',
    longDescription: 'A fun side project that explores emerging technologies and creative coding techniques. Built for learning and experimentation.',
    image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400&h=400&fit=crop',
    tags: ['JavaScript', 'WebGL', 'Three.js'],
    date: '2023',
    tech: 'JavaScript, Three.js, WebGL'
  }
])
</script>

<style scoped>
.projects-page {
  min-height: calc(100vh - 80px);
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.projects-header {
  text-align: center;
  margin-bottom: 3rem;
}

.page-title {
  font-size: clamp(2.5rem, 4vw, 3.5rem);
  font-weight: 700;
  margin-bottom: 1rem;
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.page-subtitle {
  font-size: clamp(1rem, 1.5vw, 1.25rem);
  opacity: 0.7;
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 2rem;
}

@media (max-width: 768px) {
  .projects-grid {
    grid-template-columns: 1fr;
  }
}

.projects-section {
  margin-bottom: 4rem;
}

.section-title {
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 600;
  margin-bottom: 2rem;
  opacity: 0.9;
}

.section-divider {
  border: none;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.3), transparent);
  margin: 4rem 0;
}

.project-card {
  position: relative;
  border-radius: 1.25rem;
  padding: 2rem;
  transition: all 0.4s ease;
  overflow: hidden;
  border: 2px solid;
}

:global(.layout-dark) .project-card {
  background-color: #1a1a1a;
  border-color: rgba(255, 255, 255, 0.15);
}

:global(.layout-light) .project-card {
  background-color: white;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
  border-color: rgba(0, 0, 0, 0.15);
}

.project-card:not(.expanded) {
  cursor: pointer;
}

.project-card:hover:not(.expanded) {
  transform: translateY(-5px);
}

:global(.layout-dark) .project-card:hover:not(.expanded) {
  box-shadow: 0 10px 30px rgba(59, 130, 246, 0.2);
}

:global(.layout-light) .project-card:hover:not(.expanded) {
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.project-card.expanded {
  grid-column: 1 / -1;
  z-index: 10;
  cursor: default;
}

:global(.layout-dark) .project-card.expanded {
  box-shadow: 0 20px 60px rgba(59, 130, 246, 0.3);
}

:global(.layout-light) .project-card.expanded {
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.card-preview {
  position: relative;
}

.project-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.project-image-wrapper {
  width: 80px;
  height: 80px;
  flex-shrink: 0;
  border-radius: 0.75rem;
  overflow: hidden;
  perspective: 1000px;
}

.project-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.1s ease;
  transform-style: preserve-3d;
}

.project-title {
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
  flex: 1;
}

.project-short-desc {
  opacity: 0.7;
  line-height: 1.6;
  margin-bottom: 1rem;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tag {
  padding: 0.25rem 0.75rem;
  border-radius: 1rem;
  font-size: 0.875rem;
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  color: white;
}

.card-expanded {
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 2px solid;
  animation: slideDown 0.3s ease;
}

:global(.layout-dark) .card-expanded {
  border-top-color: rgba(59, 130, 246, 0.3);
}

:global(.layout-light) .card-expanded {
  border-top-color: rgba(59, 130, 246, 0.2);
}

@keyframes slideDown {
  from {
    opacity: 0;
    max-height: 0;
    margin-top: 0;
    padding-top: 0;
  }
  to {
    opacity: 1;
    max-height: 1000px;
    margin-top: 1.5rem;
    padding-top: 1.5rem;
  }
}

.close-btn {
  float: right;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 50%;
  transition: all 0.3s ease;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1rem;
}

:global(.layout-dark) .close-btn {
  color: #ffffff;
}

:global(.layout-light) .close-btn {
  color: #111111;
}

.close-btn:hover {
  transform: scale(1.1);
}

:global(.layout-dark) .close-btn:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

:global(.layout-light) .close-btn:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.close-btn :deep(svg) {
  width: 24px;
  height: 24px;
}

.expanded-content {
  clear: both;
}

.expanded-description {
  font-size: 1.125rem;
  line-height: 1.8;
  opacity: 0.8;
  margin-bottom: 2rem;
}

.project-details {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 2rem;
  padding: 1.5rem;
  border-radius: 0.5rem;
}

:global(.layout-dark) .project-details {
  background-color: rgba(255, 255, 255, 0.05);
}

:global(.layout-light) .project-details {
  background-color: rgba(0, 0, 0, 0.03);
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.detail-icon {
  width: 20px;
  height: 20px;
  color: #3b82f6;
}

.learn-more-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.875rem 2rem;
  border-radius: 0.5rem;
  text-decoration: none;
  font-weight: 600;
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  color: white;
  transition: all 0.3s ease;
  position: relative;
}

.learn-more-btn::before {
  /* This is in attempt to help avoid fat-fingering around the learn more button. */
  content: '';
  position: absolute;
  top: -1rem;
  left: -1rem;
  right: -1rem;
  bottom: -1rem;
  z-index: -1;
}

.learn-more-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.4);
}

.arrow-icon {
  width: 20px;
  height: 20px;
  transition: transform 0.3s ease;
}

.learn-more-btn:hover .arrow-icon {
  transform: translateX(4px);
}

@media (max-width: 768px) {
  .projects-page {
    padding: 1rem;
  }
}
</style>
