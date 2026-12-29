<template>
  <ul class="comment-options" aria-label="Comment options">
    <!-- Markdown: click to switch on or off -->
    <li class="option-item">
      <button
        type="button"
        role="switch"
        class="option-pill"
        :class="{ 'is-on': markdown }"
        :aria-checked="markdown"
        @click="markdown = !markdown"
      >
        <span class="option-key">Markdown</span>
        <span class="option-value">{{ markdown ? 'On' : 'Off' }}</span>
      </button>
    </li>

    <!-- Posting as: click to type a name. Leave it empty to stay anonymous -->
    <li class="option-item">
      <span v-if="editing === 'name'" class="option-pill is-editing">
        <label :for="nameId" class="option-key">Posting as</label>
        <span class="option-field">
          <input
            :id="nameId"
            ref="nameInput"
            v-model="displayName"
            type="text"
            class="option-input"
            placeholder="Enter your name"
            title="Leave empty to stay anonymous"
            autocomplete="nickname"
            maxlength="50"
            @keydown.enter.prevent="finishName(true)"
            @keydown.esc.prevent="cancelName"
            @blur="finishName(false)"
          />
          <button
            v-if="displayName"
            type="button"
            class="option-clear"
            tabindex="-1"
            aria-label="Clear name"
            @mousedown.prevent
            @click="clearName"
          >
            <Icon name="heroicons:x-circle-solid" class="option-clear-icon" aria-hidden="true" />
          </button>
        </span>
      </span>
      <button
        v-else
        ref="nameBtn"
        type="button"
        class="option-pill"
        :aria-label="`Posting as ${postingAs}. Change name`"
        @click="startName"
      >
        <span class="option-key">Posting as</span>
        <span class="option-value" :class="{ invalid: !anonymous && !nameValid }">{{ postingAs }}</span>
        <Icon name="heroicons:pencil-square" class="option-icon" aria-hidden="true" />
      </button>
    </li>

    <!-- Comment notifications: click to type an email. Leave it empty to turn them off -->
    <li class="option-item">
      <span v-if="editing === 'email'" class="option-pill is-editing">
        <label :for="emailId" class="option-key">Comment notifications</label>
        <span class="option-field">
          <input
            :id="emailId"
            ref="emailInput"
            v-model="email"
            type="email"
            class="option-input option-input-email"
            placeholder="Enter your email"
            title="Leave empty to turn notifications off"
            autocomplete="email"
            maxlength="254"
            @keydown.enter.prevent="finishEmail(true)"
            @keydown.esc.prevent="cancelEmail"
            @blur="finishEmail(false)"
          />
          <button
            v-if="email"
            type="button"
            class="option-clear"
            tabindex="-1"
            aria-label="Clear email"
            @mousedown.prevent
            @click="clearEmail"
          >
            <Icon name="heroicons:x-circle-solid" class="option-clear-icon" aria-hidden="true" />
          </button>
        </span>
      </span>
      <button
        v-else
        ref="emailBtn"
        type="button"
        class="option-pill"
        :aria-label="`Comment notifications: ${notifyValue}. Change email`"
        @click="startEmail"
      >
        <span class="option-key">Comment notifications</span>
        <span class="option-value option-email" :class="{ invalid: notifyReplies && !emailValid }">{{ notifyValue }}</span>
        <Icon name="heroicons:pencil-square" class="option-icon" aria-hidden="true" />
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
// The three options under a comment box as clickable pills. Markdown switches on and off
// when clicked. "Posting as" and "Comment notifications" turn into a text field when
// clicked. An empty name means Anonymous and an empty email means notifications are off,
// so nothing else is needed to turn them back off. Used by the main comment form and by
// replies and edits
const markdown = defineModel<boolean>('markdown', { default: false })
const anonymous = defineModel<boolean>('anonymous', { default: true })
const displayName = defineModel<string>('displayName', { default: '' })
const notifyReplies = defineModel<boolean>('notifyReplies', { default: false })
const email = defineModel<string>('email', { default: '' })

const props = defineProps<{
  nameValid: boolean
  emailValid: boolean
}>()

const nameId = useId()
const emailId = useId()
const nameInput = ref<HTMLInputElement | null>(null)
const emailInput = ref<HTMLInputElement | null>(null)
const nameBtn = ref<HTMLButtonElement | null>(null)
const emailBtn = ref<HTMLButtonElement | null>(null)

const editing = ref<'name' | 'email' | null>(null)
let before = { anonymous: true, name: '', notify: false, email: '' } // What to go back to when Escape is pressed

const postingAs = computed(() => {
  if (anonymous.value) return 'Anonymous'
  const name = displayName.value.trim()
  if (!name) return 'Name needed'
  return props.nameValid ? name : 'Name too short' // A name must have at least 2 characters besides whitespace
})

const notifyValue = computed(() => {
  if (!notifyReplies.value) return 'Off'
  if (!email.value.trim()) return 'Email needed'
  return props.emailValid ? email.value.trim() : 'Invalid email'
})

async function startName() {
  before = { ...before, anonymous: anonymous.value, name: displayName.value }
  editing.value = 'name'
  anonymous.value = false
  await nextTick()
  nameInput.value?.focus()
}

// `refocus`: after Enter or Escape the field disappears, so hand keyboard focus back to
// the pill it came from. After a blur the user has already moved on, so leave focus alone.
async function finishName(refocus = false) {
  if (editing.value !== 'name') return
  editing.value = null

  // No name typed: this is an anonymous comment
  if (!displayName.value.trim()) {
    displayName.value = ''
    anonymous.value = true
  }

  if (refocus) {
    await nextTick()
    nameBtn.value?.focus()
  }
}

async function cancelName() {
  displayName.value = before.name
  anonymous.value = before.anonymous
  editing.value = null
  await nextTick()
  nameBtn.value?.focus()
}

// The clear buttons are mouse-only. They have tabindex -1, and mousedown is cancelled so
// the field keeps focus. Moving focus onto a button would end the edit and remove the
// button. From the keyboard, select the text and delete it.
function clearName() {
  displayName.value = ''
  nameInput.value?.focus()
}

function clearEmail() {
  email.value = ''
  emailInput.value?.focus()
}

async function startEmail() {
  before = { ...before, notify: notifyReplies.value, email: email.value }
  editing.value = 'email'
  notifyReplies.value = true
  await nextTick()
  emailInput.value?.focus()
}

async function finishEmail(refocus = false) {
  if (editing.value !== 'email') return
  editing.value = null

  // No email typed: notifications are off
  if (!email.value.trim()) {
    email.value = ''
    notifyReplies.value = false
  }

  if (refocus) {
    await nextTick()
    emailBtn.value?.focus()
  }
}

async function cancelEmail() {
  email.value = before.email
  notifyReplies.value = before.notify
  editing.value = null
  await nextTick()
  emailBtn.value?.focus()
}
</script>

<style scoped>
.comment-options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  /* Takes whatever room the Send button leaves, so Send stays at the right edge. The pills
     wrap inside this space instead of pushing Send onto its own line. */
  flex: 1 1 0;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.option-item {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}

/* One pill style for all three, so they are the same size whether they show a value or
   a text field */
.option-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2rem;
  padding: 0.35rem 0.9rem;
  border: 1px solid;
  border-radius: 999px;
  font-size: 0.8125rem;
  line-height: 1.3;
  color: inherit;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

button.option-pill:hover {
  border-color: var(--accent);
  background-color: rgba(59, 130, 246, 0.12);
}

.option-pill.is-on {
  border-color: rgba(59, 130, 246, 0.6);
  background-color: rgba(59, 130, 246, 0.15);
}

.option-pill.is-editing {
  cursor: text;
  border-color: var(--accent);
}

.option-key {
  opacity: 0.6;
  white-space: nowrap;
}

.option-value {
  font-weight: 600;
  white-space: nowrap;
}

.option-email {
  max-width: 14rem;
  overflow: hidden;
  text-overflow: ellipsis;
}

.option-value.invalid {
  color: #ef4444;
}

.option-icon {
  width: 0.9rem;
  height: 0.9rem;
  opacity: 0.5;
}

.option-field {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.option-clear {
  position: absolute;
  right: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  opacity: 0.45;
  cursor: pointer;
  transition: opacity 0.2s;
}

.option-clear:hover {
  opacity: 0.9;
}

.option-clear-icon {
  width: 1rem;
  height: 1rem;
}

.option-input {
  height: 1.5rem;
  width: 11rem;
  /* right padding leaves room for the clear button */
  padding: 0 1.6rem 0 0.5rem;
  border: 1px solid;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  font-family: inherit;
  transition: border-color 0.2s ease;
}

.option-input-email {
  width: 14rem;
}

/* The browser's focus outline is off. The blue border and the highlighted pill around
   the field already show where the cursor is. */
.option-input:focus,
.option-input:focus-visible {
  outline: none;
  border-color: var(--accent);
}

@media (max-width: 480px) {
  .option-input,
  .option-input-email {
    width: 9rem;
  }
}
</style>
