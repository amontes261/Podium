<template>
  <div>
    <Head>
      <Title>Contact | AM</Title>
    </Head>
    
    <Transition name="notification">
      <div 
        v-if="notification.show" 
        class="notification"
        :class="notification.type"
      >
        <div class="notification-content">
          <Icon 
            :name="notification.type === 'success' ? 'heroicons:check-circle' : 'heroicons:x-circle'" 
            class="notification-icon" 
          />
          <span class="notification-message">{{ notification.message }}</span>
        </div>
        <button @click="dismissNotification" class="notification-close">
          <Icon name="heroicons:x-mark" />
        </button>
      </div>
    </Transition>
    
    <div class="contact-page">
      <div class="contact-container">
        <div class="contact-info">
          <h1 class="contact-title">Get in Touch</h1>
          <p class="contact-description">
            I'd love to hear from you! Whether you have a question, want to collaborate, 
            or just want to say hello, feel free to reach out.
          </p>
          
          <div class="feedback-section">
            <p class="feedback-text">
              Something look off? Let me know <a href="https://github.com/amontes261/Podium/issues" target="_blank" class="feedback-link">here</a>.
            </p>
          </div>
          
          <div class="social-links">
            <a href="https://www.linkedin.com/in/amontes261" target="_blank" class="social-link">
              <Icon name="mdi:linkedin" class="social-icon" />
            </a>
            <a href="https://github.com/amontes261" target="_blank" class="social-link">
              <Icon name="mdi:github" class="social-icon" />
            </a>
            <a href="mailto:contact@alexmontes.net" class="social-link">
              <Icon name="mdi:email" class="social-icon" />
            </a>
            <a href="https://discord.com/users/403355889253220352" target="_blank" class="social-link">
              <Icon name="mdi:discord" class="social-icon" />
            </a>
          </div>
        </div>
        
        <div class="contact-form-wrapper">
          <form class="contact-form" @submit.prevent="handleSubmit">
            <div class="form-row">
              <div class="form-group">
                <label for="firstName" class="form-label">First Name</label>
                <input 
                  type="text" 
                  id="firstName" 
                  v-model="formData.firstName"
                  class="form-input"
                  required
                />
              </div>
              
              <div class="form-group">
                <label for="lastName" class="form-label">Last Name</label>
                <input 
                  type="text" 
                  id="lastName" 
                  v-model="formData.lastName"
                  class="form-input"
                  required
                />
              </div>
            </div>
            
            <div class="form-group">
              <label for="email" class="form-label">Email Address</label>
              <input 
                type="email" 
                id="email" 
                v-model="formData.email"
                class="form-input"
                required
              />
            </div>
            
            <div class="form-group">
              <label for="message" class="form-label">Message</label>
              <textarea 
                id="message" 
                v-model="formData.message"
                class="form-textarea"
                rows="6"
                required
              ></textarea>
            </div>
            
            <button 
              type="submit" 
              class="submit-btn"
              :disabled="!isFormValid || isSubmitting"
              :class="{ 'disabled': !isFormValid || isSubmitting }"
            >
              <span v-if="!isSubmitting">Send</span>
              <span v-else>Sending...</span>
              <Icon name="heroicons:paper-airplane" class="submit-icon" />
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const formData = ref({
  firstName: '',
  lastName: '',
  email: '',
  message: ''
})

const isSubmitting = ref(false)
const notification = ref<{ show: boolean; type: 'success' | 'error'; message: string }>({
  show: false,
  type: 'success',
  message: ''
})

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const isFormValid = computed(() => {
  return (
    formData.value.firstName.trim() !== '' &&
    formData.value.lastName.trim() !== '' &&
    formData.value.email.trim() !== '' &&
    emailRegex.test(formData.value.email) &&
    formData.value.message.trim() !== ''
  )
})

const showNotification = (type: 'success' | 'error', message: string) => {
  notification.value = { show: true, type, message }
  
  setTimeout(() => {
    notification.value.show = false
  }, 5000)
}

const dismissNotification = () => {
  notification.value.show = false
}

const handleSubmit = async () => {
  if (!isFormValid.value || isSubmitting.value) return
  
  isSubmitting.value = true
  
  try {
    // TODO: Replace with actual API call
    // const response = await fetch('/api/contact', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(formData.value)
    // })
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Simulate success (change to throw error to test failure)
    const success = true
    
    if (success) {
      showNotification('success', 'Sending messages doesn\'t work just yet, but thanks for trying!')

      // showNotification('success', 'Message sent successfully!')
      // Clear form on success
      formData.value = {
        firstName: '',
        lastName: '',
        email: '',
        message: ''
      }
    } else {
      throw new Error('Failed to send message')
    }
  } catch (error) {
    showNotification('error', 'Something went wrong. Please try again.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.contact-page {
  min-height: calc(100vh - 80px);
  padding: 4rem 2rem;
}

.contact-container {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4rem;
  align-items: start;
}

.contact-info {
  padding: 2rem 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 500px;
}

.contact-title {
  font-size: clamp(3rem, 5vw, 4.5rem);
  font-weight: 700;
  margin-bottom: 1.5rem;
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%, #3b82f6 200%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  background-size: 200% auto;
}

.contact-description {
  font-size: 1.125rem;
  line-height: 1.8;
  opacity: 0.8;
  margin-bottom: 3rem;
}

.feedback-section {
  margin-bottom: 2rem;
}

.feedback-text {
  font-size: 0.9375rem;
  opacity: 0.7;
}

.feedback-link {
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.2s ease;
  position: relative;
}

.feedback-link::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 100%;
  height: 1px;
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.3s ease;
}

.feedback-link:hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.social-links {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.social-link {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.3s ease;
  text-decoration: none;
  --hover-color: #3b82f6;
  --hover-color-light: #60a5fa;
}

:global(.layout-dark) .social-link {
  background-color: rgba(255, 255, 255, 0.05);
  color: #ffffff;
}

:global(.layout-light) .social-link {
  background-color: rgba(0, 0, 0, 0.05);
  color: #111111;
}

.social-link:hover {
  transform: translateY(-3px);
  background: linear-gradient(135deg, var(--hover-color) 0%, var(--hover-color-light) 100%);
  color: white;
}

:global(.layout-dark) .social-link:hover {
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
}

:global(.layout-light) .social-link:hover {
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.3);
}

.social-icon {
  width: 28px;
  height: 28px;
}

.contact-form-wrapper {
  padding: 2.5rem;
  border-radius: 1.25rem;
}

:global(.layout-dark) .contact-form-wrapper {
  background-color: #1a1a1a;
}

:global(.layout-light) .contact-form-wrapper {
  background-color: #f5f5f5;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
}

.contact-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-label {
  font-weight: 500;
  font-size: 0.875rem;
  opacity: 0.9;
}

.form-input,
.form-textarea {
  padding: 0.875rem 1rem;
  border-radius: 0.5rem;
  border: 2px solid;
  font-size: 1rem;
  transition: all 0.3s ease;
  font-family: inherit;
}

:global(.layout-dark) .form-input,
:global(.layout-dark) .form-textarea {
  background-color: #2a2a2a;
  border-color: rgba(255, 255, 255, 0.1);
  color: #e5e5e5;
}

:global(.layout-light) .form-input,
:global(.layout-light) .form-textarea {
  background-color: #e8e8e8;
  border-color: rgba(0, 0, 0, 0.1);
  color: #000000;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #3b82f6;
}

:global(.layout-dark) .form-input:focus,
:global(.layout-dark) .form-textarea:focus {
  background-color: #161616;
}

:global(.layout-light) .form-input:focus,
:global(.layout-light) .form-textarea:focus {
  background-color: #f0f0f0;
}

.form-textarea {
  resize: vertical;
  min-height: 120px;
}

.submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1rem 2rem;
  border-radius: 0.5rem;
  border: none;
  font-weight: 600;
  font-size: 1rem;
  background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.4);
}

.submit-btn:active {
  transform: translateY(0);
}

.submit-icon {
  width: 20px;
  height: 20px;
}

.submit-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.notification {
  position: fixed;
  top: 100px;
  right: 2rem;
  z-index: 1001;
  padding: 1rem 1.5rem;
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-width: 320px;
  max-width: 400px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.notification.success {
  background-color: #10b981;
  color: white;
}

.notification.error {
  background-color: #ef4444;
  color: white;
}

.notification-content {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
}

.notification-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

.notification-message {
  font-weight: 500;
  font-size: 0.9375rem;
}

.notification-close {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.25rem;
  transition: background-color 0.2s ease;
  flex-shrink: 0;
}

.notification-close:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

.notification-close :deep(svg) {
  width: 20px;
  height: 20px;
}

.notification-enter-active,
.notification-leave-active {
  transition: all 0.3s ease;
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

@media (max-width: 968px) {
  .contact-container {
    grid-template-columns: 1fr;
    gap: 3rem;
  }
  
  .contact-info {
    text-align: center;
  }
  
  .social-links {
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .contact-page {
    padding: 2rem 1rem;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .contact-form-wrapper {
    padding: 1.5rem;
  }
  
  .notification {
    right: 1rem;
    left: 1rem;
    min-width: auto;
  }
}
</style>