import type { Ref } from 'vue'

/**
 * The pills start slightly spread apart and gather into their normal layout the first
 * time the strip scrolls into view. After that each pill is a flat, draggable body:
 * drag one and let go to throw it. Pills are heavy, so a throw slows down quickly. They
 * bump into each other and into the edges of the strip, and never rotate.
 *
 * The pills stay in the normal flex layout. Each one's physics position is drawn as a
 * transform away from its layout slot, its "home", so the list keeps its size and reading
 * order, and a pill nobody has touched simply follows the layout when the window is
 * resized. Moved pills keep their spot and are pushed back inside the strip if it shrinks.
 *
 * With the system "reduce motion" setting on, none of this runs: the strip stays a
 * plain, static list.
 */

interface Body {
  el: HTMLElement
  homeX: number
  homeY: number
  x: number
  y: number
  w: number
  h: number
  vx: number
  vy: number
  moved: boolean
}

interface Drag {
  body: Body
  pointerId: number
  grabX: number
  grabY: number
  targetX: number
  targetY: number
  vx: number
  vy: number
  lastMove: number
}

const GAP = 8 // the strip's 0.5rem flex gap. Pills keep this much space between them
const GAP_TOLERANCE = 2 // layout sizes are whole pixels, so allow a little slack at rest
const FRICTION = 2.6 // per second: how fast a throw slows down. Higher is heavier.
const THROW_SCALE = 0.7 // share of the pointer's speed a released pill keeps
const MAX_SPEED = 1400 // px/s
const WALL_BOUNCE = 0.3
const PILL_BOUNCE = 0.2
const DRAG_MASS = 6 // a held pill pushes the others harder than they push it
const ITERATIONS = 8 // collision passes per step. More = less overlap when crowded
const SQUEEZE_PX = 2.5 // px per step a jammed pair slides apart sideways in squeeze()
const SUBSTEP = 1 / 120 // s
const SLEEP_SPEED = 4 // px/s: below this everything stops and the loop sleeps
const STALE_POINTER_MS = 60 // a pointer held still this long has no throw speed
const SPREAD_X = 10 // px of extra space between pills before the gather
const SPREAD_Y = 10 // px of extra space between rows before the gather
const GATHER_MS = 900
const RESET_MS = 600

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const capSpeed = (v: number) => clamp(v, -MAX_SPEED, MAX_SPEED)

export function useFloatingPills(listRef: Ref<HTMLElement | null>) {
  const active = ref(false) // True while the easter egg is running. It's false with reduced motion.
  const anyMoved = ref(false) // True once any pill has been moved away from its spot. It shows the reset button.

  let bodies: Body[] = []
  let spread: { x: number; y: number }[] = []

  // A running glide back to the layout: the first-view gather, or a reset
  let gathering = false
  let tweenFrom: { x: number; y: number }[] = []
  let tweenMs = GATHER_MS
  let gatherStart = 0

  let width = 0
  let height = 0
  let frame = 0
  let lastTime = 0
  let gathered = false
  let drag: Drag | null = null
  let io: IntersectionObserver | null = null
  let ro: ResizeObserver | null = null
  const cleanups: (() => void)[] = []

  // --- Layout -----------------------------------------------------------------

  // offsetLeft/Top ignore transforms, so this always reads the flex-layout slot
  function measure() {
    const list = listRef.value!
    width = list.clientWidth
    height = list.clientHeight
    for (const b of bodies) {
      b.homeX = b.el.offsetLeft
      b.homeY = b.el.offsetTop
      b.w = b.el.offsetWidth
      b.h = b.el.offsetHeight
    }
  }

  // The pre-gather layout: every row gets a little extra space between its pills, only
  // as much as fits inside the strip, and the rows move a little apart from each other
  function computeSpread() {
    const rows: Body[][] = []
    for (const b of [...bodies].sort((p, q) => p.homeY - q.homeY || p.homeX - q.homeX)) {
      const row = rows.find(r => Math.abs(r[0]!.homeY - b.homeY) < 2)
      if (row) row.push(b)
      else rows.push([b])
    }
    const offsets = new Map<Body, { x: number; y: number }>()
    rows.forEach((row, r) => {
      const left = Math.min(...row.map(b => b.homeX))
      const right = Math.max(...row.map(b => b.homeX + b.w))
      const slack = width - (right - left)
      const extra = row.length > 1 ? Math.min(SPREAD_X, Math.max(0, slack) / (row.length - 1)) : 0
      const dy = (r - (rows.length - 1) / 2) * SPREAD_Y
      row.forEach((b, i) => offsets.set(b, { x: (i - (row.length - 1) / 2) * extra, y: dy }))
    })
    spread = bodies.map(b => {
      const o = offsets.get(b)!
      return { x: clamp(b.homeX + o.x, 0, Math.max(0, width - b.w)), y: b.homeY + o.y }
    })
  }

  function render() {
    for (const b of bodies) {
      b.el.style.transform = `translate(${b.x - b.homeX}px, ${b.y - b.homeY}px)`
    }
  }

  function placeAtSpread() {
    bodies.forEach((b, i) => {
      b.x = spread[i]!.x
      b.y = spread[i]!.y
    })
  }

  // Ends the gather or a reset glide: every pill back in its layout spot, at rest
  function finishGather() {
    gathering = false
    gathered = true
    io?.disconnect()
    for (const b of bodies) {
      b.x = b.homeX
      b.y = b.homeY
      b.vx = 0
      b.vy = 0
      b.moved = false
    }
    anyMoved.value = false
  }

  function startGlide(from: { x: number; y: number }[], ms: number) {
    tweenFrom = from
    tweenMs = ms
    gatherStart = performance.now()
    gathering = true
    wake()
  }

  // The reset button: glide every pill back to its spot
  function reset() {
    if (!active.value || !anyMoved.value) return
    if (drag) {
      drag.body.el.classList.remove('is-dragging')
      drag = null
    }
    startGlide(bodies.map(b => ({ x: b.x, y: b.y })), RESET_MS)
  }

  // --- Physics ----------------------------------------------------------------

  const getInverseMass = (b: Body) => (drag?.body === b ? 1 / DRAG_MASS : 1)

  function bounceOffWalls(b: Body) {
    const maxX = Math.max(0, width - b.w)
    const maxY = Math.max(0, height - b.h)
    if (b.x < 0) { b.x = 0; if (b.vx < 0) b.vx = -b.vx * WALL_BOUNCE }
    if (b.x > maxX) { b.x = maxX; if (b.vx > 0) b.vx = -b.vx * WALL_BOUNCE }
    if (b.y < 0) { b.y = 0; if (b.vy < 0) b.vy = -b.vy * WALL_BOUNCE }
    if (b.y > maxY) { b.y = maxY; if (b.vy > 0) b.vy = -b.vy * WALL_BOUNCE }
  }

  // Flat, non-rotating boxes, so a collision is two overlapping rectangles: push them
  // apart along the axis they overlap least on, and trade speed along that axis
  function collide(a: Body, b: Body) {
    const pad = (GAP - GAP_TOLERANCE) / 2
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + 2 * pad
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + 2 * pad
    if (ox <= 0 || oy <= 0) return

    const ia = getInverseMass(a)
    const ib = getInverseMass(b)
    const sum = ia + ib
    if (ox < oy) {
      const n = a.x + a.w / 2 < b.x + b.w / 2 ? 1 : -1 // direction from a to b
      a.x -= n * ox * (ia / sum)
      b.x += n * ox * (ib / sum)
      const vn = (b.vx - a.vx) * n
      if (vn < 0) {
        const j = (-(1 + PILL_BOUNCE) * vn) / sum
        a.vx -= j * ia * n
        b.vx += j * ib * n
      }
    } else {
      const n = a.y + a.h / 2 < b.y + b.h / 2 ? 1 : -1
      a.y -= n * oy * (ia / sum)
      b.y += n * oy * (ib / sum)
      const vn = (b.vy - a.vy) * n
      if (vn < 0) {
        const j = (-(1 + PILL_BOUNCE) * vn) / sum
        a.vy -= j * ia * n
        b.vy += j * ib * n
      }
    }
  }

  // A pair still overlapping after the passes in resolve() is jammed: the axis it would
  // normally separate on is blocked, usually by the strip's top & bottom edges, which are
  // close together. Without this, a pile pushed into one column just stays stacked on
  // itself. Instead, slide the pair apart along its other axis a little each step, so a
  // crowded pile spreads out sideways, or up & down, into free space.
  function squeeze() {
    const pad = (GAP - GAP_TOLERANCE) / 2
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]!
        const b = bodies[j]!
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + 2 * pad
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + 2 * pad
        if (ox <= 1 || oy <= 1) continue

        const ia = getInverseMass(a)
        const ib = getInverseMass(b)
        const sum = ia + ib
        if (ox >= oy) {
          // Separating on y failed, so slide apart on x
          const ca = a.x + a.w / 2
          const cb = b.x + b.w / 2
          const n = ca < cb ? 1 : ca > cb ? -1 : ca < width / 2 ? 1 : -1
          const s = Math.min(ox, SQUEEZE_PX)
          a.x -= n * s * (ia / sum)
          b.x += n * s * (ib / sum)
        } else {
          const ca = a.y + a.h / 2
          const cb = b.y + b.h / 2
          const n = ca < cb ? 1 : ca > cb ? -1 : ca < height / 2 ? 1 : -1
          const s = Math.min(oy, SQUEEZE_PX)
          a.y -= n * s * (ia / sum)
          b.y += n * s * (ib / sum)
        }
      }
    }
    for (const b of bodies) bounceOffWalls(b)
  }

  function resolve() {
    for (let k = 0; k < ITERATIONS; k++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) collide(bodies[i]!, bodies[j]!)
      }
      for (const b of bodies) bounceOffWalls(b)
    }
    squeeze()
  }

  function step(dt: number) {
    const decay = Math.exp(-FRICTION * dt)
    for (const b of bodies) {
      if (drag?.body === b) {
        b.x = drag.targetX
        b.y = drag.targetY
        b.vx = drag.vx
        b.vy = drag.vy
      } else {
        b.vx *= decay
        b.vy *= decay
        b.x += b.vx * dt
        b.y += b.vy * dt
      }
    }
    resolve()
    for (const b of bodies) {
      b.vx = capSpeed(b.vx)
      b.vy = capSpeed(b.vy)
      if (!b.moved && (Math.abs(b.x - b.homeX) > 0.5 || Math.abs(b.y - b.homeY) > 0.5)) {
        b.moved = true
        anyMoved.value = true
      }
    }
  }

  function tick(now: number) {
    frame = 0

    if (gathering) {
      const t = Math.min(1, (now - gatherStart) / tweenMs)
      const e = 1 - Math.pow(1 - t, 3) // ease-out
      bodies.forEach((b, i) => {
        b.x = tweenFrom[i]!.x + (b.homeX - tweenFrom[i]!.x) * e
        b.y = tweenFrom[i]!.y + (b.homeY - tweenFrom[i]!.y) * e
      })
      render()
      if (t < 1) frame = requestAnimationFrame(tick)
      else finishGather()
      return
    }

    const dt = Math.min(0.05, (now - lastTime) / 1000)
    lastTime = now

    // A pointer held still has no throw speed, so it doesn't keep shoving its neighbors
    if (drag && now - drag.lastMove > STALE_POINTER_MS) {
      drag.vx = 0
      drag.vy = 0
    }

    const steps = Math.max(1, Math.ceil(dt / SUBSTEP))
    for (let s = 0; s < steps; s++) step(dt / steps)
    render()

    const moving = bodies.some(b => Math.abs(b.vx) > SLEEP_SPEED || Math.abs(b.vy) > SLEEP_SPEED)
    if (drag || moving) {
      frame = requestAnimationFrame(tick)
    } else {
      for (const b of bodies) { b.vx = 0; b.vy = 0 }
    }
  }

  function wake() {
    if (frame) return
    lastTime = performance.now()
    frame = requestAnimationFrame(tick)
  }

  // --- Pointer input ----------------------------------------------------------

  function getPointerInList(e: PointerEvent) {
    const rect = listRef.value!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function attach(b: Body) {
    const el = b.el

    const onDown = (e: PointerEvent) => {
      if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return

      // Grabbing a pill mid-gather or mid-reset snaps everything into place first
      if (gathering || !gathered) finishGather()

      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      const p = getPointerInList(e)
      drag = {
        body: b,
        pointerId: e.pointerId,
        grabX: p.x - b.x,
        grabY: p.y - b.y,
        targetX: b.x,
        targetY: b.y,
        vx: 0,
        vy: 0,
        lastMove: performance.now()
      }
      el.classList.add('is-dragging')
      wake()
    }

    const onMove = (e: PointerEvent) => {
      if (!drag || drag.body !== b || e.pointerId !== drag.pointerId) return
      const now = performance.now()
      const p = getPointerInList(e)
      const tx = clamp(p.x - drag.grabX, 0, Math.max(0, width - b.w))
      const ty = clamp(p.y - drag.grabY, 0, Math.max(0, height - b.h))
      const dt = (now - drag.lastMove) / 1000
      if (dt > 0) {
        // Smoothed pointer speed, so one jittery event doesn't decide the throw
        drag.vx = drag.vx * 0.6 + ((tx - drag.targetX) / dt) * 0.4
        drag.vy = drag.vy * 0.6 + ((ty - drag.targetY) / dt) * 0.4
      }
      drag.targetX = tx
      drag.targetY = ty
      drag.lastMove = now
      wake()
    }

    const onUp = (e: PointerEvent) => {
      if (!drag || drag.body !== b || e.pointerId !== drag.pointerId) return
      const stale = performance.now() - drag.lastMove > STALE_POINTER_MS * 1.5
      b.vx = stale ? 0 : capSpeed(drag.vx * THROW_SCALE)
      b.vy = stale ? 0 : capSpeed(drag.vy * THROW_SCALE)
      drag = null
      el.classList.remove('is-dragging')
      wake()
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('lostpointercapture', onUp)
    cleanups.push(() => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('lostpointercapture', onUp)
    })
  }

  // --- Resizing ---------------------------------------------------------------

  function onResize() {
    if (!active.value) return
    measure()
    if (gathering) {
      finishGather() // Mid-gather or mid-reset: just finish it at the new layout
    } else if (!gathered) {
      // Not gathered yet: redo the spread layout for the new width
      computeSpread()
      placeAtSpread()
    } else {
      // Untouched pills follow the new layout. Moved ones keep their spot, pushed inside
      for (const b of bodies) {
        if (!b.moved) {
          b.x = b.homeX
          b.y = b.homeY
        }
      }

      resolve()
    }
    render()
    if (gathered) wake()
  }

  // --- Lifecycle --------------------------------------------------------------

  onMounted(async () => {
    await nextTick()
    const list = listRef.value
    if (!list || typeof ResizeObserver === 'undefined' || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    bodies = (Array.from(list.children) as HTMLElement[]).map(el => ({
      el, homeX: 0, homeY: 0, x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, moved: false
    }))
    if (!bodies.length) return

    measure()
    computeSpread()
    placeAtSpread()
    render()
    bodies.forEach(attach)
    active.value = true

    // Gather the first time at least a third of the strip is on screen
    io = new IntersectionObserver((entries) => {
      if (gathered || gathering || !entries.some(e => e.isIntersecting)) return
      startGlide(spread.map(p => ({ ...p })), GATHER_MS)
    }, { threshold: 0.3 })
    io.observe(list)

    ro = new ResizeObserver(onResize)
    ro.observe(list)
  })

  onBeforeUnmount(() => {
    if (frame) cancelAnimationFrame(frame)
    io?.disconnect()
    ro?.disconnect()
    cleanups.forEach(fn => fn())
    for (const b of bodies) {
      b.el.style.transform = ''
      b.el.classList.remove('is-dragging')
    }
    bodies = []
    active.value = false
  })

  return { active, anyMoved, reset }
}
