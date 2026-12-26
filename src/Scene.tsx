import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { SIDE } from './lang'
import { createPhone, H, W } from './phone'
import { rig } from './timeline'

const lerp = THREE.MathUtils.lerp
const BOOT_SECONDS = 2.2

function Phone({ labels }: { labels: RefObject<HTMLDivElement | null> }) {
  const phone = useMemo(createPhone, [])
  const spin = useRef<THREE.Group>(null)
  const tilt = useRef({ x: 0, y: 0 })
  const boot = useRef(0)
  const v = useMemo(() => new THREE.Vector3(), [])
  const labelEls = useMemo(() => Array.from(labels.current?.children ?? []) as HTMLElement[], [labels])
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    phone.setAnisotropy(gl.capabilities.getMaxAnisotropy())
    // Canvas textures need the web fonts before their first real draw.
    document.fonts.ready.then(phone.redrawLabels)
    return phone.dispose
  }, [phone, gl])

  useFrame(({ camera, pointer, clock, size }, delta) => {
    const t = clock.elapsedTime
    const cam = camera as THREE.PerspectiveCamera
    boot.current = Math.min(1, boot.current + Math.min(delta, 0.05) / BOOT_SECONDS)
    const k = 1 - Math.exp(-delta * 5)
    tilt.current.x = lerp(tilt.current.x, pointer.x, k)
    tilt.current.y = lerp(tilt.current.y, pointer.y, k)

    const s = spin.current!
    s.rotation.set(
      rig.rx - tilt.current.y * 0.12 * rig.idle + Math.sin(t * 0.6) * 0.025 * rig.idle,
      rig.ry + tilt.current.x * 0.18 * rig.idle + Math.sin(t * 0.45) * 0.04 * rig.idle,
      rig.rz,
    )
    s.position.y = Math.sin(t * 0.8) * 0.035 * rig.idle
    phone.group.position.set(-rig.fx, -rig.fy, -rig.fz)
    phone.update(rig, boot.current, t)

    // Lens shift: places the focus point anywhere on screen without distorting the pose.
    // Text keeps its size on short phones, so the 3D object gives up the space instead.
    const portrait = size.width < 800 || size.width <= size.height
    const fit = portrait ? Math.max(1, 844 / size.height) : 1
    cam.position.set(0, 0, rig.dist * fit)
    cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[8] = -rig.sx
    cam.projectionMatrix.elements[9] = -rig.sy * fit
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()

    // HTML labels follow their layers.
    const strength = [rig.l0, rig.l1, rig.l2, rig.l3]
    const visible = rig.explode * rig.dim * (1 - rig.away)
    if (labels.current) labels.current.style.opacity = String(visible > 0.6 && rig.screen < 1.05 ? (visible - 0.6) / 0.4 : 0)
    if (visible > 0.6) {
      s.updateWorldMatrix(true, true)
      labelEls.forEach((el, i) => {
        v.set((W / 2) * SIDE, -H / 2 + 0.12, 0).applyMatrix4(phone.layers[i].matrixWorld).project(cam)
        el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)${SIDE < 0 ? ' translateX(-100%)' : ''}`
        el.style.setProperty('--on', strength[i].toFixed(3))
      })
    }
  })

  return (
    <group ref={spin}>
      <primitive object={phone.group} />
    </group>
  )
}

export default function Scene({ labels, onReady }: { labels: RefObject<HTMLDivElement | null>; onReady: () => void }) {
  const [dpr, setDpr] = useState(() => Math.min(2, window.devicePixelRatio))
  const shadows = useMemo(() => matchMedia('(min-width: 800px) and (pointer: fine)').matches, [])
  return (
    <Canvas
      dpr={dpr}
      shadows={shadows ? 'percentage' : false}
      camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0, 8] }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      eventSource={document.body}
      eventPrefix="client"
      onCreated={onReady}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.5))} flipflops={2} />
      <directionalLight position={[-3, 5, 7]} intensity={2} color="#fff4e8" castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-3.5, 3.5, 3.5, -3.5, 0.1, 20]} />
      </directionalLight>
      <directionalLight position={[5, 1, -4]} intensity={2.4} color="#dfe8ff" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#050506']} />
        <Lightformer form="rect" intensity={5} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[7, 1.1, 1]} />
        <Lightformer form="rect" intensity={7} position={[5, 0, -1]} rotation-y={-Math.PI / 2} scale={[7, 0.9, 1]} />
        <Lightformer form="rect" intensity={2.6} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[7, 3, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[2, -1, 7]} rotation-y={Math.PI} scale={[1.2, 7, 1]} />
        {/* seen only as a grazing reflection when the layers lie flat */}
        <Lightformer form="rect" intensity={2.4} position={[0, 2.6, -6]} scale={[9, 3.4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, -5, 2]} rotation-x={-Math.PI / 2} scale={[6, 1, 1]} />
      </Environment>
      <Phone labels={labels} />
    </Canvas>
  )
}
