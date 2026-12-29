<template>
  <canvas ref="canvasEl" class="dot-field" aria-hidden="true" />
</template>

<script setup lang="ts">
/**
 * DotField is a fixed, full-viewport canvas of dots that react to the cursor
 * with a "magnifier lens". Dots near the pointer swell, push outward slightly
 * and tint toward the primary blue.
 *
 * - Attractors: any element with a `data-dot-attractor` attribute pulls nearby
 *   dots toward it and lights them up while hovered. No registration needed,
 *   so other pages can opt in just by adding the attribute.
 * - Clicks/taps send a soft ripple through the grid.
 * - Twinkle: once the pointer has been still for TWINKLE_IDLE_MS, a few random dots
 *   at a time twinkle like stars, with a quick brighten and a slow fade. Moving the pointer
 *   stops new twinkles. Ones already going finish.
 * - Touch / no-hover devices: an invisible "ghost" lens drifts slowly with
 *   touchMode="ambient", or the field stays static with touchMode="static".
 * - prefers-reduced-motion: static grid, no animation.
 * - Colors: zinc grays at rest, the site's accent blues when active. Both
 *   switch with light/dark mode.
 *
 * Render it once per page or once in a layout. The parent content must sit
 * above it: give your content `position: relative` and `z-index: 1`.
 */

interface Props {
  spacing?: number        // px between dot centers
  baseRadius?: number     // idle dot radius
  maxRadius?: number      // radius at the lens center
  lensRadius?: number     // px radius of the cursor's influence
  lensPush?: number       // px dots get pushed outward at peak, for a magnify feel
  attractRadius?: number  // px around an attractor's edge that reacts
  attractPull?: number    // px dots move toward a hovered attractor
  rippleStrength?: number // 0..1 peak activation of a click ripple
  activeOpacity?: number  // 0..1 opacity of fully activated blue dots
  touchMode?: 'ambient' | 'static'
  navPassthrough?: boolean // make the navbar see-through at the top so dots show behind it
}

const props = withDefaults(defineProps<Props>(), {
  spacing: 28,
  baseRadius: 1.2,
  maxRadius: 3.4,
  lensRadius: 150,
  lensPush: 6,
  attractRadius: 90,
  attractPull: 7,
  rippleStrength: 0.35,
  activeOpacity: 0.3,
  touchMode: 'ambient',
  navPassthrough: true
})

// Flag <html> while a DotField is on the page. Global CSS in overrides.css keys
// off this to drop the navbar's frosted background. Set via useHead so it's in
// the server-rendered HTML and removed automatically on unmount. That avoids a flash.
useHead({
  htmlAttrs: {
    class: computed(() => (props.navPassthrough ? 'dot-field-active' : ''))
  }
})

const canvasEl = ref<HTMLCanvasElement | null>(null)
const colorMode = useColorMode()

// ---- runtime state: plain objects, not reactive, because this runs every frame ----
let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0
let dpr = 1
let dots: { x: number; y: number }[] = []
let rafId = 0
let running = false
let reducedMotion = false
let finePointer = true

const colors = { idle: 'rgb(113,113,122)', idleAlpha: 0.35, active: 'rgb(96,165,250)', star: '#f4f4f5', starAlpha: 0.9 }

// Lens: eased position + strength. It fades in when the pointer enters.
const lens = { x: -9999, y: -9999, tx: -9999, ty: -9999, s: 0, ts: 0 }

// Attractor: the hovered element's rect, with eased strength
const attract = { el: null as HTMLElement | null, rect: null as DOMRect | null, s: 0, ts: 0 }

// Ripples from clicks/taps
const ripples: { x: number; y: number; t0: number }[] = []
const RIPPLE_MS = 700
const RIPPLE_MAX_R = 280
const RIPPLE_WIDTH = 45

// Twinkles: random dots that flash while the pointer is still. Each one rises over
// the first TWINKLE_RISE of its life and fades over the rest.
const twinkles: { i: number; t0: number; dur: number; peak: number }[] = []
const TWINKLE_IDLE_MS = 3000      // stillness before the first twinkle
const TWINKLE_MAX = 10             // at most this many at once
const TWINKLE_GAP_MS = [250, 900] // random wait between new twinkles
const TWINKLE_DUR_MS = [1400, 2600]
const TWINKLE_RISE = 0.12
const TWINKLE_MAX_RADIUS = 2.9
let idle = false
let idleTimer: ReturnType<typeof setTimeout> | undefined
let spawnTimer: ReturnType<typeof setTimeout> | undefined

const pickRandomBetween = ([lo, hi]: number[]) => lo! + Math.random() * (hi! - lo!)

// ---- helpers ----
const easeSmoothstep = (t: number) => t * t * (3 - 2 * t) // smoothstep on 0..1

function readThemeColors() {
  const dark = colorMode.value === 'dark'

  // Zinc grays: zinc-500 / zinc-400.
  colors.idle = dark ? '#71717a' : '#a1a1aa'
  colors.idleAlpha = dark ? 0.35 : 0.55

  // Site accent blues, the same as the hero highlight/aura gradient. Not read from
  // Nuxt UI's primary vars. Those resolve to its default green on this site.
  colors.active = dark ? '#60a5fa' : '#3b82f6'

  // Twinkling stars are brighter than the idle dots: near-white on dark, darker gray on light
  colors.star = dark ? '#f4f4f5' : '#52525b'
  colors.starAlpha = dark ? 0.9 : 0.85
}

// ---- twinkle scheduling: timers, so the frame loop can still sleep between twinkles ----
function startIdleTimer() {
  clearTimeout(idleTimer)
  if (reducedMotion) return
  idleTimer = setTimeout(() => {
    idle = true
    scheduleTwinkle()
  }, TWINKLE_IDLE_MS)
}

function scheduleTwinkle() {
  clearTimeout(spawnTimer)
  if (!idle || reducedMotion) return
  spawnTimer = setTimeout(() => {
    if (!idle) return
    if (twinkles.length < TWINKLE_MAX) addTwinkle(performance.now())
    scheduleTwinkle()
  }, pickRandomBetween(TWINKLE_GAP_MS))
}

function addTwinkle(now: number) {
  if (!dots.length) return

  // A few tries for a dot that isn't already twinkling or under the cursor's lens
  for (let tries = 0; tries < 8; tries++) {
    const i = Math.floor(Math.random() * dots.length)
    const d = dots[i]!
    if (twinkles.some(t => t.i === i)) continue
    if (lens.s > 0.01 && Math.hypot(d.x - lens.x, d.y - lens.y) < props.lensRadius) continue
    twinkles.push({ i, t0: now, dur: pickRandomBetween(TWINKLE_DUR_MS), peak: 0.6 + Math.random() * 0.4 })
    wake()
    return
  }
}

// Pointer activity: no new twinkles until it's still again. Running ones finish.
function onActivity() {
  idle = false
  clearTimeout(spawnTimer)
  startIdleTimer()
}

// 0..1 brightness of a twinkle at `now`: fast smooth rise, slower eased fade.
function computeTwinkleLevel(t: { t0: number; dur: number; peak: number }, now: number) {
  const p = (now - t.t0) / t.dur
  if (p <= 0 || p >= 1) return 0
  const level = p < TWINKLE_RISE ? easeSmoothstep(p / TWINKLE_RISE) : (1 - (p - TWINKLE_RISE) / (1 - TWINKLE_RISE)) ** 2
  return level * t.peak
}

function buildGrid() {
  const canvas = canvasEl.value
  if (!canvas || !ctx) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  // Center the grid so margins are even on both sides
  const sp = props.spacing
  const cols = Math.floor(width / sp) + 1
  const rows = Math.floor(height / sp) + 1
  const offX = (width - (cols - 1) * sp) / 2
  const offY = (height - (rows - 1) * sp) / 2
  dots = []
  twinkles.length = 0 // they point at dot indices in the old grid
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) dots.push({ x: offX + c * sp, y: offY + r * sp })
  }
}

// Distance from a point to the nearest edge of a rect, or 0 if inside.
function computeDistanceToRect(x: number, y: number, r: DOMRect) {
  const dx = Math.max(r.left - x, 0, x - r.right)
  const dy = Math.max(r.top - y, 0, y - r.bottom)
  return Math.hypot(dx, dy)
}

// ---- drawing ----
function draw(now: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)

  const lensR = props.lensRadius
  const aRect = attract.rect
  const aCx = aRect ? aRect.left + aRect.width / 2 : 0
  const aCy = aRect ? aRect.top + aRect.height / 2 : 0

  // Drop finished ripples and twinkles
  for (let i = ripples.length - 1; i >= 0; i--) {
    if (now - ripples[i]!.t0 > RIPPLE_MS) ripples.splice(i, 1)
  }
  for (let i = twinkles.length - 1; i >= 0; i--) {
    if (now - twinkles[i]!.t0 >= twinkles[i]!.dur) twinkles.splice(i, 1)
  }
  const twinkleAt = new Map<number, number>()
  for (const t of twinkles) twinkleAt.set(t.i, computeTwinkleLevel(t, now))

  // Idle dots are batched into one path. Active and twinkling ones are drawn individually.
  const active: { x: number; y: number; r: number; a: number }[] = []
  const stars: { x: number; y: number; r: number; b: number }[] = []
  ctx.beginPath()

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i]!
    let a = 0
    let x = d.x
    let y = d.y

    // Lens: activation + slight outward push, for a magnifying-glass spread
    if (lens.s > 0.001) {
      const dx = d.x - lens.x
      const dy = d.y - lens.y
      const dist = Math.hypot(dx, dy)
      if (dist < lensR) {
        const t = easeSmoothstep(1 - dist / lensR) * lens.s
        a = Math.max(a, t)
        if (dist > 0.01) {
          x += (dx / dist) * props.lensPush * t
          y += (dy / dist) * props.lensPush * t
        }
      }
    }

    // Attractor: dots near the hovered element light up and lean toward it
    if (aRect && attract.s > 0.001) {
      const dist = computeDistanceToRect(d.x, d.y, aRect)
      if (dist < props.attractRadius) {
        const t = easeSmoothstep(1 - dist / props.attractRadius) * attract.s
        a = Math.max(a, t * 0.9)
        const dx = aCx - d.x
        const dy = aCy - d.y
        const len = Math.hypot(dx, dy) || 1
        x += (dx / len) * props.attractPull * t
        y += (dy / len) * props.attractPull * t
      }
    }

    // Ripples: a soft expanding ring, fading as it grows
    for (const rp of ripples) {
      const p = (now - rp.t0) / RIPPLE_MS
      const ringR = p * RIPPLE_MAX_R
      const band = Math.abs(Math.hypot(d.x - rp.x, d.y - rp.y) - ringR)
      if (band < RIPPLE_WIDTH) {
        const t = easeSmoothstep(1 - band / RIPPLE_WIDTH) * (1 - p) * props.rippleStrength
        a = Math.max(a, t)
      }
    }

    const b = twinkleAt.get(i) ?? 0
    if (a < 0.01 && b > 0.01) {
      stars.push({ x, y, r: props.baseRadius + (TWINKLE_MAX_RADIUS - props.baseRadius) * b, b })
    } else if (a < 0.01) {
      ctx.moveTo(x + props.baseRadius, y)
      ctx.arc(x, y, props.baseRadius, 0, Math.PI * 2)
    } else {
      active.push({ x, y, r: props.baseRadius + (props.maxRadius - props.baseRadius) * a, a })
    }
  }

  ctx.globalAlpha = colors.idleAlpha
  ctx.fillStyle = colors.idle
  ctx.fill()

  // Active dots: gray base fading out, blue fading in
  for (const p of active) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.globalAlpha = colors.idleAlpha * (1 - p.a)
    ctx.fillStyle = colors.idle
    ctx.fill()

    // sqrt ramps opacity up fast, so even the lens edge reads as solid blue
    ctx.globalAlpha = props.activeOpacity * Math.sqrt(p.a)

    ctx.fillStyle = colors.active
    ctx.fill()
  }

  // Twinkling stars: brighten from the idle gray toward the star color
  ctx.fillStyle = colors.star
  for (const s of stars) {
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.globalAlpha = colors.idleAlpha + (colors.starAlpha - colors.idleAlpha) * s.b
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

// ---- animation loop, which sleeps when nothing is changing ----
let ghostT0 = 0

function step(now: number) {
  // Ambient ghost lens on touch devices: slow Lissajous drift
  if (!finePointer && props.touchMode === 'ambient') {
    const t = (now - ghostT0) / 1000
    lens.tx = width * (0.5 + 0.38 * Math.sin(t * 0.13))
    lens.ty = height * (0.5 + 0.32 * Math.sin(t * 0.21 + 1.3))
    lens.ts = 0.7
  }

  // Ease toward targets
  if (lens.s < 0.01 && lens.ts > 0) { lens.x = lens.tx; lens.y = lens.ty } // no slide-in from offscreen
  lens.x += (lens.tx - lens.x) * 0.18
  lens.y += (lens.ty - lens.y) * 0.18
  lens.s += (lens.ts - lens.s) * 0.12
  attract.s += (attract.ts - attract.s) * 0.14
  if (attract.el && attract.ts > 0) attract.rect = attract.el.getBoundingClientRect()

  draw(now)

  const settled =
    Math.abs(lens.tx - lens.x) < 0.2 &&
    Math.abs(lens.ty - lens.y) < 0.2 &&
    Math.abs(lens.ts - lens.s) < 0.005 &&
    Math.abs(attract.ts - attract.s) < 0.005 &&
    ripples.length === 0 &&
    twinkles.length === 0 &&
    (finePointer || props.touchMode === 'static')

  if (settled) {
    running = false
    if (attract.ts === 0) { attract.el = null; attract.rect = null }
    return
  }
  rafId = requestAnimationFrame(step)
}

function wake() {
  if (reducedMotion || running) return
  running = true
  rafId = requestAnimationFrame(step)
}

// ---- input handlers ----
function onPointerMove(e: PointerEvent) {
  onActivity()
  if (e.pointerType !== 'mouse' && !finePointer) return
  lens.tx = e.clientX
  lens.ty = e.clientY
  lens.ts = 1

  const el = (e.target as Element | null)?.closest?.('[data-dot-attractor]') as HTMLElement | null
  if (el !== attract.el && el) {
    attract.el = el
    attract.rect = el.getBoundingClientRect()
  }
  attract.ts = el ? 1 : 0
  wake()
}

function onPointerLeave() {
  lens.ts = 0
  attract.ts = 0
  wake()
}

function onPointerDown(e: PointerEvent) {
  onActivity()
  if (ripples.length >= 3) ripples.shift()
  ripples.push({ x: e.clientX, y: e.clientY, t0: performance.now() })
  wake()
}

let resizeTimer: ReturnType<typeof setTimeout> | undefined
function onResize() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    buildGrid()
    draw(performance.now())
  }, 100)
}

// ---- lifecycle ----
let motionMq: MediaQueryList | null = null
let pointerMq: MediaQueryList | null = null

function applyMediaQueries() {
  reducedMotion = !!motionMq?.matches
  finePointer = !!pointerMq?.matches
  if (reducedMotion) {
    cancelAnimationFrame(rafId)
    running = false
    lens.s = lens.ts = 0
    attract.s = attract.ts = 0
    ripples.length = 0
    twinkles.length = 0
    idle = false
    clearTimeout(idleTimer)
    clearTimeout(spawnTimer)
    draw(performance.now())
  } else {
    startIdleTimer()
    wake()
  }
}

onMounted(() => {
  const canvas = canvasEl.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  if (!ctx) return

  motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
  pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)')
  motionMq.addEventListener('change', applyMediaQueries)
  pointerMq.addEventListener('change', applyMediaQueries)

  ghostT0 = performance.now()
  readThemeColors()
  buildGrid()
  draw(performance.now())
  applyMediaQueries()

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  document.documentElement.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('blur', onPointerLeave)
  window.addEventListener('resize', onResize)
})

// Re-read theme colors after the color-mode class lands on <html>
watch(() => colorMode.value, () => {
  requestAnimationFrame(() => {
    readThemeColors()
    draw(performance.now())
  })
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  clearTimeout(resizeTimer)
  clearTimeout(idleTimer)
  clearTimeout(spawnTimer)
  idle = false
  motionMq?.removeEventListener('change', applyMediaQueries)
  pointerMq?.removeEventListener('change', applyMediaQueries)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerdown', onPointerDown)
  document.documentElement.removeEventListener('pointerleave', onPointerLeave)
  window.removeEventListener('blur', onPointerLeave)
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped>
.dot-field {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  display: block;
}
</style>
