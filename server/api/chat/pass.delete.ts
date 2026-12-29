/**
 * DELETE /api/chat/pass: remove this visitor's "passed the bot check" cookie.
 *
 * Used by the "Clear stored data" button on the privacy page. The cookie is HttpOnly,
 * so the page can't delete it itself. Its path is /api/chat, which this route sits
 * under, so the browser sends it along and accepts the expiry. Nothing is read or
 * stored. With no cookie present it does nothing.
 */
import { clearChatPass } from '../../utils/chatPass'

export default defineEventHandler((event) => {
  clearChatPass(event)
  return { ok: true }
})
