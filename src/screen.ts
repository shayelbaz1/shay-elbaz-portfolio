import { content } from './content'
import { he, SIDE } from './lang'
import type { Rig } from './timeline'

/** Draws the phone's screen into a 2D canvas that is used as a texture. */
export const SCREEN_W = 560
export const SCREEN_H = 1200
const INK = '#F2EFE9'
const BG = '#0B0C0E'
const HOT = '#FF5A1F'
const MONO = '"JetBrains Mono Variable", "Heebo Variable", monospace'
const FACE_TOP = 226 // y of the face crop inside the portrait
const WIDE = '"Archivo Variable", "Heebo Variable", sans-serif'
const BODY = '500 28px "Hanken Grotesk Variable", "Heebo Variable", sans-serif'
const T = content.screen
type Ctx = CanvasRenderingContext2D

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (n: number) => 1 - (1 - clamp(n)) ** 3

function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke() }
}
/** Hebrew app screens are drawn through a mirrored canvas; text, icons and gauges are turned back. */
let flipped = false
function upright(c: Ctx, x: number, w: number, draw: () => void) {
  c.save()
  if (flipped) { c.translate(2 * x + w, 0); c.scale(-1, 1) }
  draw()
  c.restore()
}
function text(c: Ctx, s: string, x: number, y: number, font: string, fill = INK, align: CanvasTextAlign = 'left') {
  c.font = font
  c.fillStyle = fill
  if (!flipped) {
    c.textAlign = align
    c.fillText(s, x, y)
    return
  }
  c.direction = 'rtl'
  c.textAlign = align === 'left' ? 'right' : align === 'right' ? 'left' : align
  upright(c, x, 0, () => c.fillText(s, x, y))
}

const portrait = new Image()
portrait.src = '/portrait.webp'
const loaded = () => portrait.complete && portrait.naturalWidth > 0

/** The stacked-layers mark, also used as the favicon. */
function mark(c: Ctx, cx: number, cy: number, size: number, spread: number) {
  c.lineWidth = size * 0.09
  c.lineJoin = 'round'
  for (let i = 2; i >= 0; i--) {
    const y = cy + (i - 1) * size * 0.42 * spread
    c.beginPath()
    c.moveTo(cx, y - size * 0.5)
    c.lineTo(cx + size, y)
    c.lineTo(cx, y + size * 0.5)
    c.lineTo(cx - size, y)
    c.closePath()
    c.fillStyle = BG
    c.fill()
    c.strokeStyle = i === 0 ? HOT : INK
    c.stroke()
  }
}

function home(c: Ctx, boot: number) {
  const open = ease((boot - 0.55) / 0.45)
  if (open < 1 || !loaded()) mark(c, 280, 540, 92, ease(boot / 0.5))
  if (boot < 0.7) {
    box(c, 180, 760, 200, 6, 3, '#2a2c30')
    box(c, 180, 760, Math.max(6, 200 * clamp(boot / 0.6)), 6, 3, INK)
  }
  if (loaded() && open > 0) {
    const zoom = 1.08 - open * 0.08
    c.globalAlpha = open
    c.drawImage(portrait, 280 - 280 * zoom, 600 - 600 * zoom, SCREEN_W * zoom, SCREEN_H * zoom)
    c.globalAlpha = 1
  }
}

function wireframe(c: Ctx, k: number) {
  const parts: [string, number, number, number, number, number, string?][] = [
    ['<Header>', 40, 110, 480, 90, 22],
    ['<Image>', 40, 226, 480, 330, 34, HOT],
    ['<Card>', 40, 582, 228, 220, 30],
    ['<Card>', 292, 582, 228, 220, 30],
    ['<List>', 40, 828, 480, 170, 30],
    ['<TabBar>', 40, 1040, 480, 100, 50],
  ]
  parts.forEach(([name, x, y, w, h, r, hot], i) => {
    const p = ease(k * 2.4 - i * 0.26)
    const from = i % 2 ? 90 : -90
    c.globalAlpha = 0.25 + p * 0.75
    const dx = from * (1 - p)
    box(c, x + dx, y, w, h, r, p > 0.6 ? (hot ?? '#1d1f23') : undefined, hot ?? '#55585e')
    if (hot && loaded()) {
      // the image component finishes loading: crop of the portrait around the face
      c.save()
      c.globalAlpha = ease(k * 2 - 0.7)
      c.beginPath()
      c.roundRect(x + dx, y, w, h, r)
      c.clip()
      c.drawImage(portrait, x + dx - 40, y - FACE_TOP, SCREEN_W, SCREEN_H)
      c.restore()
    }
    text(c, name, x + dx + 24, y + 44, `500 26px ${MONO}`, hot && p > 0.6 && k < 0.5 ? BG : INK)
  })
  c.globalAlpha = 1
}

function app(c: Ctx, k: number) {
  c.save()
  c.translate(0, -k * 420)
  text(c, T.today, 44, 190, `800 72px ${WIDE}`)
  // activity ring
  box(c, 40, 236, 480, 420, 44, '#17191c')
  c.lineCap = 'round'
  const ring = (r: number, w: number, to: number, col: string) => {
    c.lineWidth = w
    c.strokeStyle = '#26292e'
    c.beginPath(); c.arc(280, 446, r, 0, Math.PI * 2); c.stroke()
    c.strokeStyle = col
    c.beginPath(); c.arc(280, 446, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * to); c.stroke()
  }
  upright(c, 0, SCREEN_W, () => {
    ring(150, 36, 0.35 + k * 0.45, HOT)
    ring(100, 30, 0.25 + k * 0.4, INK)
  })
  c.lineCap = 'butt'
  text(c, T.move, 280, 458, `700 34px ${WIDE}`, INK, 'center')
  // week bars
  box(c, 40, 684, 480, 250, 44, '#17191c')
  ;[0.4, 0.7, 0.5, 0.9, 0.6, 0.8, 0.3].forEach((v, i) => {
    const h = 170 * v * ease(0.5 + k * 2 - i * 0.12)
    box(c, 78 + i * 60, 894 - h, 36, h, 12, i === 3 ? HOT : '#4a4d53')
  })
  text(c, T.events, 44, 1030, `800 56px ${WIDE}`)
  ;T.eventNames.forEach((s, i) => {
    const y = 1070 + i * 170
    box(c, 40, y, 480, 146, 38, i ? '#17191c' : INK)
    box(c, 64, y + 24, 98, 98, 26, i ? '#2c2f34' : HOT)
    c.strokeStyle = i ? INK : BG
    c.lineWidth = 7
    c.beginPath()
    if (i === 0) { c.moveTo(88, y + 92); c.lineTo(108, y + 60); c.lineTo(122, y + 78); c.lineTo(140, y + 50) }
    if (i === 1) c.arc(113, y + 73, 24, 0, Math.PI * 2)
    if (i === 2) { c.arc(98, y + 80, 15, 0, Math.PI * 2); c.moveTo(145, y + 80); c.arc(130, y + 80, 15, 0, Math.PI * 2) }
    c.stroke()
    text(c, s, 188, y + 68, `700 32px ${WIDE}`, i ? INK : BG)
    box(c, 188, y + 90, 150, 12, 6, i ? '#3a3d43' : '#c9c5bd')
  })
  c.restore()
  const g = c.createLinearGradient(0, 0, 0, 110)
  g.addColorStop(0, BG)
  g.addColorStop(1, 'rgba(11,12,14,0)')
  c.fillStyle = g
  c.fillRect(0, 0, SCREEN_W, 110)
}

const icon = new Image()
icon.src = '/wacue.png'

/** WaCue at work: voice message, transcript, three suggestions, one lands in the message box. */
function chat(c: Ctx, k: number) {
  const GREEN = '#25c26e'
  const step = (from: number, len = 0.14) => ease((k - from) / len)
  const body = (s: string, x: number, y: number, fill = INK) => text(c, s, x, y, BODY, fill)
  // header
  box(c, 40, 100, 76, 76, 38, '#2c2f34')
  text(c, T.contactInitial, 78, 151, `800 36px ${WIDE}`, INK, 'center')
  text(c, T.contactName, 136, 150, `700 36px ${WIDE}`)
  if (icon.complete && icon.naturalWidth) upright(c, 448, 72, () => c.drawImage(icon, 448, 102, 72, 72))
  // voice message, with its transcript opening underneath
  const open = step(0.08)
  box(c, 40, 220, 430, 112 + open * 158, 34, '#1d1f23')
  c.fillStyle = INK
  upright(c, 72, 34, () => { c.beginPath(); c.moveTo(72, 254); c.lineTo(72, 298); c.lineTo(106, 276); c.closePath(); c.fill() })
  for (let i = 0; i < 26; i++) {
    const h = 12 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 44
    box(c, 130 + i * 12, 276 - h / 2, 6, h, 3, i / 26 < k * 4 ? GREEN : '#55585e')
  }
  c.globalAlpha = open
  c.fillStyle = '#33363c'
  c.fillRect(68, 334, 374, 2)
  ;T.voice.forEach((s, i) => body(s, 68, 378 + i * 40))
  c.globalAlpha = 1
  // suggestions
  const picked = step(0.74, 0.1)
  c.globalAlpha = step(0.3)
  text(c, T.suggested, 44, 568, `500 24px ${MONO}`, GREEN)
  ;T.replies.forEach((lines, i) => {
    const p = step(0.34 + i * 0.09)
    const on = i === 1 ? picked : 0
    c.globalAlpha = p * (i === 1 ? 1 : 1 - picked * 0.6)
    const y = 596 + i * 138 + (1 - p) * 40
    box(c, 40, y, 480, 118, 30, on > 0.5 ? '#12412a' : '#17191c', on > 0.5 ? GREEN : '#3a3d43')
    lines.forEach((s, n) => body(s, 70, y + 50 + n * 38))
  })
  c.globalAlpha = 1
  // message box: the reply waits there, the person presses send
  const typed = step(0.82, 0.14)
  box(c, 40, 1038, 390, 112, 34, '#1d1f23')
  if (typed > 0) {
    c.globalAlpha = typed
    body(T.replies[1][0], 66, 1086)
    body(T.replies[1][1], 66, 1124)
    c.globalAlpha = 1
  } else body(T.message, 66, 1104, '#8b8d92')
  box(c, 448, 1058, 72, 72, 36, typed > 0.5 ? GREEN : '#33363c')
  c.fillStyle = typed > 0.5 ? BG : INK
  c.beginPath(); c.moveTo(472, 1074); c.lineTo(504, 1094); c.lineTo(472, 1114); c.closePath(); c.fill()
}

const klilIcon = new Image()
klilIcon.src = '/klil.webp'

/** Klil at work: memory is full, two idle apps get ticked and closed, the gauge drops. */
function memory(c: Ctx, k: number) {
  const TEAL = '#2cc5b0'
  const WARN = '#f2963c'
  const step = (from: number, len = 0.12) => ease((k - from) / len)
  const body = (s: string, x: number, y: number, fill = INK, align: CanvasTextAlign = 'left') =>
    text(c, s, x, y, BODY, fill, align)
  const pressed = step(0.55, 0.08)
  const freed = step(0.62, 0.3)
  if (klilIcon.complete && klilIcon.naturalWidth) upright(c, 36, 84, () => c.drawImage(klilIcon, 36, 96, 84, 84))
  text(c, content.klil.name, 136, 152, `700 40px ${WIDE}`)
  // gauge
  const used = 7.4 - 2.9 * freed
  const col = freed > 0.5 ? TEAL : WARN
  const from = Math.PI * 0.8
  const sweep = Math.PI * 1.4
  upright(c, 0, SCREEN_W, () => {
    c.lineCap = 'round'
    c.lineWidth = 34
    c.strokeStyle = '#26292e'
    c.beginPath(); c.arc(280, 402, 164, from, from + sweep); c.stroke()
    c.strokeStyle = col
    c.beginPath(); c.arc(280, 402, 164, from, from + sweep * (used / 8) * step(0, 0.2)); c.stroke()
  })
  text(c, used.toFixed(1), 280, 424, `800 92px ${WIDE}`, INK, 'center')
  body(T.ofTotal, 280, 472, '#a9abb0', 'center')
  text(c, freed > 0.5 ? T.light : T.pressure, 280, 566, `500 26px ${MONO}`, col, 'center')
  // apps; the ticked ones fade out when their memory is released
  ;([['3.1GB'], ['2.4GB', 0.3], ['0.9GB'], ['0.5GB', 0.4]] as [string, number?][]).forEach(([size, at], i) => {
    const y = 612 + i * 100
    const on = at ? step(at, 0.08) : 0
    c.globalAlpha = at ? 1 - freed * 0.72 : 1
    box(c, 40, y, 480, 86, 26, '#17191c', on > 0.5 ? TEAL : undefined)
    box(c, 62, y + 24, 38, 38, 11, on > 0.5 ? TEAL : '#33363c')
    if (on > 0.5) {
      c.strokeStyle = BG
      c.lineWidth = 6
      upright(c, 62, 38, () => { c.beginPath(); c.moveTo(71, y + 44); c.lineTo(79, y + 52); c.lineTo(92, y + 35); c.stroke() })
    }
    body(T.apps[i], 124, y + 53)
    body(at && freed > 0.5 ? T.closed : size, 496, y + 53, '#a9abb0', 'right')
  })
  c.globalAlpha = 1
  box(c, 40, 1042, 480, 104, 34, pressed > 0.5 ? TEAL : INK)
  text(c, freed > 0.95 ? T.freed : T.free, 280, 1107, `700 34px ${WIDE}`, BG, 'center')
}

function hello(c: Ctx, p: number) {
  c.fillStyle = HOT
  c.fillRect(0, 0, SCREEN_W, SCREEN_H)
  const y = 60 * (1 - ease(p))
  text(c, T.hello[0], 44, 560 + y, `800 128px ${WIDE}`, BG)
  text(c, T.hello[1], 44, 690 + y, `800 128px ${WIDE}`, BG)
  c.fillStyle = BG
  c.fillRect(48, 760, 464 * ease(p), 10)
}

const VIEWS = [
  (c: Ctx, _: Rig, boot: number) => home(c, boot),
  (c: Ctx, r: Rig) => wireframe(c, r.build),
  (c: Ctx, r: Rig) => app(c, r.app),
  (c: Ctx, r: Rig) => chat(c, r.chat),
  (c: Ctx, r: Rig) => memory(c, r.free),
  (c: Ctx, r: Rig) => hello(c, r.power),
]

let last = ''
/** Returns true when the canvas changed and the texture needs uploading. */
export function drawScreen(c: Ctx, r: Rig, boot: number) {
  const key = [r.screen, r.build, r.app, r.chat, r.free, r.power, boot, +loaded(), +icon.complete, +klilIcon.complete].map((n) => n.toFixed(3)).join()
  if (key === last) return false
  last = key
  const i = Math.min(VIEWS.length - 1, Math.floor(r.screen))
  const mix = r.screen - i
  c.globalAlpha = 1
  c.fillStyle = BG
  c.fillRect(0, 0, SCREEN_W, SCREEN_H)
  const layer = (n: number, alpha: number, shift: number) => {
    if (alpha <= 0 || n >= VIEWS.length) return
    // Each view paints opaque, so a view slides over the previous one like native navigation.
    c.save()
    c.beginPath()
    c.rect(shift, 0, SCREEN_W, SCREEN_H)
    c.clip()
    c.translate(shift, 0)
    c.fillStyle = BG
    c.fillRect(0, 0, SCREEN_W, SCREEN_H)
    flipped = he && n > 1 // the portrait and the code-like wireframe stay as they are
    if (flipped) { c.translate(SCREEN_W, 0); c.scale(-1, 1) }
    VIEWS[n](c, r, boot)
    flipped = false
    c.restore()
  }
  layer(i, 1, 0)
  layer(i + 1, mix, SCREEN_W * (1 - mix) * SIDE)
  // punch-hole camera
  c.fillStyle = '#000'
  c.beginPath()
  c.arc(280, 52, 17, 0, Math.PI * 2)
  c.fill()
  // backlight
  c.fillStyle = `rgba(0,0,0,${1 - r.power})`
  c.fillRect(0, 0, SCREEN_W, SCREEN_H)
  return true
}
