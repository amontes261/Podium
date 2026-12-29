/**
 * Contact form limits, the same as the backend's in podium_backend src/validation.py.
 * server/api/contact.post.ts enforces them. The contact page uses them for its
 * maxlength attributes.
 */
export const CONTACT_LIMITS = {
  nameChars: 100, // First name and last name, each
  emailChars: 254,
  messageChars: 5000
} as const
