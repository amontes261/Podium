/**
 * Browser-facing proxy for the comment API: /api/podium/comments/** is forwarded
 * to the backend's /podium/comments/** with the server-only key attached. See
 * server/utils/podiumApi.ts.
 *
 * Only the routes the comment section actually uses are forwarded. Anything
 * else, including a path that tries to climb out of /podium/comments, gets a
 * 404 here and never reaches the backend.
 */

// One path segment: a project slug or a comment UUID. No dots, slashes or
// percent signs, so `..` and encoded slashes can't match.
const SEGMENT = '[A-Za-z0-9-]{1,100}'

const ALLOWED: Array<{ method: string; pattern: RegExp }> = [
  { method: 'GET', pattern: new RegExp(`^${SEGMENT}$`) }, // list comments for a slug
  { method: 'POST', pattern: new RegExp(`^${SEGMENT}$`) }, // new comment or reply on a slug
  { method: 'PUT', pattern: new RegExp(`^${SEGMENT}$`) }, // edit a comment
  { method: 'DELETE', pattern: new RegExp(`^${SEGMENT}$`) }, // delete a comment
  { method: 'POST', pattern: new RegExp(`^${SEGMENT}/(upvote|report)$`) }
]

export default defineEventHandler(async (event) => {
  const method = event.method.toUpperCase()
  const path = getRouterParam(event, 'path', { decode: true }) || ''

  if (!ALLOWED.some(route => route.method === method && route.pattern.test(path))) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  const body = method === 'GET' || method === 'DELETE' ? undefined : await readCappedBody(event)

  const { status, data } = await callPodium(event, `comments/${path}`, {
    method,
    body,
    authorToken: getRequestHeader(event, 'x-author-token') || undefined
  })

  // Responses carry per-visitor data, such as your own pending comments and new
  // author tokens, so nothing in between may cache them.
  setResponseHeader(event, 'Cache-Control', 'no-store')

  setResponseStatus(event, status)
  return data
})
