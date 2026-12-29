<template>
  <div class="reply-branch" :class="{ 'last-branch': node.isLast, 'has-thread-line': node.children.length > 0 }">
    <!-- The reply itself -->
    <CommentItem
      :comment="node.comment"
      is-reply
      :editing-id="editingId"
      :edit-notify="editNotify" :edit-email="editEmail" :edit-submitting="editSubmitting"
      @upvote="$emit('upvote', $event)"
      @reply="$emit('reply', $event)"
      @edit="$emit('edit', $event)"
      @delete="$emit('delete', $event)"
      @report="$emit('report', $event)"
      @copy-link="$emit('copy-link', $event)"
      @edit-submit="$emit('edit-submit', $event)"
      @cancel-edit="$emit('cancel-edit', $event)"
      @verify-error="$emit('verify-error')"
    />

    <!-- Reply input -->
    <div v-if="replyingTo === node.comment.commentId" class="reply-input-wrapper">
      <CommentInput placeholder="Write a reply..." :show-cancel="true" :submitting="replySubmitting"
        :initial-anonymous="initialAnonymous" :initial-display-name="initialDisplayName"
        :initial-notify-replies="initialNotifyReplies" :initial-email="initialEmail"
        @submit="$emit('submit-reply', $event)" @cancel="$emit('cancel-reply', $event)"
        @verify-error="$emit('verify-error')" />
    </div>

    <!-- Recursive children -->
    <div v-if="node.children.length" class="reply-group nested">
      <RepliesToggle :replies="node.children" :collapsed="collapsed" @toggle="collapsed = !collapsed" />
      <div class="replies-collapsible" :class="{ 'is-collapsed': collapsed }">
      <div class="replies-collapsible-inner">
      <ReplyBranch
        v-for="child in node.children" :key="child.comment.commentId"
        :node="child"
        :editing-id="editingId"
        :edit-notify="editNotify" :edit-email="editEmail" :edit-submitting="editSubmitting"
        :replying-to="replyingTo" :reply-submitting="replySubmitting"
        :initial-anonymous="initialAnonymous" :initial-display-name="initialDisplayName"
        :initial-notify-replies="initialNotifyReplies" :initial-email="initialEmail"
        @upvote="$emit('upvote', $event)"
        @reply="$emit('reply', $event)"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
        @report="$emit('report', $event)"
        @cancel-edit="$emit('cancel-edit', $event)"
        @edit-submit="$emit('edit-submit', $event)"
        @submit-reply="$emit('submit-reply', $event)"
        @cancel-reply="$emit('cancel-reply', $event)"
        @copy-link="$emit('copy-link', $event)"
        @verify-error="$emit('verify-error')"
      />
      </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Comment, CommentPayload, ReplyNode } from '~/types/comment'

const props = defineProps<{
  node: ReplyNode
  editingId: string | null
  editNotify: boolean
  editEmail: string
  editSubmitting: boolean
  replyingTo: string | null
  replySubmitting: boolean
  initialAnonymous: boolean
  initialDisplayName: string
  initialNotifyReplies: boolean
  initialEmail: string
}>()

defineEmits<{
  upvote: [comment: Comment]
  reply: [commentId: string]
  edit: [comment: Comment]
  delete: [comment: Comment]
  report: [comment: Comment]
  'cancel-edit': [body: string]
  'edit-submit': [payload: CommentPayload]
  'submit-reply': [payload: CommentPayload]
  'cancel-reply': [body: string]
  'copy-link': [commentId: string]
  'verify-error': [] // A reply or edit box's Turnstile check failed
}>()

// "Collapse replies" for this comment's own replies. They are hidden, not removed, so a
// half-written reply or edit inside survives collapsing.
const collapsed = ref(false)

// Replying to this comment shows its replies again
watch(() => props.replyingTo, (id) => {
  if (id === props.node.comment.commentId) collapsed.value = false
})
</script>
