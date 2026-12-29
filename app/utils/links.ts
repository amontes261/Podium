/**
 * True for links that leave the site: http(s):// and protocol-relative //host
 * URLs, in any letter case. Those open in a new tab.
 */
export function isExternalUrl(href: string): boolean {
  return /^(https?:)?\/\//i.test(href)
}
