import { Canvas, useFrame } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { Mesh } from 'three'

// Content that moves for over 5 seconds needs a pause control (WCAG 2.2.2), so the turn ends first.
const SPIN_MS = 4000

function Shape({ colour, spinning }: { colour: string; spinning: boolean }) {
  const mesh = useRef<Mesh>(null)
  useFrame((_, delta) => {
    if (spinning && mesh.current) mesh.current.rotation.y += delta / 4
  })
  return (
    <mesh ref={mesh} rotation={[0.4, 0.4, 0]}>
      <icosahedronGeometry args={[1.6, 0]} />
      <meshStandardMaterial color={colour} flatShading />
    </mesh>
  )
}

export default function HeroScene() {
  const reduced = useReducedMotion()
  const host = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  // WebGL cannot read CSS variables, so resolve the brand token once mounted.
  const [colour] = useState(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim(),
  )

  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), SPIN_MS)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting))
    if (host.current) observer.observe(host.current)
    return () => observer.disconnect()
  }, [])

  const animate = visible && !reduced && !settled
  return (
    <div ref={host} className="size-full">
      {/* Draws on demand once settled, off screen, or when motion is reduced. */}
      <Canvas frameloop={animate ? 'always' : 'demand'} dpr={[1, 2]} camera={{ position: [0, 0, 5] }}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[3, 3, 4]} intensity={2} />
        <Shape colour={colour} spinning={animate} />
      </Canvas>
    </div>
  )
}
