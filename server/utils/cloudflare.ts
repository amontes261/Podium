import type { H3Event } from 'h3'

/**
 * The Worker's bindings, secrets and variables in event.context.cloudflare.env when
 * running on Cloudflare. Undefined anywhere else, e.g. the local dev server.
 */
export function getCloudflareEnv(event: H3Event): Record<string, unknown> | undefined {
  return (event.context as { cloudflare?: { env?: Record<string, unknown> } }).cloudflare?.env
}

/**
 * A Cloudflare binding by name, e.g. AI or CHAT_LIMITER, or undefined when it isn't
 * set up. `method` is one the binding must have, which tells it apart from a plain
 * variable of the same name.
 */
export function getCloudflareBinding<T>(event: H3Event, name: string, method: string): T | undefined {
  const binding = getCloudflareEnv(event)?.[name] as Record<string, unknown> | undefined
  return binding && typeof binding[method] === 'function' ? binding as T : undefined
}
