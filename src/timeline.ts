import gsap from 'gsap'
import { SIDE } from './lang'

/**
 * One timeline drives phone, camera and text. Its time unit is 1% of viewport
 * height scrolled, so section heights and animation times share one scale.
 */
export const HEIGHTS = { top: 160, about: 180, skills: 380, experience: 380, project: 220, wacue: 240, klil: 240, education: 180, contact: 150 }
export type SectionId = keyof typeof HEIGHTS

let acc = 0
const START = Object.fromEntries(
  Object.entries(HEIGHTS).map(([id, h]) => [id, (acc += h) - h]),
) as Record<SectionId, number>
const END = acc - 100

const SKILL_STEP = (HEIGHTS.skills - 100) / 4
const JOB_STEP = (HEIGHTS.experience - 100) / 3

/** Everything the 3D scene reads each frame. Plain mutable object, never React state. */
export const rig = {
  dist: 8, // camera distance from the focus point
  rx: 0, ry: 0, rz: 0, // phone rotation
  fx: 0, fy: 0, fz: 0, // focus point in phone space
  sx: 0, sy: 0, // where the focus point sits on screen (-1..1)
  explode: 0,
  away: 0, // slides the display off the board so the camera can fly over it
  l0: 0, l1: 0, l2: 0, l3: 0, // highlight per layer
  dim: 0, // how far non-highlighted layers fall back
  trace: 0, // light pulse along the circuit trace, 0..1
  c0: 0, c1: 0, c2: 0, // chips lit
  screen: 0, // 0 home, 1 wireframe, 2 app, 3 chat, 4 memory, 5 contact
  power: 1,
  build: 0, // wireframe assembly
  app: 0, // app scroll
  chat: 0, // chat conversation
  free: 0, // memory being freed
  idle: 1,
}
export type Rig = typeof rig
const INITIAL = { ...rig }

export const CHIP_Y = [0.98, 0.02, -0.96]
const BOARD_Z = 0.4

type Pose = [time: number, desktop: Partial<Rig>, mobile?: Partial<Rig>]
const S = START
const sk = (i: number) => S.skills + i * SKILL_STEP
const jb = (i: number) => S.experience + i * JOB_STEP

const POSES: Pose[] = [
  [0, { dist: 8, rx: 0.1, ry: -0.6, rz: 0.13, sx: -0.16, sy: 0.02 }, { dist: 11.8, sx: 0.04, sy: -0.07 }],
  [S.about, { dist: 7.4, rx: 0, ry: -0.14, rz: 0, sx: 0.45, sy: -0.05, screen: 1 }, { dist: 12.6, sx: 0, sy: 0.31 }],
  [S.about + 80, { ry: 0.1, build: 1 }],
  [S.skills, { dist: 12.6, rx: -1.16, ry: 0, rz: 0.5, sx: 0.3, sy: -0.03, explode: 1, power: 0.75, dim: 1, idle: 0.35 }, { dist: 20, sx: -0.27, sy: 0.36 }],
  [sk(3.6), { rz: 0.34 }],
  [S.experience, { dist: 4.3, rx: -0.62, rz: 0.2, ry: 0.06, sx: -0.42, fy: CHIP_Y[0], fz: BOARD_Z, away: 1, dim: 0.4, idle: 0.2 }, { dist: 6.4, sx: 0, sy: 0.44 }],
  [jb(0.62), { rz: 0.14 }],
  [jb(1.05), { fy: CHIP_Y[1], rz: -0.08, rx: -0.5 }],
  [jb(1.62), { rz: -0.12 }],
  [jb(2.05), { fy: CHIP_Y[2], rz: 0.16, rx: -0.66 }],
  [jb(2.7), { rz: 0.22 }],
  [S.project, { dist: 5.6, rx: -0.06, ry: -0.42, rz: 0.05, sx: 0.47, fy: 0, fz: 1.5, away: 0, screen: 2, power: 1, dim: 1, l0: 1 }, { dist: 12.4, sx: -0.1, sy: 0.33 }],
  [S.project + 120, { ry: -0.22, rz: 0.02, app: 1 }],
  [S.wacue, { dist: 7, rx: -0.04, ry: 0.4, rz: -0.04, sx: -0.45, sy: 0.1, screen: 3 }, { dist: 15, sx: 0.1, sy: 0.47 }],
  [S.wacue + 135, { ry: 0.2, rz: -0.01 }],
  [S.klil, { dist: 7, rx: -0.04, ry: -0.42, rz: 0.05, sx: 0.47, sy: 0.1, screen: 4 }, { dist: 15, sx: -0.1, sy: 0.42 }],
  [S.klil + 135, { ry: -0.2, rz: 0.02 }],
  [S.education, { dist: 14.5, rx: -0.5, ry: 0.85, rz: 0.16, sx: -0.42, sy: 0, fz: 0, explode: 1.1, power: 0.3, l0: 0, dim: 0, idle: 1 }, { dist: 21, sx: 0, sy: 0.42 }],
  [S.education + 80, { ry: 0.62, rz: 0.08 }],
  // Assembled and switched on by the time a "Contact" link lands here.
  [S.contact - 28, { dist: 7.6, rx: 0.04, ry: -0.42, rz: 0.05, sx: 0.45, sy: -0.05, explode: 0, screen: 5, power: 0.05 }, { dist: 12, sx: 0, sy: 0.3 }],
  [S.contact, { ry: -0.3, power: 1 }],
  [END, { ry: -0.1, rz: 0 }],
]

/** Right-to-left pages use the mirror image of every pose. */
const mirror = (p: Partial<Rig>) => {
  const out = { ...p }
  for (const k of ['sx', 'ry', 'rz'] as const) if (out[k] !== undefined) out[k] *= SIDE
  return out
}

/** Builds the paused master timeline against the live DOM. Reverting is handled by gsap.matchMedia. */
export function buildTimeline(root: HTMLElement, mobile: boolean) {
  Object.assign(rig, INITIAL, mirror({ ...POSES[0][1], ...(mobile ? POSES[0][2] : null) }))
  const q = (sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel))
  const tl = gsap.timeline({ defaults: { ease: 'none' } })

  let prev = 0
  for (const [time, desktop, m] of POSES.slice(1)) {
    tl.to(rig, { ...mirror({ ...desktop, ...(mobile ? m : null) }), duration: time - prev, ease: 'sine.inOut' }, prev)
    prev = time
  }

  // Skill layers light up in turn, then the board keeps the light for the flight over it.
  for (let i = 0; i < 4; i++) {
    const key = `l${i}` as 'l0' | 'l1' | 'l2' | 'l3'
    tl.to(rig, { [key]: 1, duration: 18, ease: 'sine.inOut' }, sk(i) - 14)
    tl.to(rig, { [key]: 0, duration: 18, ease: 'sine.inOut' }, sk(i + 1) - 14)
  }
  tl.to(rig, { l1: 1, duration: 40 }, S.experience - 40).to(rig, { l1: 0, duration: 40 }, jb(3))
  tl.to(rig, { c0: 1, duration: 30 }, S.experience - 30)
  tl.to(rig, { trace: 0.5, duration: JOB_STEP * 0.5 }, jb(0.55)).to(rig, { c1: 1, duration: 12 }, jb(1) - 2)
  tl.to(rig, { trace: 1, duration: JOB_STEP * 0.5 }, jb(1.55)).to(rig, { c2: 1, duration: 12 }, jb(2) - 2)

  // Starts on the way in, so the chat is never empty when a reader arrives.
  tl.to(rig, { chat: 1, duration: 150 }, S.wacue - 35)
  tl.to(rig, { free: 1, duration: 150 }, S.klil - 35)

  const show = (el: HTMLElement, at: number, y = 40) =>
    tl.fromTo(el, { opacity: 0, y }, { opacity: 1, y: 0, duration: 22, ease: 'power2.out' }, at)
      .set(el, { pointerEvents: 'auto' }, at + 6)
  const hide = (el: HTMLElement, at: number, y = -40) =>
    tl.to(el, { opacity: 0, y, duration: 16, ease: 'power2.in' }, at).set(el, { pointerEvents: 'none' }, at + 8)

  const steps = (sel: string, at: (i: number) => number, len: number) =>
    q(sel).forEach((el, i) => {
      gsap.set(el, { pointerEvents: 'none' })
      show(el, at(i) - (i ? 6 : 26))
      if (i < len - 1) hide(el, at(i + 1) - 24)
    })
  steps('[data-skill]', sk, 4)
  steps('[data-job]', jb, 3)

  q('[data-hero-out]').forEach((el) => tl.to(el, { opacity: 0, y: -30, duration: 45 }, 15))
  tl.fromTo(q('[data-word]'), { opacity: 0.12 }, { opacity: 1, duration: 6, stagger: { amount: 78 } }, S.about - 22)
  q('[data-rise]').forEach((el) => {
    const id = el.closest('section')!.id as SectionId
    tl.fromTo(el, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 40, ease: 'power2.out' }, S[id] - 45 + Number(el.dataset.rise) * 6)
  })

  // Each panel is gone before it scrolls up under the header or over the next pose.
  q('.panel.left, .panel.right').forEach((el) => {
    const id = el.closest('section')!.id as SectionId
    if (id !== 'contact') tl.to(el, { opacity: 0, duration: 26 }, S[id] + HEIGHTS[id] - 98)
  })

  tl.set({}, {}, END) // pin total duration to the scrollable height
  return tl
}
