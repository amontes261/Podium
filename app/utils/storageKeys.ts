/**
 * Everything this site keeps in localStorage. The privacy page lists these in its
 * table and clears them all with its "Clear stored data" button, so add any new key
 * here and to that table.
 */
export const STORAGE_KEYS = {
  colorMode: 'nuxt-color-mode', // Light / dark theme, written by @nuxtjs/color-mode
  privacyNoticeDismissed: 'privacy-notice-dismissed', // PrivacyNotice.vue: the notice was dismissed
  commentAuthorToken: 'podium-author-token', // CommentSection.vue: identifies the visitor's own comments
  commentPrefs: 'podium-prefs', // CommentSection.vue: the comment box's name / email / anonymous / notify options
  chatPassUntil: 'chat-pass-until' // chat.vue: roughly when the chat's verification pass runs out
} as const
