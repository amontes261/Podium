<template>
  <div class="comment-input-wrapper" :class="{ 'is-main': main }">
    <div class="comment-input-area" :class="{ 'with-preview': markdownEnabled }">
      <div class="editor-pane">
        <textarea
          ref="textareaRef"
          v-model="body"
          class="comment-textarea"
          :class="{ 'mono-font': markdownEnabled }"
          :placeholder="placeholder"
          :aria-label="ariaLabel || placeholder || 'Write a comment'"
          :style="{ height: editorHeight + 'px' }"
          maxlength="1000"
        />
        <div class="resize-handle" aria-hidden="true" @mousedown.prevent="startResize('editor', $event)">⋯</div>
      </div>

      <div v-if="markdownEnabled" class="preview-pane">
        <div
          ref="previewRef"
          class="preview-content markdown-rendered"
          :style="{ height: previewHeight + 'px' }"
          v-html="renderedMarkdown"
        />
        <div class="preview-meta">
          <span class="preview-label">Markdown Preview</span>
          <span class="preview-dot" aria-hidden="true">&bull;</span>
          <a
            class="preview-help"
            href="https://www.markdownguide.org/cheat-sheet/"
            target="_blank"
            rel="noopener noreferrer"
          >What's This?<span class="visually-hidden"> (Markdown cheat sheet, opens in a new tab)</span></a>
        </div>
        <div class="resize-handle" aria-hidden="true" @mousedown.prevent="startResize('preview', $event)">⋯</div>
      </div>
    </div>

    <div class="controls-row">
      <CommentOptions
        v-model:markdown="markdownEnabled"
        v-model:anonymous="anonymous"
        v-model:display-name="displayName"
        v-model:notify-replies="notifyReplies"
        v-model:email="email"
        :name-valid="nameValid"
        :email-valid="emailValid"
      />

      <div class="controls-right">
        <div ref="turnstileRef" class="turnstile-container" style="display:none;" />
        <button v-if="showCancel" class="cancel-btn" @click="$emit('cancel', body)">Cancel</button>
        <button class="send-btn" :disabled="!canSubmit || submitting || verifying" @click="handleSubmit">
          <Icon v-if="submitting || verifying" name="heroicons:arrow-path" class="spin" />
          <Icon v-else name="heroicons:paper-airplane" />
          <span>{{ submitLabel }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { renderCommentMarkdown } from '~/utils/safeMarkdown'
import { isValidDisplayName, isValidEmail } from '#shared/utils/validation'
import type { CommentPayload, CommentPrefs } from '~/types/comment'

interface Props {
  placeholder?: string

  // Screen-reader label for the text box. Defaults to the placeholder. Declared as a
  // prop so `aria-label` reaches the textarea instead of the component's outer div.
  ariaLabel?: string

  // The comment section's own box for new comments, not a reply or an edit. It keeps
  // its roomier controls row, and its controls stay in one row on phones.
  main?: boolean

  minHeight?: number // Smallest height of the text box and the preview, in px
  showCancel?: boolean
  submitting?: boolean
  submitLabel?: string
  initialBody?: string
  initialMarkdown?: boolean
  initialAnonymous?: boolean
  initialDisplayName?: string
  initialNotifyReplies?: boolean
  initialEmail?: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: 'Leave a comment...',
  main: false,
  minHeight: 100,
  showCancel: false,
  submitting: false,
  submitLabel: 'Send',
  initialBody: '',
  initialMarkdown: false,
  initialAnonymous: true,
  initialDisplayName: '',
  initialNotifyReplies: false,
  initialEmail: ''
})

const emit = defineEmits<{
  submit: [payload: CommentPayload]
  cancel: [body: string] // Passes the current text, so the parent can ask before discarding a draft
  'verify-error': [] // The Turnstile check failed, so nothing was sent

  // Any change to the name / email / anonymous / notify options, so the comment section
  // can remember them and start new reply boxes from them
  'options-change': [prefs: CommentPrefs]
}>()

const MIN_HEIGHT = props.minHeight
const body = ref(props.initialBody)
const markdownEnabled = ref(props.initialMarkdown)
const anonymous = ref(props.initialAnonymous)
const displayName = ref(props.initialDisplayName)
const notifyReplies = ref(props.initialNotifyReplies)
const email = ref(props.initialEmail)
const editorHeight = ref(MIN_HEIGHT)
const previewHeight = ref(MIN_HEIGHT)
const editorAutoSize = ref(true)
const previewAutoSize = ref(true)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const previewRef = ref<HTMLElement | null>(null)
const turnstileRef = ref<HTMLElement | null>(null)
const verifying = ref(false) // True while the Turnstile check runs, before the parent starts sending

const { getToken } = useTurnstile()

const emailValid = computed(() => isValidEmail(email.value))
const nameValid = computed(() => isValidDisplayName(displayName.value))

watch([anonymous, displayName, notifyReplies, email], () => {
  emit('options-change', {
    anonymous: anonymous.value,
    displayName: displayName.value,
    notifyReplies: notifyReplies.value,
    email: email.value
  })
})

const canSubmit = computed(() => {
  if (!body.value.trim()) return false
  if (!anonymous.value && !nameValid.value) return false
  if (notifyReplies.value && !emailValid.value) return false
  return true
})

const renderedMarkdown = computed(() => {
  if (!body.value) return '<p style="opacity:0.4">Nothing to preview</p>'
  return renderCommentMarkdown(body.value)
})


function startResize(target: 'editor' | 'preview', e: MouseEvent) {
  const startY = e.clientY
  const startH = target === 'editor' ? editorHeight.value : previewHeight.value
  if (target === 'editor') editorAutoSize.value = false
  else previewAutoSize.value = false
  const onMove = (ev: MouseEvent) => {
    const delta = ev.clientY - startY
    const newH = Math.max(MIN_HEIGHT, startH + delta)
    if (target === 'editor') editorHeight.value = newH
    else previewHeight.value = newH
  }
  const onUp = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

watch(body, () => {
  if (!editorAutoSize.value || !textareaRef.value) return
  nextTick(() => {
    const el = textareaRef.value!
    el.style.height = 'auto'
    const h = Math.max(MIN_HEIGHT, el.scrollHeight)
    editorHeight.value = h
    el.style.height = h + 'px'
  })
})

watch(renderedMarkdown, () => {
  if (!previewAutoSize.value || !previewRef.value) return
  nextTick(() => {
    const el = previewRef.value!
    previewHeight.value = Math.max(MIN_HEIGHT, el.scrollHeight)
  })
})

const getTurnstileToken = () => getToken(turnstileRef, { size: 'flexible', toggleDisplay: true })

async function handleSubmit() {
  if (!canSubmit.value || verifying.value) return

  verifying.value = true
  let turnstileToken: string
  try {
    turnstileToken = await getTurnstileToken()
  } catch {
    emit('verify-error')
    return
  } finally {
    verifying.value = false
  }

  emit('submit', {
    body: body.value,
    isMarkdown: markdownEnabled.value,
    displayName: anonymous.value ? undefined : displayName.value,
    email: notifyReplies.value ? email.value : undefined,
    turnstileToken
  })
}

// Empties the box after a successful send. The parent calls it only once the comment
// went through, so after an error the visitor's text stays and they can resend it.
function reset() {
  body.value = ''
  editorHeight.value = MIN_HEIGHT
  previewHeight.value = MIN_HEIGHT
  editorAutoSize.value = true
  previewAutoSize.value = true
}

defineExpose({ reset })

</script>

<style scoped>
.comment-input-wrapper {
  width: 100%;
}

.comment-input-area {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.comment-input-area.with-preview {
  flex-direction: row;
}

.editor-pane {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.comment-textarea {
  width: 100%;
  resize: none;
  border: 1px solid;
  border-radius: 0.75rem;
  padding: 1.25rem;
  font-size: 1rem;
  line-height: 1.6;
  font-family: inherit;
  transition: border-color 0.2s ease;
}

.comment-textarea.mono-font {
  font-family: 'Monaco', 'Courier New', monospace;
  font-size: 0.9rem;
}

.comment-textarea:focus {
  border-color: var(--accent);
}

.comment-textarea::placeholder {
  opacity: 0.4;
}

/* Top-right corner of the preview: its label, and the Markdown cheat sheet link that
   used to sit next to the Markdown pill. There it shifted the other pills over. */
.preview-meta {
  position: absolute;
  top: 0.4rem;
  right: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.65rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.preview-label {
  opacity: 0.35;
  pointer-events: none;
}

.preview-dot {
  opacity: 0.35;
}

.preview-help {
  color: inherit;
  opacity: 0.6;
  text-decoration: underline;
  text-underline-offset: 2px;
  transition: opacity 0.2s;
}

.preview-help:hover {
  opacity: 1;
}

.preview-pane {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.preview-content {
  border: 1px solid rgba(128, 128, 128, 0.5);
  border-radius: 0.75rem;
  padding: 0.75rem 1rem 1rem 1rem;
  overflow-y: auto;
  overflow-x: hidden;
  word-wrap: break-word;
  overflow-wrap: break-word;
  font-size: 1rem;
  line-height: 1.6;
}

.resize-handle {
  text-align: center;
  cursor: ns-resize;
  user-select: none;
  font-size: 1rem;
  line-height: 1;
  opacity: 0.3;
  padding: 2px 0;
  transition: opacity 0.2s;
}

.resize-handle:hover {
  opacity: 0.7;
}

.controls-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: 0.75rem;
}

.is-main .controls-row {
  margin-top: 1rem;
}

.controls-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

/* The main box has no Cancel button. Its Turnstile box and Send button sit directly in
   the controls row */
.is-main .controls-right {
  display: contents;
}

.send-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1.25rem;
  border-radius: 0.75rem;
  border: none;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  background: linear-gradient(135deg, var(--accent) 0%, #2563eb 100%);
  color: white;
  transition: opacity 0.2s ease, transform 0.15s ease;
  white-space: nowrap;
}

.send-btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
}

.send-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.cancel-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 0.85rem;
  opacity: 0.5;
  transition: opacity 0.2s;
  padding: 0.4rem 0.75rem;
  border-radius: 0.5rem;
  color: inherit;
}

.cancel-btn:hover {
  opacity: 0.85;
}

@media (max-width: 768px) {
  .comment-input-area.with-preview {
    flex-direction: column;
  }

  /* Replies and edits stack their controls on phones. The main box keeps its row */
  .comment-input-wrapper:not(.is-main) .controls-row {
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .comment-input-wrapper:not(.is-main) .comment-options {
    align-self: stretch;
    flex: 0 0 auto;
  }

  .comment-input-wrapper:not(.is-main) .controls-right {
    width: 100%;
    justify-content: center;
  }

  .comment-input-wrapper:not(.is-main) .send-btn {
    width: 100%;
    justify-content: center;
  }
}
</style>
