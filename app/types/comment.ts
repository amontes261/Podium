export interface Comment {
  commentId: string
  parentCommentId: string | null
  displayName: string | null
  body: string
  isMarkdown: boolean
  isGhost: boolean
  createdAt: string
  editedAt: string | null
  upvoteCount: number
  upvotedByMe: boolean
  reportedByMe: boolean
  isMine: boolean
  isPending: boolean
  isDeleted: boolean
  verifiedComment: boolean
  notifyReplies: boolean
  email: string | null
}

export interface ReplyNode {
  comment: Comment
  children: ReplyNode[]
  isLast: boolean
}

// What CommentInput sends when the visitor presses Send, or Done when editing
export interface CommentPayload {
  body: string
  isMarkdown: boolean
  displayName: string | undefined // undefined when posting anonymously
  email: string | undefined // undefined unless "notify me of replies" is on
  turnstileToken: string
}

// The comment box's options, as remembered in localStorage between visits
export interface CommentPrefs {
  anonymous: boolean
  displayName: string
  notifyReplies: boolean
  email: string
}
