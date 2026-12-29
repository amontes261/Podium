// Shared between the /chat page and server/api/chat.post.ts

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string

  /**
   * Assistant turns only: the server's signature for this answer, from the stream's
   * `done` event. Assistant turns without a valid one are dropped from the history.
   * See server/utils/chatAnswerSig.ts.
   */
  sig?: string
}

export interface ChatRequest {
  messages: ChatTurn[] // Conversation so far, oldest first. The last entry is the new question
  turnstileToken?: string
}

// A piece of site content the answer was grounded on. [n] in the answer refers to it
export interface ChatSource {
  n: number
  title: string
  breadcrumb: string[] // Parent titles, outermost first, e.g. ["Thunderbird", "The Build"]
  to: string // App route, optionally with #anchor, or a file URL when external
  external?: boolean
}

// Hard caps, enforced by the server. The page uses them for its own input limits
export const CHAT_LIMITS = {
  userMessageChars: 500, // Max characters in one visitor message
  historyTurns: 6, // How many earlier user and assistant turns are sent back as history
  historyTurnChars: 1200 // Earlier turns are truncated to this many characters each
} as const

// How long the chat's "passed Turnstile" cookie lasts. See server/utils/chatPass.ts.
export const CHAT_PASS_SECONDS = 20 * 60

// The `action` of the chat's Turnstile widget. The server only accepts tokens for it
export const CHAT_TURNSTILE_ACTION = 'chat'

// Error code in the 403's data.code for "solve Turnstile, then ask again"
export const CHAT_ERROR_TURNSTILE_REQUIRED = 'turnstile_required'
