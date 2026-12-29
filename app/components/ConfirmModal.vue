<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="show" class="modal-overlay" @click.self="$emit('cancel')">
        <div
          ref="cardRef"
          class="modal-card"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
          :style="{ backgroundColor: isDark ? '#1a1a1a' : '#ffffff', color: isDark ? '#fff' : '#111' }"
          @keydown.tab="trapTab"
        >
          <h3 :id="titleId" class="modal-title">{{ title }}</h3>
          <p v-if="subtitle" class="modal-subtitle">{{ subtitle }}</p>

          <slot />

          <div class="modal-actions">
            <slot name="actions-before" />
            <button type="button" class="cancel-btn" @click="$emit('cancel')">{{ cancelText }}</button>
            <button
              type="button"
              class="confirm-btn"
              :class="confirmClass"
              :disabled="confirmDisabled || loading"
              @click="$emit('confirm')"
            >
              <Icon v-if="loading" name="heroicons:arrow-path" class="spin" />
              <span>{{ confirmText }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useIsDark } from '~/composables/useIsDark'

const isDark = useIsDark()

interface Props {
  show: boolean
  title: string
  subtitle?: string
  confirmText?: string
  cancelText?: string
  confirmClass?: string
  confirmDisabled?: boolean
  loading?: boolean
}

// Escape key
const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

const props = withDefaults(defineProps<Props>(), {
  subtitle: '',
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  confirmClass: 'confirm-default',
  confirmDisabled: false,
  loading: false
})

onMounted(() => {
  const handleEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && props.show) emit('cancel')
  }
  window.addEventListener('keydown', handleEsc)
  onUnmounted(() => window.removeEventListener('keydown', handleEsc))
})

// ---- Keyboard focus ------------------------------------------------------
// While the dialog is open, focus moves into it, Tab and Shift+Tab stay inside it, and
// closing it puts focus back on whatever opened it.
const titleId = `confirm-title-${useId()}`
const cardRef = ref<HTMLElement | null>(null)
let opener: HTMLElement | null = null

watch(() => props.show, async (open) => {
  if (open) {
    opener = document.activeElement as HTMLElement | null
    await nextTick()
    cardRef.value?.focus()
  } else if (opener) {
    opener.focus?.()
    opener = null
  }
})

function trapTab(event: KeyboardEvent) {
  const card = cardRef.value
  if (!card) return
  const focusable = Array.from(card.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )).filter(el => el.getClientRects().length > 0)
  if (!focusable.length) {
    event.preventDefault()
    return
  }
  const first = focusable[0]!
  const last = focusable[focusable.length - 1]!
  const active = document.activeElement
  if (event.shiftKey && (active === first || active === card)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal-card {
  width: 100%;
  max-width: 460px;
  border-radius: 1rem;
  padding: 2rem;
  border: 1px solid rgba(128, 128, 128, 0.2);
  margin: 1rem;
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 0.25rem 0;
}

.modal-subtitle {
  font-size: 0.9rem;
  opacity: 0.6;
  margin: 0 0 1.25rem 0;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.cancel-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 0.85rem;
  opacity: 0.5;
  transition: opacity 0.2s;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  color: inherit;
}

.cancel-btn:hover {
  opacity: 0.85;
}

.confirm-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1.25rem;
  border-radius: 0.75rem;
  border: none;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  color: white;
  transition: opacity 0.2s ease, transform 0.15s ease;
}

.confirm-btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
}

.confirm-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.confirm-default {
  background: linear-gradient(135deg, var(--accent) 0%, #2563eb 100%);
}

.confirm-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
