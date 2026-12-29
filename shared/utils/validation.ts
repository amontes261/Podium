// Form checks shared by the comment box in CommentInput.vue and the contact page.

// A plausible email address: something@something.tld, with no spaces
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// A commenter's display name: at least 2 characters, not counting whitespace. The backend enforces the same.
export function isValidDisplayName(name: string): boolean {
  return name.replace(/\s/g, '').length >= 2
}
