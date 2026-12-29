export type NoticeType = 'success' | 'error' | 'warning'

/**
 * A notice that shows for a few seconds and then hides itself. The comment section
 * and the contact page use it for their toasts. Each page keeps its own look. This
 * only holds the state and the timer.
 *
 * Showing a new notice cancels the previous one's timer, so a second notice within
 * the 5 s isn't hidden early by the first one's timeout.
 *
 * Not called useToast: @nuxt/ui already auto-imports a composable with that name.
 */
export function useNotice(durationMs = 5000) {
  const notice = reactive({ show: false, type: 'success' as NoticeType, message: '' })
  let timer: ReturnType<typeof setTimeout> | null = null

  function clearTimer() {
    if (timer) clearTimeout(timer)
    timer = null
  }

  function showNotice(type: NoticeType, message: string) {
    clearTimer()
    notice.type = type
    notice.message = message
    notice.show = true
    timer = setTimeout(() => {
      notice.show = false
      timer = null
    }, durationMs)
  }

  function hideNotice() {
    clearTimer()
    notice.show = false
  }

  onUnmounted(clearTimer)

  return { notice, showNotice, hideNotice }
}
