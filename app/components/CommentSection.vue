<template>
  <div ref="sectionRef" class="comments-section">
    <!-- Notification Toast -->
    <Transition name="notif">
      <div v-if="notice.show" class="notif-toast" :class="notice.type" :role="notice.type === 'success' ? 'status' : 'alert'">
        <div class="notif-body">
          <Icon
            :name="notice.type === 'success' ? 'heroicons:check-circle' : notice.type === 'warning' ? 'heroicons:exclamation-triangle' : 'heroicons:x-circle'"
            class="notif-icon"
          />
          <span>{{ notice.message }}</span>
        </div>
        <button @click="hideNotice" class="notif-close" aria-label="Dismiss notification">
          <Icon name="heroicons:x-mark" />
        </button>
      </div>
    </Transition>

    <div class="comments-card">
      <h2 class="comments-heading">Comments</h2>

      <!-- New comment box. Remounted through its key once the saved preferences are
           loaded, so it starts from them. -->
      <CommentInput
        ref="mainInputRef"
        :key="prefsVersion"
        main
        :min-height="120"
        aria-label="Write a comment"
        :submitting="submitting"
        :initial-anonymous="anonymous" :initial-display-name="displayName"
        :initial-notify-replies="notifyReplies" :initial-email="email"
        @options-change="setPreferences"
        @submit="postComment($event, null)"
        @verify-error="showVerifyError"
      />

      <!-- Comments Loading / Empty / List -->
      <div v-if="loadingComments" class="comments-skeleton">
        <div v-for="i in 3" :key="i" class="skeleton-comment">
          <div class="skeleton-avatar" />
          <div class="skeleton-content">
            <div class="skeleton-line skeleton-name" />
            <div class="skeleton-line skeleton-body-1" />
            <div class="skeleton-line skeleton-body-2" />
          </div>
        </div>
      </div>

      <div v-else-if="hasFetched && !topLevelComments.length" class="comments-empty">
        <p class="empty-title">No comments yet</p>
        <p class="empty-subtitle">Be the first to start the conversation</p>
      </div>

      <div v-if="topLevelComments.length" class="comments-list">
        <div class="comments-divider" style="height: 1px; background-color: rgba(128,128,128,0.3); margin: 2rem 0 0 0;" />
        <template v-for="c in topLevelComments" :key="c.commentId">
          <div class="comment-thread" :class="{ 'has-thread-line': buildReplyTree(c.commentId).length > 0 }">
            <CommentItem
              :comment="c"
              :editing-id="editingId"
              :edit-notify="editNotify" :edit-email="editEmail" :edit-submitting="editSubmitting"
              @upvote="toggleUpvote"
              @reply="startReply"
              @edit="startEdit"
              @delete="openDelete"
              @report="openReport"
              @copy-link="copyCommentLink"
              @edit-submit="handleEditSubmit"
              @cancel-edit="cancelEdit"
              @verify-error="showVerifyError"
            />

            <!-- Replies, rendered recursively -->
            <template v-if="buildReplyTree(c.commentId).length || replyingTo === c.commentId">
              <div class="reply-group">
                <RepliesToggle
                  v-if="buildReplyTree(c.commentId).length"
                  :replies="buildReplyTree(c.commentId)"
                  :collapsed="isCollapsed(c.commentId)"
                  @toggle="toggleThread(c.commentId)"
                />
                <div class="replies-collapsible" :class="{ 'is-collapsed': isCollapsed(c.commentId) }">
                <div class="replies-collapsible-inner">
                <ReplyBranch
                  v-for="node in buildReplyTree(c.commentId)" :key="node.comment.commentId"
                  :node="node"
                  :editing-id="editingId"
                  :edit-notify="editNotify" :edit-email="editEmail" :edit-submitting="editSubmitting"
                  :replying-to="replyingTo" :reply-submitting="replySubmitting"
                  :initial-anonymous="anonymous" :initial-display-name="displayName"
                  :initial-notify-replies="notifyReplies" :initial-email="email"
                  @upvote="toggleUpvote($event)"
                  @reply="startReply($event)"
                  @edit="startEdit($event)"
                  @delete="openDelete($event)"
                  @report="openReport($event)"
                  @cancel-edit="cancelEdit"
                  @edit-submit="handleEditSubmit"
                  @submit-reply="postComment($event, replyingTo)"
                  @cancel-reply="cancelReply"
                  @copy-link="copyCommentLink"
                  @verify-error="showVerifyError"
                />
                </div>
                </div>
              </div>

              <!-- Reply input for the top-level comment -->
              <div v-if="replyingTo === c.commentId" class="reply-input-wrapper" style="margin-left: 2.5rem;">
                <CommentInput placeholder="Write a reply..." :show-cancel="true" :submitting="replySubmitting"
                  :initial-anonymous="anonymous" :initial-display-name="displayName" :initial-notify-replies="notifyReplies" :initial-email="email"
                  @submit="postComment($event, c.commentId)" @cancel="cancelReply" @verify-error="showVerifyError" />
              </div>
            </template>
          </div>
        </template>
      </div>
    </div>

    <!-- Report Modal -->
    <ConfirmModal
      :show="reportModal.show"
      title="Send a Report..."
      subtitle="Why are you reporting this comment?"
      confirm-text="Submit Report"
      confirm-class="confirm-default"
      :confirm-disabled="!reportModal.reason || (reportModal.reason === 'Other' && !reportModal.details.trim())"
      :loading="reportSubmitting"
      @cancel="closeReport"
      @confirm="submitReport"
    >
      <div class="report-options">
        <label v-for="opt in reportReasons" :key="opt" class="report-option">
          <input type="radio" :value="opt" v-model="reportModal.reason" />
          <span>{{ opt }}</span>
        </label>
      </div>
      <textarea
        v-model="reportModal.details"
        class="report-textarea"
        aria-label="Report details"
        :placeholder="reportModal.reason === 'Other' ? 'Please describe the issue (required)' : 'Additional details (optional)'"
        rows="3"
        maxlength="500"
      />
      <template #actions-before>
        <div ref="reportTurnstileRef" class="turnstile-container" style="display:none;" />
      </template>
    </ConfirmModal>

    <!-- Upvote Turnstile: rendered with appearance "interaction-only", so it stays
         empty unless Cloudflare asks this visitor to click a challenge. -->
    <div ref="upvoteTurnstileRef" class="upvote-turnstile" />

    <!-- Delete Modal -->
    <ConfirmModal
      :show="deleteModal.show"
      title="Delete Comment"
      subtitle="Are you sure? This can't be undone."
      confirm-text="Delete"
      confirm-class="confirm-danger"
      :loading="deleteSubmitting"
      @cancel="closeDelete"
      @confirm="confirmDelete"
    />

    <!-- Cancel Reply Modal -->
    <ConfirmModal
      :show="replyCancelModal"
      title="Discard Reply?"
      subtitle="You have unsaved content that will be lost."
      confirm-text="Discard"
      confirm-class="confirm-danger"
      @cancel="replyCancelModal = false"
      @confirm="confirmCancelReply"
    />

    <!-- Cancel Edit Modal -->
    <ConfirmModal
      :show="editCancelModal"
      title="Discard Edit?"
      subtitle="Your changes will be lost."
      confirm-text="Discard"
      confirm-class="confirm-danger"
      @cancel="editCancelModal = false"
      @confirm="confirmCancelEdit"
    />
  </div>
</template>

<script setup lang="ts">
import { copyToClipboard } from '~/utils/clipboard'
import { STORAGE_KEYS } from '~/utils/storageKeys'
import { useNotice } from '~/composables/useNotice'
import type { Comment, CommentPayload, CommentPrefs, ReplyNode } from '~/types/comment'

interface Props {
  projectSlug: string
}

const apiBase = '/api/podium'
const { getToken } = useTurnstile()

const props = defineProps<Props>()

function getAuthorToken(): string | null {
  if (!import.meta.client) return null
  return localStorage.getItem(STORAGE_KEYS.commentAuthorToken)
}
function setAuthorToken(token: string) {
  if (import.meta.client) localStorage.setItem(STORAGE_KEYS.commentAuthorToken, token)
}

// Commenter preferences, persisted in localStorage: the new comment box's name /
// email / anonymous / notify options. Reply boxes start from them too.
const anonymous = ref(true)
const displayName = ref('')
const notifyReplies = ref(false)
const email = ref('')

// Bumped once the saved preferences are loaded, which remounts the new comment box with them
const prefsVersion = ref(0)

function setPreferences(prefs: CommentPrefs) {
  anonymous.value = prefs.anonymous
  displayName.value = prefs.displayName
  notifyReplies.value = prefs.notifyReplies
  email.value = prefs.email
}

function savePreferences() {
  if (!import.meta.client) return
  localStorage.setItem(STORAGE_KEYS.commentPrefs, JSON.stringify({
    anonymous: anonymous.value,
    displayName: displayName.value,
    notifyReplies: notifyReplies.value,
    email: email.value
  }))
}

function loadPreferences() {
  if (!import.meta.client) return
  const raw = localStorage.getItem(STORAGE_KEYS.commentPrefs)
  if (!raw) return
  try {
    const prefs = JSON.parse(raw)
    anonymous.value = prefs.anonymous ?? true
    displayName.value = prefs.displayName ?? ''
    notifyReplies.value = prefs.notifyReplies ?? false
    email.value = prefs.email ?? ''
    prefsVersion.value++
  } catch {
    // ignore corrupt data
  }
}

// State
const submitting = ref(false)
const mainInputRef = ref<{ reset: () => void } | null>(null)
const sectionRef = ref<HTMLElement | null>(null)
const hasFetched = ref(false)
const loadingComments = ref(false)

const { notice, showNotice, hideNotice } = useNotice()

// A comment, reply or edit box's Turnstile check failed. Nothing was sent
const showVerifyError = () => showNotice('error', 'Verification failed. Please try again.')

function getSubmitErrorMessage(err: any, fallback: string): string {
  const message = err?.data?.error
  return err?.statusCode === 400 && typeof message === 'string' ? message : fallback
}

// Inline editing
const editingId = ref<string | null>(null)

// Report modal
const reportReasons = [
  'Spam',
  'Off-topic',
  'I don\'t like this comment',
  'This was my comment, but I can\'t delete or edit it',
  'Other'
]
const reportModal = reactive({ show: false, commentId: '', reason: '', details: '' })
const reportSubmitting = ref(false)

function openReport(c: Comment) {
  if (c.reportedByMe) return
  reportModal.show = true
  reportModal.commentId = c.commentId
  reportModal.reason = ''
  reportModal.details = ''
}

function closeReport() {
  reportModal.show = false // Escape key closes report modal. ConfirmModal handles that.
}

// Turnstile for report. The client gets the challenge token and the backend verifies it.
const reportTurnstileRef = ref<HTMLElement | null>(null)

const getTurnstileToken = () => getToken(reportTurnstileRef, { size: 'flexible', toggleDisplay: true })

async function submitReport() {
  if (!reportModal.reason) return
  reportSubmitting.value = true

  // Get Turnstile challenge token. The challenge runs client-side, verification server-side.
  let turnstileToken = ''
  try {
    turnstileToken = await getTurnstileToken()
  } catch {
    reportSubmitting.value = false
    showNotice('error', 'Verification challenge failed. Please try again.')
    return
  }

  // Send to backend, which verifies the Turnstile token server-side
  try {
    const res = await $fetch<{ success: boolean; authorToken?: string }>(`${apiBase}/comments/${reportModal.commentId}/report`, {
      method: 'POST',
      headers: buildApiHeaders(),
      body: {
        reason: `${reportModal.reason}${reportModal.details ? ': ' + reportModal.details : ''}`,
        turnstileToken,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      }
    })

    if (res.authorToken) setAuthorToken(res.authorToken)

    const comment = comments.find(c => c.commentId === reportModal.commentId)
    if (comment) comment.reportedByMe = true

    reportModal.show = false
    showNotice('success', 'Report submitted. Thank you.')
  } catch (err: any) {
    console.error('Report failed:', err)
    const msg = err?.data?.error || 'Failed to submit report. Please try again.'
    showNotice('error', msg)
  }

  reportSubmitting.value = false
}
const editBody = ref('')
const editNotify = ref(false)
const editEmail = ref('')
const editSubmitting = ref(false)

function startEdit(c: Comment) {
  editingId.value = c.commentId
  editBody.value = c.body
  editNotify.value = c.notifyReplies
  editEmail.value = c.email || ''
}

const editCancelModal = ref(false)

// CommentInput's Cancel passes its current text, so unsaved changes can be detected
// without a template ref. Refs inside v-for become arrays.
function cancelEdit(currentBody: string = editBody.value) {
  const comment = comments.find(c => c.commentId === editingId.value)
  if (comment && currentBody !== comment.body) {
    editCancelModal.value = true
    return
  }
  confirmCancelEdit()
}

function confirmCancelEdit() {
  editCancelModal.value = false
  editingId.value = null
  editBody.value = ''
  editNotify.value = false
  editEmail.value = ''
  editDisplayName.value = undefined
}

const editDisplayName = ref<string | undefined>(undefined)

// The edited comment's own Markdown setting, kept apart from the main comment box's toggle
const editMarkdown = ref(false)

function handleEditSubmit(payload: CommentPayload) {
  editBody.value = payload.body
  editMarkdown.value = payload.isMarkdown
  editNotify.value = !!payload.email
  editEmail.value = payload.email || ''
  editDisplayName.value = payload.displayName
  saveEdit(payload.turnstileToken)
}

async function saveEdit(turnstileToken?: string) {
  if (!editingId.value || !editBody.value.trim()) return
  const comment = comments.find(c => c.commentId === editingId.value)
  if (!comment) return

  const bodyChanged = editBody.value !== comment.body
  const nameChanged = editDisplayName.value !== undefined && (editDisplayName.value || null) !== comment.displayName
  const emailChanged = editNotify.value !== comment.notifyReplies || editEmail.value !== (comment.email || '')
  const contentChanged = bodyChanged || nameChanged

  // No changes. Treat it as a cancel.
  if (!contentChanged && !emailChanged) {
    cancelEdit()
    return
  }

  editSubmitting.value = true

  try {
    // Build PUT payload
    const payload: Record<string, any> = {}
    if (contentChanged) {
      payload.body = editBody.value
      payload.isMarkdown = editMarkdown.value
      payload.displayName = editDisplayName.value || null
    }

    // Always send email state so backend can update notifications
    payload.email = editNotify.value ? editEmail.value : null

    payload.turnstileToken = turnstileToken // The backend verifies this before applying any edit

    await $fetch(`${apiBase}/comments/${comment.commentId}`, {
      method: 'PUT',
      headers: buildApiHeaders(),
      body: payload
    })

    comment.body = editBody.value
    comment.isMarkdown = editMarkdown.value
    comment.displayName = editDisplayName.value || null
    comment.notifyReplies = editNotify.value
    comment.email = editNotify.value ? editEmail.value : null
    if (contentChanged) comment.isPending = true

    showNotice(contentChanged ? 'warning' : 'success', contentChanged ? 'Your edit is pending approval.' : 'Notification preferences updated.')

    // Close the editor only once the edit is saved. On an error it stays open
    // with the visitor's text, so they can fix it and try again.
    editingId.value = null
    editBody.value = ''
    editNotify.value = false
    editEmail.value = ''
    editDisplayName.value = undefined
  } catch (err) {
    console.error('Edit failed:', err)
    showNotice('error', getSubmitErrorMessage(err, 'Failed to save edit. Please try again.'))
  }

  editSubmitting.value = false
}

// Post a new comment with parentId null, or a reply
async function postComment(payload: CommentPayload, parentId: string | null) {
  const busy = parentId ? replySubmitting : submitting
  busy.value = true

  try {
    const res = await $fetch<{ success: boolean; commentId: string; authorToken?: string }>(`${apiBase}/comments/${props.projectSlug}`, {
      method: 'POST',
      headers: buildApiHeaders(),
      body: {
        body: payload.body,
        displayName: payload.displayName,
        email: payload.email,
        isMarkdown: payload.isMarkdown,
        parentCommentId: parentId ?? undefined,
        turnstileToken: payload.turnstileToken
      }
    })

    if (res.authorToken) setAuthorToken(res.authorToken) // Store author token if new
    savePreferences()

    // Add comment to local list immediately
    comments.push({
      commentId: res.commentId,
      parentCommentId: parentId,
      displayName: payload.displayName || null,
      body: payload.body,
      isMarkdown: payload.isMarkdown,
      isGhost: false,
      createdAt: new Date().toISOString(),
      editedAt: null,
      upvoteCount: 0,
      upvotedByMe: false,
      reportedByMe: false,
      isMine: true,
      isPending: true,
      isDeleted: false,
      verifiedComment: false,
      notifyReplies: !!payload.email,
      email: payload.email || null
    })

    if (parentId) {
      replyingTo.value = null
      showNotice('warning', 'Your reply is pending approval.')
    } else {
      showNotice('warning', payload.email
        ? 'Your comment was submitted but is pending approval. You\'ll be notified by email when it\'s approved.'
        : 'Your comment was submitted but is pending approval.')

      // Only clear the box once the comment went through. On an error the text
      // stays, so the visitor can fix what the message points out and resend.
      mainInputRef.value?.reset()
    }
  } catch (err) {
    console.error(parentId ? 'Reply failed:' : 'Submit failed:', err)
    showNotice('error', getSubmitErrorMessage(err, parentId
      ? 'Failed to submit reply. Please try again.'
      : 'Failed to submit comment. Please try again.'))
  } finally {
    busy.value = false
  }
}

async function copyCommentLink(commentId: string) {
  const url = `${window.location.origin}${window.location.pathname}#comment-${commentId}`
  if (!(await copyToClipboard(url))) return

  // Brief visual feedback via CSS class
  const el = document.querySelector(`[href="#comment-${commentId}"]`)
  if (el) {
    el.classList.add('copied')
    setTimeout(() => el.classList.remove('copied'), 2000)
  }
}

function scrollToComment(commentId: string) {
  const el = document.getElementById(`comment-${commentId}`)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('comment-highlighted')
    setTimeout(() => el.classList.remove('comment-highlighted'), 3000)
  } else {
    // Comment not found. Scroll to the comments section.
    sectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

const comments = reactive<Comment[]>([])

function getDirectReplies(parentId: string): Comment[] {
  return comments.filter(c => c.parentCommentId === parentId)
}

// Group replies into a tree structure for rendering
function buildReplyTree(parentId: string): ReplyNode[] {
  const direct = getDirectReplies(parentId)
  return direct.map((c, i) => ({
    comment: c,
    children: buildReplyTree(c.commentId),
    isLast: i === direct.length - 1
  }))
}

const topLevelComments = computed(() => comments.filter(c => !c.parentCommentId))

// API helpers
function buildApiHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getAuthorToken()
  if (token) h['X-Author-Token'] = token
  return h
}

async function fetchComments() {
  loadingComments.value = true
  try {
    const hdrs = buildApiHeaders()
    const res = await $fetch<{ comments: any[] }>(`${apiBase}/comments/${props.projectSlug}`, {
      headers: hdrs
    })
    comments.splice(0, comments.length, ...res.comments.map((c: any) => ({
      commentId: c.commentId,
      parentCommentId: c.parentCommentId ?? null,
      displayName: c.displayName ?? null,
      body: c.body ?? '',
      isMarkdown: c.isMarkdown ?? false,
      isGhost: c.isGhost ?? false,
      createdAt: c.createdAt ?? '',
      editedAt: c.editedAt ?? null,
      upvoteCount: c.upvoteCount ?? 0,
      upvotedByMe: c.upvotedByMe ?? false,
      reportedByMe: c.reportedByMe ?? false,
      isMine: c.isMine ?? false,
      isPending: c.isPending ?? false,
      isDeleted: false,
      verifiedComment: c.verifiedComment ?? false,
      notifyReplies: !!c.email,
      email: c.email ?? null
    })))
  } catch (err) {
    console.error('Failed to fetch comments:', err)
  } finally {
    loadingComments.value = false

    // Check for hash link after comments are rendered
    nextTick(() => {
      const hash = window.location.hash
      if (hash.startsWith('#comment-')) {
        const commentId = hash.replace('#comment-', '')
        scrollToComment(commentId)
      }
    })
  }
}

onMounted(() => {
  loadPreferences()

  const hasCommentHash = window.location.hash.startsWith('#comment-')

  // If URL has a comment hash, fetch immediately instead of waiting for scroll
  if (hasCommentHash && !hasFetched.value) {
    hasFetched.value = true
    fetchComments()
  }

  // Lazy-load comments when section scrolls into view
  if (sectionRef.value) {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !hasFetched.value) {
        hasFetched.value = true
        fetchComments()
        observer.disconnect()
      }
    }, { rootMargin: '200px' })
    observer.observe(sectionRef.value)

    // Fallback: if already in view, e.g. page refreshed while scrolled down
    const rect = sectionRef.value.getBoundingClientRect()
    if (rect.top < window.innerHeight + 200 && !hasFetched.value) {
      hasFetched.value = true
      fetchComments()
      observer.disconnect()
    }
  }
})

const upvoteTurnstileRef = ref<HTMLElement | null>(null) // Turnstile for adding an upvote. Removing one needs no token.

const getUpvoteTurnstileToken = () => getToken(upvoteTurnstileRef, { appearance: 'interaction-only' })

const upvotesInFlight = new Set<string>() // One upvote request per comment at a time, so rapid clicks can't race.

// Toggle upvote
async function toggleUpvote(c: Comment) {
  if (upvotesInFlight.has(c.commentId)) return
  upvotesInFlight.add(c.commentId)

  const adding = !c.upvotedByMe

  // Optimistic update
  c.upvotedByMe = adding
  c.upvoteCount += adding ? 1 : -1

  const revert = () => {
    c.upvotedByMe = !adding
    c.upvoteCount += adding ? -1 : 1
  }

  try {
    let body: { turnstileToken: string } | undefined
    if (adding) {
      try {
        body = { turnstileToken: await getUpvoteTurnstileToken() }
      } catch {
        revert()
        showNotice('error', 'Verification challenge failed. Please try again.')
        return
      }
    }

    const res = await $fetch<{ upvoted: boolean; authorToken?: string }>(`${apiBase}/comments/${c.commentId}/upvote`, {
      method: 'POST',
      headers: buildApiHeaders(),
      body
    })
    if (res.authorToken) setAuthorToken(res.authorToken)

    // Trust the server's answer if it disagrees with the optimistic guess.
    if (res.upvoted !== c.upvotedByMe) {
      c.upvoteCount += res.upvoted ? 1 : -1
      c.upvotedByMe = res.upvoted
    }
  } catch (err: any) {
    revert()
    const message = err?.data?.error
    if ((err?.statusCode === 429 || err?.statusCode === 403) && typeof message === 'string') {
      showNotice('error', message)
    }
    console.error('Upvote failed:', err)
  } finally {
    upvotesInFlight.delete(c.commentId)
  }
}

// Delete comment
const deleteModal = reactive({ show: false, commentId: '' })
const deleteSubmitting = ref(false)

// Reply state
const replyingTo = ref<string | null>(null)
const replyCancelModal = ref(false)
const replySubmitting = ref(false)

function startReply(commentId: string) {
  replyingTo.value = commentId
  collapsedThreads.value[commentId] = false // A reply box can't open inside hidden replies, so show them again
}

// "Collapse replies" for top-level comments. Nested levels keep their own state in
// ReplyBranch.vue. The replies are hidden, not removed, so anything being typed survives.
const collapsedThreads = ref<Record<string, boolean>>({})
const isCollapsed = (commentId: string) => !!collapsedThreads.value[commentId]
const toggleThread = (commentId: string) => {
  collapsedThreads.value[commentId] = !collapsedThreads.value[commentId]
}

function cancelReply(currentBody = '') {
  if (currentBody.trim()) {
    replyCancelModal.value = true
  } else {
    replyingTo.value = null
  }
}

function confirmCancelReply() {
  replyCancelModal.value = false
  replyingTo.value = null
}

function openDelete(c: Comment) {
  deleteModal.show = true
  deleteModal.commentId = c.commentId
}

function closeDelete() {
  deleteModal.show = false
}

async function confirmDelete() {
  deleteSubmitting.value = true
  try {
    await $fetch(`${apiBase}/comments/${deleteModal.commentId}`, {
      method: 'DELETE',
      headers: buildApiHeaders()
    })

    const comment = comments.find(x => x.commentId === deleteModal.commentId)
    if (comment) {
      comment.isDeleted = true
      comment.isPending = false
    }

    showNotice('success', 'Comment deleted.')
  } catch (err) {
    console.error('Delete failed:', err)
    showNotice('error', 'Failed to delete comment.')
  }
  deleteSubmitting.value = false
  deleteModal.show = false
}
</script>

<style scoped>
.comments-section {
  margin-top: 1rem;
  width: 100%;
}

.comments-card {
  padding: 3rem 4rem;
  border-radius: 1.5rem;
  border: 1px solid;
}

.comments-heading {
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 600;
  margin: 0 0 1.5rem 0;
}

/* ── Skeleton Loader ── */
.comments-skeleton {
  padding: 1.5rem 0;
}

.skeleton-comment {
  display: flex;
  gap: 0.75rem;
  padding: 1rem 0;
}

.skeleton-comment + .skeleton-comment {
  border-top: 1px solid rgba(128, 128, 128, 0.1);
}

.skeleton-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
  background: rgba(128, 128, 128, 0.12);
  animation: skeleton-pulse 1.5s ease-in-out infinite;
}

.skeleton-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.skeleton-line {
  border-radius: 0.25rem;
  background: rgba(128, 128, 128, 0.12);
  animation: skeleton-pulse 1.5s ease-in-out infinite;
}

.skeleton-name {
  width: 30%;
  height: 0.9rem;
}

.skeleton-body-1 {
  width: 90%;
  height: 0.8rem;
  animation-delay: 0.1s;
}

.skeleton-body-2 {
  width: 60%;
  height: 0.8rem;
  animation-delay: 0.2s;
}

@keyframes skeleton-pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.8; }
}

.comments-empty {
  text-align: center;
  padding: 3rem 0 1rem;
}

.empty-title {
  font-size: 1.1rem;
  font-weight: 600;
  opacity: 0.5;
  margin: 0 0 0.25rem 0;
}

.empty-subtitle {
  font-size: 0.9rem;
  opacity: 0.3;
  margin: 0;
}

/* CommentSection-specific styles. Shared styles are in ~/assets/css/comments.css. */

.comment-item {
  padding: 1.25rem 0;
}

.comment-thread {
  padding: 1rem 0;
}

.comment-thread + .comment-thread {
  border-top: 0.5px solid rgba(128, 128, 128, 0.5);
}

.ghost-item {
  padding: 0.75rem 0;
}

/* ── Report Modal Content ── */
.report-options {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin-bottom: 1rem;
}

.report-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.report-option input[type="radio"] {
  accent-color: var(--accent);
}

.report-textarea {
  width: 100%;
  resize: vertical;
  border: 1px solid;
  border-radius: 0.5rem;
  padding: 0.75rem;
  font-size: 0.9rem;
  font-family: inherit;
  margin-bottom: 1.25rem;
  min-height: 60px;
}

.report-textarea:focus {
  border-color: var(--accent);
}

/* ── Notification Toast ── */
.notif-toast {
  position: fixed;
  top: 100px;
  right: 2rem;
  z-index: 9999;
  padding: 1rem 1.5rem;
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  max-width: 480px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
}

.notif-toast.success {
  background-color: #065f46;
  color: #d1fae5;
}

.notif-toast.warning {
  background-color: #713f12;
  color: #fef3c7;
}

.notif-toast.error {
  background-color: #7f1d1d;
  color: #fecaca;
}

.notif-body {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
}

.notif-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.notif-close {
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  opacity: 0.7;
  padding: 0;
}

.notif-close:hover {
  opacity: 1;
}

.notif-enter-active,
.notif-leave-active {
  transition: all 0.35s ease;
}

.notif-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.notif-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

/* ── Responsive ── */
@media (max-width: 768px) {
  .comments-card {
    padding: 2rem;
  }
}

@media (max-width: 480px) {
  .comments-card {
    padding: 1.5rem;
  }
}
</style>
