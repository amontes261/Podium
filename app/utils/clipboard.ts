/**
 * Copies text to the clipboard and reports whether it worked.
 *
 * navigator.clipboard only exists in secure contexts, meaning HTTPS or localhost. The
 * dev server is reached over plain HTTP on a LAN address, where it is
 * undefined, so this falls back to the older execCommand('copy') path, which
 * still works there as long as it runs inside a click handler.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Permission denied or document not focused: try the fallback below
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')

  // Off-screen but not display:none, because hidden elements can't be selected
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.opacity = '0'

  document.body.appendChild(textarea)
  textarea.select()
  let ok = false
  try {
    ok = document.execCommand('copy') // deprecated, but a fallback anyway
  } catch {
    ok = false
  }
  textarea.remove()
  return ok
}
