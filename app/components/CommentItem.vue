<template>
  <!-- A deleted top-level comment with replies stays as a ghost row without an id, so a
       link to it falls back to the comments section -->
  <div
    class="comment-item"
    :class="{ 'reply-item': isReply, 'ghost-item': comment.isGhost }"
    :id="comment.isGhost && !isReply ? undefined : 'comment-' + comment.commentId"
  >
    <div v-if="comment.isGhost" class="comment-content">
      <div class="comment-body ghost-body">This comment has been deleted.</div>
    </div>
    <template v-else>
      <div class="vote-sidebar" :class="{ 'vote-sidebar-sm': isReply }">
        <button class="vote-btn" :class="{ voted: comment.upvotedByMe, 'vote-btn-own': ownComment }"
          :disabled="ownComment"
          :title="ownComment ? 'You can\'t upvote your own comment' : undefined"
          :aria-pressed="comment.upvotedByMe"
          :aria-label="`Upvote comment by ${authorName}`"
          @click="$emit('upvote', comment)">
          <!-- Dotted outline: one path per side, each stretched to length 1 with pathLength,
               so every side gets the same number of evenly spaced dots and the corners line up. -->
          <svg v-if="ownComment" class="upvote-triangle upvote-triangle-own" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 4 L22 20" pathLength="1" />
            <path d="M22 20 L2 20" pathLength="1" />
            <path d="M2 20 L12 4" pathLength="1" />
          </svg>
          <svg v-else class="upvote-triangle" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 4 L22 20 L2 20 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          </svg>
        </button>
        <span class="vote-count" :class="{ voted: comment.upvotedByMe }">{{ comment.upvoteCount }}</span>
      </div>
      <div class="comment-content">
        <div class="comment-header">
          <!-- Deleted state: only the author still sees their own deleted comment -->
          <span v-if="comment.isDeleted" class="comment-author deleted-author mine">{{ authorName }} (You)</span>
          <span v-else class="comment-author" :class="{ mine: comment.isMine }">{{ authorName }}<template v-if="comment.isMine"> (You)</template></span>

          <Icon v-if="comment.verifiedComment" name="heroicons:check-badge-solid" class="verified-badge" />
          <span v-if="comment.isDeleted" class="deleted-pill">Deleted</span>
          <span v-else-if="comment.isPending" class="pending-pill">Pending</span>
          <span class="comment-date">{{ formatRelativeDate(comment.createdAt) }}<template v-if="comment.editedAt"> · Edited {{ formatRelativeDate(comment.editedAt) }}</template></span>
          <a class="comment-permalink" @click.prevent="$emit('copy-link', comment.commentId)" :href="'#comment-' + comment.commentId" aria-label="Copy link">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          </a>
        </div>

        <!-- Editing mode -->
        <template v-if="!comment.isDeleted && editingId === comment.commentId">
          <p class="edit-notice"><i>Edited comments require re-approval before they're visible to others.</i></p>
          <CommentInput
            placeholder="Edit your comment..."
            aria-label="Edit your comment"
            submit-label="Done"
            :show-cancel="true"
            :submitting="editSubmitting"
            :initial-body="comment.body"
            :initial-markdown="comment.isMarkdown"
            :initial-anonymous="!comment.displayName"
            :initial-display-name="comment.displayName || ''"
            :initial-notify-replies="editNotify"
            :initial-email="editEmail"
            @submit="$emit('edit-submit', $event)"
            @cancel="$emit('cancel-edit', $event)"
            @verify-error="$emit('verify-error')"
          />
        </template>

        <!-- Normal view. A deleted comment shows its text, without the actions. -->
        <template v-else>
          <div v-if="comment.isMarkdown" class="comment-body markdown-rendered" v-html="renderCommentMarkdown(comment.body)" />
          <div v-else class="comment-body">{{ comment.body }}</div>
          <div v-if="!comment.isDeleted" class="comment-actions">
            <button class="action-link" :aria-label="`Reply to ${authorName}`" @click="$emit('reply', comment.commentId)">Reply</button>
            <template v-if="comment.isMine">
              <span class="action-sep">·</span>
              <button class="action-link" aria-label="Edit your comment" @click="$emit('edit', comment)">Edit</button>
              <span class="action-sep">·</span>
              <button class="action-link action-delete" aria-label="Delete your comment" @click="$emit('delete', comment)">Delete</button>
            </template>
            <template v-else>
              <span class="action-sep">·</span>
              <button class="action-link action-report" :class="{ reported: comment.reportedByMe }" :aria-label="comment.reportedByMe ? 'Report submitted' : `Report comment by ${authorName}`" @click="$emit('report', comment)">{{ comment.reportedByMe ? 'Report Submitted' : 'Report' }}</button>
            </template>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
// One comment row, used for top-level comments in CommentSection.vue and for replies
import { renderCommentMarkdown } from '~/utils/safeMarkdown'
import { formatRelativeDate } from '~/utils/formatRelativeDate'
import type { Comment, CommentPayload } from '~/types/comment'

const props = defineProps<{
  comment: Comment
  isReply?: boolean
  editingId: string | null
  editNotify: boolean
  editEmail: string
  editSubmitting: boolean
}>()

defineEmits<{
  upvote: [comment: Comment]
  reply: [commentId: string]
  edit: [comment: Comment]
  delete: [comment: Comment]
  report: [comment: Comment]
  'copy-link': [commentId: string]
  'edit-submit': [payload: CommentPayload]
  'cancel-edit': [body: string]
  'verify-error': []
}>()

const authorName = computed(() => props.comment.displayName || 'Anonymous')

// Your own comment, without an upvote of yours on it
const ownComment = computed(() => props.comment.isMine && !props.comment.upvotedByMe)
</script>
