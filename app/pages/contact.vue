<template>
  <div>
    <Head>
      <Title>Contact | AM</Title>
      <Meta name="description" content="Get in touch." />
    </Head>
    
    <Transition name="notification">
      <div 
        v-if="notice.show" 
        class="notification"
        :class="notice.type"
        :role="notice.type === 'error' ? 'alert' : 'status'"
      >
        <div class="notification-content">
          <Icon 
            :name="notice.type === 'success' ? 'heroicons:check-circle' : 'heroicons:x-circle'" 
            class="notification-icon" 
          />
          <span class="notification-message">{{ notice.message }}</span>
        </div>
        <button type="button" @click="hideNotice" class="notification-close" aria-label="Dismiss notification">
          <Icon name="heroicons:x-mark" />
        </button>
      </div>
    </Transition>
    
    <div class="contact-page">
      <div class="contact-container">
        <div class="contact-info">
          <h1 class="contact-title">Get in Touch</h1>
          <p class="contact-description">
            Drop a message or reach out directly:
          </p>

          <div class="social-rows">
            <a href="https://www.linkedin.com/in/amontes261" target="_blank" rel="noopener noreferrer" class="social-row">
              <Icon name="mdi:linkedin" class="social-row-icon" />
              <span class="social-row-label">LinkedIn</span>
              <span class="social-row-handle">/amontes261</span>
              <span class="visually-hidden">(opens in a new tab)</span>
              <Icon name="heroicons:arrow-top-right-on-square" class="social-row-arrow" />
            </a>
            <a href="mailto:contact@alexmontes.net" class="social-row">
              <Icon name="mdi:email" class="social-row-icon" />
              <span class="social-row-label">Email</span>
              <span class="social-row-handle social-row-handle-email">contact@alexmontes.net</span>
              <Icon name="heroicons:arrow-top-right-on-square" class="social-row-arrow" />
            </a>
            <a href="https://github.com/amontes261" target="_blank" rel="noopener noreferrer" class="social-row">
              <Icon name="mdi:github" class="social-row-icon" />
              <span class="social-row-label">GitHub</span>
              <span class="social-row-handle">/amontes261</span>
              <span class="visually-hidden">(opens in a new tab)</span>
              <Icon name="heroicons:arrow-top-right-on-square" class="social-row-arrow" />
            </a>
          </div>

          <div class="contact-hint">
            <Icon name="heroicons:map-pin" class="hint-icon" />
            <span>Based in Seattle, WA • It's {{ localTime }} here.</span>
          </div>

        </div>
        
        <div class="contact-form-wrapper">
          <form class="contact-form" @submit.prevent="handleSubmit">
            <div class="form-row">
              <div class="form-group">
                <label for="firstName" class="form-label">First Name</label>
                <input 
                  type="text" 
                  id="firstName" autocomplete="given-name" 
                  v-model="formData.firstName"
                  class="form-input"
                  required
                  :maxlength="CONTACT_LIMITS.nameChars"
                />
              </div>
              
              <div class="form-group">
                <label for="lastName" class="form-label">Last Name</label>
                <input 
                  type="text" 
                  id="lastName" autocomplete="family-name" 
                  v-model="formData.lastName"
                  class="form-input"
                  required
                  :maxlength="CONTACT_LIMITS.nameChars"
                />
              </div>
            </div>
            
            <div class="form-group">
              <label for="email" class="form-label">Email Address</label>
              <input 
                type="email" 
                id="email" autocomplete="email" 
                v-model="formData.email"
                class="form-input"
                required
                :maxlength="CONTACT_LIMITS.emailChars"
              />
            </div>

            <!-- If you know, you know... Named & labeled so no browser autofill for an address,
                 a phone number or the like recognizes it and fills it for a real visitor. -->
            <div class="form-group hp-field" aria-hidden="true">
              <label for="hp-field-x7">Leave this field empty</label>
              <input 
                type="text" 
                id="hp-field-x7" 
                name="hp-field-x7"
                v-model="hp"
                tabindex="-1"
                autocomplete="new-password"
                data-1p-ignore
                data-lpignore="true"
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
                :maxlength="CONTACT_LIMITS.messageChars"
              ></textarea>
            </div>
            
            <!-- Cloudflare Turnstile, hidden and triggered on submit -->
            <div ref="turnstileRef" class="turnstile-container" style="display:none;"></div>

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
import { CONTACT_LIMITS } from '#shared/types/contact'
import { isValidEmail } from '#shared/utils/validation'

// Imported explicitly: a new composables/ file isn't auto-imported until the dev server restarts
import { useNotice } from '~/composables/useNotice'

// Live Seattle time. The server renders it, and the browser hydrates from the same
// timestamp and the same hand-built format, so both produce identical text. useState
// carries the timestamp over. toLocaleTimeString can differ between Node and browsers,
// e.g. a narrow no-break space before "PM". After hydration it updates every 10 s.
const now = useState('contact-now', () => Date.now())
let timeInterval: ReturnType<typeof setInterval> | null = null

const timeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true
})

const localTime = computed(() => {
  const parts = timeFormat.formatToParts(now.value)
  const getPart = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value ?? ''
  return `${getPart('hour')}:${getPart('minute')} ${getPart('dayPeriod')}`
})

onMounted(() => {
  now.value = Date.now()
  timeInterval = setInterval(() => { now.value = Date.now() }, 10000)
})

onUnmounted(() => {
  if (timeInterval) clearInterval(timeInterval)
})

const formData = ref({
  firstName: '',
  lastName: '',
  email: '',
  message: ''
})

const hp = ref('')
const isSubmitting = ref(false)
const turnstileRef = ref<HTMLElement | null>(null)

const { getToken: getTurnstileToken } = useTurnstile()

// Turnstile: triggered on submit, not on mount
const getContactTurnstileToken = () => getTurnstileToken(turnstileRef, { size: 'flexible', toggleDisplay: true })

const { notice, showNotice, hideNotice } = useNotice()

const isFormValid = computed(() => {
  return (
    formData.value.firstName.trim() !== '' &&
    formData.value.lastName.trim() !== '' &&
    formData.value.email.trim() !== '' &&
    isValidEmail(formData.value.email) &&
    formData.value.message.trim() !== ''
  )
})

const handleSubmit = async () => {
  if (!isFormValid.value || isSubmitting.value) return
  
  // If you know, you know...
  if (hp.value) {
    showNotice('success', 'Message sent successfully!')
    return
  }

  isSubmitting.value = true

  // Get Turnstile token
  let token = ''
  try {
    token = await getContactTurnstileToken()
  } catch {
    isSubmitting.value = false
    showNotice('error', 'Verification failed. Please try again.')
    return
  }
  
  try {
    await $fetch('/api/contact', {
      method: 'POST',
      body: {
        firstName: formData.value.firstName,
        lastName: formData.value.lastName,
        email: formData.value.email,
        message: formData.value.message,
        turnstileToken: token,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      }
    })

    showNotice('success', 'Message sent successfully!')
    formData.value = {
      firstName: '',
      lastName: '',
      email: '',
      message: ''
    }
  } catch (error) {
    showNotice('error', 'Something went wrong. Please try again.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.contact-page {
  min-height: calc(100vh - 80px);
  padding: 4rem 2rem;
  /* Centers the content in the space below the navbar. The layout reserves 80px for the navbar. */
  display: flex;
  align-items: center;
}

.contact-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4rem;
  align-items: center;
}

.contact-info {
  padding: 2rem 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.contact-title {
  font-size: clamp(3rem, 5vw, 4.5rem);
  font-weight: 700;
  margin-bottom: 1.5rem;
  background: linear-gradient(135deg, var(--accent) 0%, var(--accent-light) 100%, var(--accent) 200%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  background-size: 200% auto;
}

.contact-description {
  font-size: 1.125rem;
  line-height: 1.8;
  opacity: 0.7;
  margin-bottom: 1.5rem;
}

/* ── Location hint ── */
.contact-hint {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9375rem;
  opacity: 0.45;
  margin-bottom: 2rem;
}

.hint-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

/* ── Social rows ── */
.social-rows {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 2.5rem;
}

.social-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1.25rem;
  border-radius: 0.75rem;
  text-decoration: none;
  color: inherit;
  border: 1px solid;
  transition: all 0.2s ease;
}

.social-row:hover {
  border-color: var(--accent);
  transform: translateX(4px);
}

.social-row-icon {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  color: var(--accent);
}

.social-row-label {
  font-weight: 600;
  font-size: 0.9375rem;
}

.social-row-handle {
  flex: 1;
  font-size: 0.85rem;
  opacity: 0.4;
  text-align: right;
}

.social-row-arrow {
  width: 14px;
  height: 14px;
  opacity: 0.25;
  flex-shrink: 0;
  transition: opacity 0.2s;
}

.social-row:hover .social-row-arrow {
  opacity: 0.6;
}

.contact-form-wrapper {
  padding: 2.5rem;
  border-radius: 1.25rem;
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
  border: 1px solid; /* same weight as the social links beside the form */
  font-size: 1rem;
  transition: all 0.3s ease;
  font-family: inherit;
}

.form-input:focus,
.form-textarea:focus {
  border-color: var(--accent);
}

.form-textarea {
  resize: vertical;
  min-height: 120px;
}

.hp-field {
  position: absolute;
  left: -9999px;
  opacity: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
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
  background: var(--accent-gradient);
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
    gap: 1rem;
  }
  
  .contact-info {
    text-align: center;
  }
  
  .contact-hint {
    justify-content: center;
  }

  .social-rows {
    max-width: 360px;
    margin-left: auto;
    margin-right: auto;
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

  /* The email address is much longer than the other handles, so it's a little smaller
     on phones */
  .social-row-handle-email {
    font-size: 0.75rem;
  }
}
</style>