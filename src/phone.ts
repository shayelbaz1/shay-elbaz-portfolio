import * as THREE from 'three'
import { content } from './content'
import { SIDE } from './lang'
import { drawScreen, SCREEN_H, SCREEN_W } from './screen'
import { CHIP_Y, type Rig } from './timeline'

/** The phone, built entirely from procedural geometry and canvas textures. Units: phone height = 3.1. */
export const W = 1.5
export const H = 3.1
const R = 0.23
const HOT = new THREE.Color('#FF5A1F')
const MONO = '"JetBrains Mono Variable", monospace'
const WIDE = '"Archivo Variable", sans-serif'

// ---------- geometry ----------
function roundedRect<T extends THREE.Path>(p: T, w: number, h: number, r: number, cx = 0, cy = 0) {
  const x = cx - w / 2
  const y = cy - h / 2
  p.moveTo(x + r, y)
  p.lineTo(x + w - r, y)
  p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  p.lineTo(x + w, y + h - r)
  p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  p.lineTo(x + r, y + h)
  p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  p.lineTo(x, y + r)
  p.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return p
}
const hole = (w: number, h: number, r: number, cx = 0, cy = 0) => roundedRect(new THREE.Path(), w, h, r, cx, cy)

/** Extruded shape centred on z=0 with a small bevel that stays inside the outline. */
function slab(shape: THREE.Shape, depth: number, bevel = 0.008) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20,
  })
  g.translate(0, 0, -(depth - bevel * 2) / 2)
  return g
}
const plate = (w: number, h: number, r: number, depth: number, bevel?: number) => slab(roundedRect(new THREE.Shape(), w, h, r), depth, bevel)

/** Flat rounded face with 0..1 UVs, for textures. */
function face(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(roundedRect(new THREE.Shape(), w, h, r), 20)
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  return g
}

/** Ribbon along a polyline with mitred corners. uv.x = distance 0..1, uv.y = across. */
function ribbon(pts: [number, number][], width: number) {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const len = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const normal = (a: [number, number], b: [number, number]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
  }
  pts.forEach((p, i) => {
    const a = normal(pts[Math.max(0, i - 1)], pts[Math.max(1, i)])
    const b = normal(pts[Math.min(pts.length - 2, i)], pts[Math.min(pts.length - 1, i + 1)])
    let mx = a[0] + b[0]
    let my = a[1] + b[1]
    const m = Math.hypot(mx, my)
    mx /= m
    my /= m
    const s = width / 2 / (mx * a[0] + my * a[1])
    pos.push(p[0] + mx * s, p[1] + my * s, 0, p[0] - mx * s, p[1] - my * s, 0)
    const u = len[i] / len[len.length - 1]
    uv.push(u, 1, u, 0)
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

// ---------- textures ----------
type Ctx = CanvasRenderingContext2D
/** Canvas texture that can repaint itself once web fonts are available. */
function paint(w: number, h: number, draw: (c: Ctx) => void, color = true) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const ctx = el.getContext('2d')!
  const tex = new THREE.CanvasTexture(el)
  if (color) tex.colorSpace = THREE.SRGBColorSpace
  const redraw = () => {
    ctx.clearRect(0, 0, w, h)
    draw(ctx)
    tex.needsUpdate = true
  }
  redraw()
  return { tex, ctx, redraw }
}

/** Deterministic random, so the board looks the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

const TRACE: [number, number][] = [
  [0, CHIP_Y[0]], [0, 0.6], [0.34, 0.42], [0.34, 0.3], [0, 0.18], [0, CHIP_Y[1]],
  [0, -0.36], [-0.34, -0.5], [-0.34, -0.62], [0, -0.76], [0, CHIP_Y[2]],
]

function drawBoard(c: Ctx) {
  const rnd = seeded(77)
  const [w, h] = [1024, 2160]
  c.fillStyle = '#101417'
  c.fillRect(0, 0, w, h)
  // copper routing: bundles of parallel lines with 45 degree bends
  for (let i = 0; i < 46; i++) {
    let x = rnd() * w
    let y = rnd() * h
    const lines = 2 + Math.floor(rnd() * 6)
    const gap = 9
    const segs: [number, number][] = [[x, y]]
    let dir = Math.floor(rnd() * 4) * 2
    for (let s = 0; s < 4; s++) {
      const l = 60 + rnd() * 260
      const a = (dir * Math.PI) / 4
      x += Math.cos(a) * l
      y += Math.sin(a) * l
      segs.push([x, y])
      dir += rnd() > 0.5 ? 1 : -1
    }
    c.lineWidth = 3
    for (let l = 0; l < lines; l++) {
      c.strokeStyle = l % 3 ? '#26302f' : '#3b3128'
      c.beginPath()
      segs.forEach(([sx, sy], n) => (n ? c.lineTo(sx + l * gap, sy + l * gap) : c.moveTo(sx + l * gap, sy + l * gap)))
      c.stroke()
    }
  }
  for (let i = 0; i < 520; i++) {
    const x = rnd() * w
    const y = rnd() * h
    c.fillStyle = '#8a6a3c'
    c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill()
    c.fillStyle = '#0a0c0e'
    c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill()
  }
  // gold edge pads
  c.fillStyle = '#b08a4e'
  for (let i = 0; i < 30; i++) c.fillRect(250 + i * 18, h - 60, 10, 34)
  c.fillStyle = '#8d9190'
  c.font = `500 24px ${MONO}`
  c.fillText('SE-01 / MAIN LOGIC', 90, 70)
}

function drawChip(c: Ctx, i: number) {
  const [w, h] = [1024, 640]
  const job = content.jobs[i]
  c.fillStyle = '#000'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fff'
  let size = 150
  do c.font = `800 ${size}px ${WIDE}`
  while (c.measureText(job.company).width > w - 170 && (size -= 4))
  c.fillText(job.company, 84, 330)
  c.font = `500 52px ${MONO}`
  c.fillText(job.years, 88, 430)
  c.beginPath(); c.arc(110, 110, 20, 0, 7); c.fill()
  c.fillRect(88, 520, 848, 4)
}

// ---------- assembly ----------
export function createPhone() {
  const redraws: (() => void)[] = []
  const textures: THREE.Texture[] = []
  const tex = (...a: Parameters<typeof paint>) => {
    const p = paint(...a)
    redraws.push(p.redraw)
    textures.push(p.tex)
    return p.tex
  }
  const std = (color: string, metalness: number, roughness: number, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    Object.keys(extra).some((k) => k.startsWith('clearcoat'))
      ? new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...extra })
      : new THREE.MeshStandardMaterial({ color, metalness, roughness, ...(extra as THREE.MeshStandardMaterialParameters) })
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(g, m)
    mesh.position.set(x, y, z)
    const solid = !m.transparent
    mesh.castShadow = solid
    mesh.receiveShadow = solid
    parent.add(mesh)
    return mesh
  }
  const cyl = (r: number, d: number, seg = 40) => new THREE.CylinderGeometry(r, r, d, seg).rotateX(Math.PI / 2)

  const brushed = tex(512, 512, (c) => {
    const rnd = seeded(5)
    c.fillStyle = '#999'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 1500; i++) {
      const g = 110 + rnd() * 90
      c.fillStyle = `rgba(${g},${g},${g},.35)`
      c.fillRect(rnd() * 512 - 100, rnd() * 512, 120 + rnd() * 300, 1)
    }
  }, false)
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping

  const metal = std('#b9b6b0', 1, 0.5, { roughnessMap: brushed })
  const darkMetal = std('#55575b', 1, 0.6, { roughnessMap: brushed })
  const black = std('#08090a', 0.2, 0.35)
  const gold = std('#c79a55', 1, 0.35)

  // -- glass + display
  const display = new THREE.Group()
  add(display, plate(W - 0.05, H - 0.05, R - 0.02, 0.035), std('#050506', 0.3, 0.25))
  const screenCanvas = document.createElement('canvas')
  screenCanvas.width = SCREEN_W
  screenCanvas.height = SCREEN_H
  const screenCtx = screenCanvas.getContext('2d')!
  const screenTex = new THREE.CanvasTexture(screenCanvas)
  screenTex.colorSpace = THREE.SRGBColorSpace
  textures.push(screenTex)
  const screen = add(display, face(W - 0.12, H - 0.12, R - 0.05), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), 0, 0, 0.019)
  screen.castShadow = false
  // flex cable on the back
  add(display, plate(0.4, 0.5, 0.03, 0.01, 0.002), std('#7a4a1c', 0.6, 0.5), 0.2, -0.9, -0.026)

  const glass = new THREE.Group()
  const clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, roughness: 0.02, metalness: 0, clearcoat: 1, depthWrite: false })
  add(glass, plate(W - 0.02, H - 0.02, R - 0.01, 0.018, 0.006), clear)
  const rim = roundedRect(new THREE.Shape(), W - 0.02, H - 0.02, R - 0.01)
  rim.holes.push(hole(W - 0.036, H - 0.036, R - 0.018))
  const rimMat = new THREE.MeshBasicMaterial({ color: '#cfd6dc', transparent: true, opacity: 0.5, depthWrite: false })
  add(glass, new THREE.ShapeGeometry(rim, 20), rimMat, 0, 0, 0.01)

  // -- frame
  const frame = new THREE.Group()
  const ring = roundedRect(new THREE.Shape(), W, H, R)
  ring.holes.push(hole(W - 0.09, H - 0.09, R - 0.045))
  add(frame, slab(ring, 0.18, 0.022), metal)
  const mid = roundedRect(new THREE.Shape(), W - 0.08, H - 0.08, R - 0.04)
  mid.holes.push(hole(0.72, 1.5, 0.08, 0.16, -0.38), hole(0.46, 0.5, 0.1, -0.34, 1.06), hole(0.3, 0.14, 0.05, 0.3, 1.2), hole(0.16, 0.9, 0.05, -0.5, -0.4))
  add(frame, slab(mid, 0.025, 0.004), darkMetal, 0, 0, -0.03)
  for (const [y, h] of [[0.72, 0.34], [0.26, 0.34]]) add(frame, plate(0.03, h, 0.012, 0.07, 0.006), metal, -W / 2 - 0.006, y, 0)
  add(frame, plate(0.03, 0.46, 0.012, 0.07, 0.006), metal, W / 2 + 0.006, 0.5, 0)
  for (const [x, y] of [[0, 1.28], [0, -1.28]]) add(frame, new THREE.BoxGeometry(W + 0.004, 0.022, 0.15), std('#3b3c3e', 0, 0.7), x, y).scale.x = 1.0005
  const posts: [number, number][] = [[-0.6, 1.38], [0.6, 1.38], [-0.62, 0.4], [0.62, 0.4], [-0.62, -0.75], [0.62, -0.75], [-0.6, -1.36], [0.6, -1.36]]
  posts.forEach(([x, y]) => add(frame, cyl(0.04, 0.06), gold, x, y, 0))

  // -- logic board
  const board = new THREE.Group()
  const [bw, bh] = [W - 0.14, H - 0.14]
  const outline = roundedRect(new THREE.Shape(), bw, bh, R - 0.07)
  outline.holes.push(hole(0.12, 0.34, 0.05, -0.56, 0.02), hole(0.1, 0.24, 0.04, 0.58, -0.28))
  posts.forEach(([x, y]) => outline.holes.push(hole(0.07, 0.07, 0.034, x * 0.97, y * 0.98)))
  const boardTex = tex(1024, 2160, drawBoard)
  boardTex.repeat.set(1 / bw, 1 / bh)
  boardTex.offset.set(0.5, 0.5)
  add(board, slab(outline, 0.03, 0.003), std('#ffffff', 0.35, 0.55, { map: boardTex }))

  // three job chips
  const chipSize: [number, number][] = [[0.78, 0.5], [0.74, 0.47], [0.66, 0.42]]
  const glowTex = tex(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.45, 'rgba(255,255,255,.35)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  const chips = CHIP_Y.map((y, i) => {
    const [w, h] = chipSize[i]
    const glow = new THREE.MeshBasicMaterial({ map: glowTex, color: HOT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    add(board, new THREE.PlaneGeometry(w * 1.75, h * 1.95), glow, 0, y, 0.0185)
    add(board, plate(w + 0.07, h + 0.07, 0.03, 0.02, 0.004), std('#1a1f22', 0.3, 0.6), 0, y, 0.024)
    add(board, plate(w, h, 0.025, 0.05, 0.008), std('#17181b', 0.55, 0.42), 0, y, 0.055)
    const label = new THREE.MeshBasicMaterial({ map: tex(1024, 640, (c) => drawChip(c, i)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    add(board, new THREE.PlaneGeometry(w * 0.96, h * 0.96), label, 0, y, 0.0808)
    return { glow, label }
  })

  // surface-mount parts, kept clear of chips and the main trace
  const rnd = seeded(2024)
  const spots: { x: number; y: number; w: number; h: number; d: number; c: THREE.Color }[] = []
  const palette = ['#2a2d30', '#8b7a5c', '#6c6f73', '#3b2f25', '#191b1d'].map((c) => new THREE.Color(c))
  for (let tries = 0; spots.length < 330 && tries < 6000; tries++) {
    const big = rnd() > 0.93
    const w = big ? 0.12 + rnd() * 0.08 : 0.022 + rnd() * 0.03
    const h = big ? 0.1 + rnd() * 0.08 : 0.016 + rnd() * 0.02
    const x = (rnd() - 0.5) * (bw - 0.2)
    const y = (rnd() - 0.5) * (bh - 0.3)
    const nearChip = CHIP_Y.some((cy, i) => Math.abs(y - cy) < chipSize[i][1] / 2 + 0.07 + h / 2 && Math.abs(x) < chipSize[i][0] / 2 + 0.07 + w / 2)
    const nearTrace = Math.abs(x) < 0.46 + w / 2 && !nearChip && TRACE.some(([tx, ty], i) => {
      if (!i) return false
      const [px, py] = TRACE[i - 1]
      const t = Math.min(1, Math.max(0, ((x - px) * (tx - px) + (y - py) * (ty - py)) / ((tx - px) ** 2 + (ty - py) ** 2)))
      return Math.hypot(x - px - t * (tx - px), y - py - t * (ty - py)) < 0.1 + w / 2
    })
    const inSlot = (Math.abs(x + 0.56) < 0.1 + w / 2 && Math.abs(y - 0.02) < 0.2 + h / 2) || (Math.abs(x - 0.58) < 0.08 + w / 2 && Math.abs(y + 0.28) < 0.15 + h / 2)
    if (nearChip || nearTrace || inSlot || spots.some((s) => Math.abs(s.x - x) < (s.w + w) / 2 + 0.008 && Math.abs(s.y - y) < (s.h + h) / 2 + 0.008)) continue
    spots.push({ x, y, w, h, d: big ? 0.035 : 0.014 + rnd() * 0.016, c: palette[big ? 0 : Math.floor(rnd() * palette.length)] })
  }
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#ffffff', 0.55, 0.45), spots.length)
  const m4 = new THREE.Matrix4()
  spots.forEach((s, i) => {
    parts.setMatrixAt(i, m4.makeScale(s.w, s.h, s.d).setPosition(s.x, s.y, 0.015 + s.d / 2))
    parts.setColorAt(i, s.c)
  })
  parts.castShadow = parts.receiveShadow = true
  board.add(parts)

  // glowing traces: a bright core plus a soft halo in one shader, instead of full-screen bloom
  const traceMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uP: { value: 0 }, uOn: { value: 0 }, uColor: { value: HOT }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 vUv; uniform float uP, uOn, uTime; uniform vec3 uColor;
      void main(){
        float d = abs(vUv.y - .5) * 2.;
        float core = smoothstep(.16, .08, d);
        float halo = pow(max(0., 1. - d), 3.);
        float lit = smoothstep(uP + .004, uP - .004, vUv.x);
        float head = exp(-pow((vUv.x - uP) * 26., 2.)) * step(.002, uP) * step(uP, .998);
        vec3 col = uColor * (core * (.10 + lit * 1.0) + halo * (lit * .42 + head * 1.6)) + vec3(1., .8, .6) * core * head * 1.5;
        gl_FragColor = vec4(col * uOn, 1.);
        #include <colorspace_fragment>
      }`,
  })
  for (const dx of [-0.045, 0, 0.045]) add(board, ribbon(TRACE.map(([x, y]) => [x + dx, y]), 0.13), traceMat, 0, 0, 0.0225)
  const pulse = new THREE.PointLight(HOT, 0, 1.6, 2)
  board.add(pulse)
  const path = new THREE.CurvePath<THREE.Vector3>()
  TRACE.slice(1).forEach((p, i) => path.add(new THREE.LineCurve3(new THREE.Vector3(...TRACE[i], 0.075), new THREE.Vector3(...p, 0.075))))

  // -- battery + modules
  const power = new THREE.Group()
  const batteryTex = tex(512, 1080, (c) => {
    c.fillStyle = '#1b1c1f'
    c.fillRect(0, 0, 512, 1080)
    c.strokeStyle = '#3a3c40'
    c.lineWidth = 3
    c.strokeRect(34, 34, 444, 1012)
    c.fillStyle = '#d8d5cf'
    c.save()
    c.translate(330, 960)
    c.rotate(-Math.PI / 2)
    c.font = `800 118px ${WIDE}`
    c.fillText('Shay Elbaz', 0, 0)
    c.font = `400 34px ${MONO}`
    c.fillStyle = '#8d9190'
    c.fillText('Engineering cell / 3.85 V', 4, 74)
    c.restore()
    c.fillStyle = '#FF5A1F'
    c.fillRect(34, 34, 444, 26)
  })
  add(power, plate(0.72, 1.5, 0.06, 0.09, 0.02), std('#1b1c1f', 0.2, 0.55), 0.16, -0.38, 0)
  add(power, face(0.69, 1.47, 0.05), std('#ffffff', 0.2, 0.5, { map: batteryTex }), 0.16, -0.38, 0.0456)
  add(power, plate(0.22, 0.09, 0.02, 0.012, 0.002), std('#FF5A1F', 0, 0.6), 0.16, -1.17, 0.02)
  // camera pair
  for (const y of [1.2, 0.86]) {
    add(power, plate(0.31, 0.31, 0.05, 0.08, 0.01), darkMetal, -0.34, y, 0)
    add(power, cyl(0.125, 0.05), black, -0.34, y, 0.055)
    add(power, new THREE.TorusGeometry(0.122, 0.009, 12, 48), metal, -0.34, y, 0.08)
    add(power, cyl(0.075, 0.012), std('#0b1424', 0.4, 0.05, { clearcoat: 1 }), -0.34, y, 0.083)
  }
  add(power, plate(0.42, 0.13, 0.03, 0.06, 0.01), metal, 0.3, 1.2, 0) // earpiece
  add(power, plate(0.46, 0.34, 0.04, 0.05, 0.01), std('#23272a', 0.4, 0.5), 0.3, 0.78, 0) // sensor module
  add(power, plate(0.2, 0.2, 0.03, 0.03, 0.006), metal, 0.3, 0.78, 0.035)
  add(power, plate(0.17, 0.88, 0.04, 0.06, 0.01), darkMetal, -0.5, -0.4, 0) // haptics
  for (let i = 0; i < 5; i++) add(power, cyl(0.022, 0.01, 20), gold, -0.5, -0.4 + (i - 2) * 0.16, 0.034)
  add(power, plate(0.4, 0.14, 0.04, 0.06, 0.01), black, -0.38, -1.34, 0) // speaker
  add(power, plate(0.4, 0.14, 0.04, 0.06, 0.01), black, 0.38, -1.34, 0)
  add(power, plate(0.2, 0.12, 0.05, 0.07, 0.01), metal, 0, -1.4, 0) // port

  // -- back cover
  const back = new THREE.Group()
  add(back, plate(W - 0.03, H - 0.03, R - 0.015, 0.03, 0.01), std('#1b1c1f', 0.3, 0.42, { clearcoat: 0.6, clearcoatRoughness: 0.35 }))
  for (let i = 0; i < 9; i++) add(back, new THREE.TorusGeometry(0.24 + i * 0.026, 0.009, 8, 90), std('#b8693a', 1, 0.32), 0, -0.2, 0.018)
  add(back, plate(0.46, 0.84, 0.15, 0.05, 0.015), std('#232529', 0.5, 0.35), -0.4, 1.03, -0.03)
  for (const y of [1.21, 0.85]) {
    add(back, cyl(0.15, 0.05), metal, -0.4, y, -0.065)
    add(back, cyl(0.115, 0.054), std('#06090f', 0.3, 0.05, { clearcoat: 1 }), -0.4, y, -0.067)
  }

  // -- screws floating between the layers
  const screws = new THREE.Group()
  posts.forEach(([x, y]) => {
    const s = new THREE.Group()
    add(s, cyl(0.034, 0.018, 24), metal, 0, 0, 0.03)
    add(s, cyl(0.016, 0.06, 16), metal)
    s.position.set(x, y, 0)
    screws.add(s)
  })

  const group = new THREE.Group()
  group.add(glass, display, board, screws, frame, power, back)

  // assembled z, exploded offset, which highlight they follow
  const stack: { obj: THREE.Group; z: number; spread: number; layer: number }[] = [
    { obj: glass, z: 0.086, spread: 1.95, layer: 0 },
    { obj: display, z: 0.062, spread: 1.52, layer: 0 },
    { obj: board, z: -0.055, spread: 0.62, layer: 1 },
    { obj: screws, z: 0.0, spread: 0.12, layer: 2 },
    { obj: frame, z: 0, spread: -0.4, layer: 2 },
    { obj: power, z: -0.035, spread: -1.35, layer: 3 },
    { obj: back, z: -0.082, spread: -2.15, layer: 3 },
  ]
  const layerMaterials = stack.map(({ obj }) => {
    const set = new Set<THREE.MeshStandardMaterial>()
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh && (mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        // Own copy per layer, so dimming one layer does not touch its neighbours.
        const src = mesh.material as THREE.MeshStandardMaterial
        src.userData.copies ??= new Map()
        if (!src.userData.copies.has(obj)) {
          const copies = src.userData.copies
          src.userData.copies = undefined
          const copy = src.clone()
          src.userData.copies = copies
          copy.userData = { base: src.color.clone() }
          copies.set(obj, copy)
        }
        mesh.material = src.userData.copies.get(obj)
        set.add(mesh.material as THREE.MeshStandardMaterial)
      }
    })
    return [...set]
  })

  function update(r: Rig, boot: number, time: number) {
    const lights = [r.l0, r.l1, r.l2, r.l3]
    const peak = Math.max(...lights)
    stack.forEach(({ obj, z, spread, layer }, i) => {
      const on = lights[layer]
      const lift = on * r.explode * r.dim * (1 - r.away)
      const drift = Math.sin(time * 0.5 + i * 1.3) * 0.05 * r.explode * r.idle
      obj.position.set(-0.3 * lift * SIDE, -0.5 * lift, z + spread * r.explode + drift)
      if (layer === 0) {
        obj.position.x -= r.away * 4.5 * SIDE
        obj.position.z += r.away * 1.5
      }
      const level = 1 - r.dim * 0.5 * Math.max(0, peak - on)
      for (const m of layerMaterials[i]) {
        m.envMapIntensity = level * (1 + 1.6 * lift)
        m.color.copy(m.userData.base).multiplyScalar(level)
      }
    })
    display.visible = glass.visible = r.away < 0.98
    screws.visible = board.visible = power.visible = r.explode > 0.004
    rimMat.opacity = 0.5 * Math.min(1, r.explode * 2)
    chips.forEach(({ glow, label }, i) => {
      const c = [r.c0, r.c1, r.c2][i] * r.away
      glow.opacity = c * 0.85
      label.color.setRGB(0.28, 0.28, 0.27).lerp(new THREE.Color('#F2EFE9'), c)
    })
    traceMat.uniforms.uP.value = r.trace
    traceMat.uniforms.uOn.value = 0.25 + r.away * 0.75
    const moving = r.trace > 0.001 && r.trace < 0.999 ? 1 : 0
    // stays below the chip tops and fades out there, so it never leaves a hot spot on them
    pulse.intensity = moving * r.away * 0.9 * Math.sin(((r.trace * 2) % 1) * Math.PI)
    if (moving) pulse.position.copy(path.getPointAt(r.trace))
    if (drawScreen(screenCtx, r, boot)) screenTex.needsUpdate = true
  }

  return {
    group,
    layers: [display, board, frame, power],
    update,
    redrawLabels: () => redraws.forEach((f) => f()),
    setAnisotropy: (n: number) => textures.forEach((t) => { t.anisotropy = n; t.needsUpdate = true }),
    dispose: () => {
      group.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
      })
      textures.forEach((t) => t.dispose())
    },
  }
}
