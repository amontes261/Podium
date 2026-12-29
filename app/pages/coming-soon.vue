<template>
  <div>
    <Head>
      <Title>Coming Soon | AM</Title>
      <Meta name="description" content="This page is coming soon." />
    </Head>
    <div class="coming-soon-page">
      <div class="coming-soon-card">
        <Icon name="heroicons:wrench-screwdriver" class="coming-soon-icon" />
        <h1 class="coming-soon-title text-gradient">Coming Soon</h1>
        <p class="coming-soon-message">This page is still being worked on. Check back soon.</p>
        <button class="back-btn" @click="$router.back()">Go Back</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.coming-soon-page {
  min-height: calc(100vh - 80px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0rem 2rem 2rem;
}

.coming-soon-card {
  text-align: center;
  max-width: 500px;
}

.coming-soon-icon {
  width: 96px;
  height: 96px;
  opacity: 0.3;
  margin-bottom: 1.5rem;
}

.coming-soon-title {
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 700;
  margin: 0 0 0.75rem 0;
}

.coming-soon-message {
  font-size: 1.1rem;
  opacity: 0.5;
  margin: 0 0 2rem 0;
}

.back-btn {
  display: inline-block;
  padding: 0.65rem 1.75rem;
  border-radius: 0.75rem;
  font-size: 0.95rem;
  font-weight: 600;
  text-decoration: none;
  background: linear-gradient(135deg, var(--accent) 0%, #2563eb 100%);
  color: white;
  transition: opacity 0.2s ease, transform 0.15s ease;
  border: none;
  cursor: pointer;
}

.back-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}
</style>
