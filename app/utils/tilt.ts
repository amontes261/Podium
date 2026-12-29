interface TiltOptions {
  maxDeg: number // Largest rotation in degrees, reached at the element's edges
  perspective?: number // CSS perspective distance in px
  hover?: string // Extra transform while the pointer is over the element, e.g. 'scale(1.05)'
  rest?: string // Extra transform once the pointer leaves, e.g. 'scale(1)'
}

/**
 * Mouse-follow 3D tilt for logos and photos: the element turns toward the pointer.
 * Use as @mousemove="logoTilt.onMove" @mouseleave="logoTilt.onLeave".
 *
 * Does nothing when the system asks for reduced motion. The reduced-motion rule in
 * main.css only shortens transitions, and this sets the transform directly.
 */
export function createMouseTilt({ maxDeg, perspective = 1000, hover = '', rest = '' }: TiltOptions) {
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const buildTransform = (rotateX: number, rotateY: number, extra: string) =>
    `perspective(${perspective}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)${extra ? ' ' + extra : ''}`

  function onMove(e: MouseEvent) {
    if (prefersReducedMotion()) return
    const target = e.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const rotateX = ((e.clientY - rect.top - centerY) / centerY) * -maxDeg
    const rotateY = ((e.clientX - rect.left - centerX) / centerX) * maxDeg
    target.style.transform = buildTransform(rotateX, rotateY, hover)
  }

  function onLeave(e: MouseEvent) {
    const target = e.currentTarget as HTMLElement
    if (!target.style.transform) return // Never tilted under reduced motion, so there's nothing to put back
    target.style.transform = buildTransform(0, 0, rest)
  }

  return { onMove, onLeave }
}
