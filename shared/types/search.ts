// One searchable piece of the site. The same chunks feed the search popup and
// the chat's retrieval.
export interface SearchChunk {
  id: string // Unique id, e.g. "/projects/thunderbird#the-build" or "skill:languages:Python"
  to: string // Where selecting it goes: an app route, optionally with #anchor, or a file URL
  external?: boolean // true for non-route targets like /resume.pdf, opened in a new tab
  kind: 'page' | 'section' | 'skill' | 'experience' | 'resume'
  title: string
  breadcrumb: string[] // Parent titles, outermost first, e.g. ["Thunderbird", "The Build"]
  content: string // Plain text of the chunk
}
