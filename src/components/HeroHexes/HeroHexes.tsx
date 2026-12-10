import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { DataArrayTexture, Group } from 'three'

import { STAGE_CAMERA_Z, STAGE_VIEW_HEIGHT, useStageActivity } from '@/components/WebGLStage'
import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'
import { type HexField, loadImageArrayTexture } from '@/lib/hex'
import { mulberry32 } from '@/lib/random'

import { createHeroField, FRAME, HERO_HEXES, HERO_IMAGES, heroStates } from './heroLayout'

// The intro sweeps in from the bottom-right corner of the frame
const INTRO_ORIGIN = { x: FRAME.width, y: FRAME.height }
const INTRO_SPAN = Math.hypot(FRAME.width, FRAME.height)
// Direction hexes fly in from (world units, y up): down and to the right
const INTRO_FROM = { x: 1.6, y: -1.1 }

/**
 * Hexes closest to the bottom-right corner arrive first and the wave
 * travels to the top-left. Each one flies in from that corner while
 * coming forward out of the depth; the background follows the same wave,
 * from further back and slower. Tweens the instances' `motion` channel and
 * look, never their layout.
 */
function buildIntro(field: HexField) {
  const tl = gsap.timeline({ paused: true })

  field.instances.forEach((instance, i) => {
    const spec = HERO_HEXES[i]
    // 0 at the bottom-right corner, 1 at the top-left one
    const wave = Math.hypot(spec.x - INTRO_ORIGIN.x, spec.y - INTRO_ORIGIN.y) / INTRO_SPAN
    const isForeground = spec.image !== undefined && spec.z > -5

    if (isForeground) {
      const at = 0.1 + wave * 1.1
      tl.from(
        instance.motion,
        {
          x: INTRO_FROM.x,
          y: INTRO_FROM.y,
          z: -9,
          rotZ: (i % 2 ? 1 : -1) * 0.12,
          duration: 1.8,
          ease: 'power3.out',
        },
        at,
      ).from(instance.look, { opacity: 0, duration: 0.9, ease: 'power2.out' }, at)
    } else {
      const at = wave * 0.9
      tl.from(
        instance.motion,
        { x: INTRO_FROM.x * 2, y: INTRO_FROM.y * 2, z: -12, duration: 2.6, ease: 'power2.out' },
        at,
      ).from(instance.look, { opacity: 0, duration: 1.8, ease: 'power2.out' }, at)
    }
  })

  return tl
}

// How long before the intro's end it counts as "settling": the hexes are
// visually in place by then (power3.out), only easing the last few px
const INTRO_SETTLE_LEAD = 1.2

/**
 * Move from one composition to the next (hero -> next section, then next
 * section -> the services line), played (and reversed) as a whole once the
 * section is reached, never scrubbed, so it can't be left half-way. The
 * timeline tweens one 0..1 value per hex with `ease: none` (so reverse()
 * is symmetric) and the easing is applied when reading it. Each hex's
 * start time comes from `delays` (null: it doesn't move).
 */
const MORPH_DURATION = 1.4
const MORPH_STAGGER = 0.4
const morphEase = gsap.parseEase('power2.inOut')
// The move plays when the next section's top crosses this viewport line
const MORPH_START = 'top 50%'
// The move into the services section waits until the user is halfway
// through it (its center crosses the viewport's), not as it enters
const SERVICES_MORPH_START = 'center center'

function buildMorph(progress: { t: number }[], delays: (number | null)[]) {
  const tl = gsap.timeline({ paused: true })
  delays.forEach((delay, i) => {
    if (delay === null) return
    tl.to(progress[i], { t: 1, duration: MORPH_DURATION, ease: 'none' }, delay)
  })
  return tl
}

// Hero -> next: hexes further left set off first, they have the longest
// way to go. Next -> services: the line fills in from the left
const NEXT_DELAYS = HERO_HEXES.map((spec) =>
  spec.to ? (1 - spec.x / FRAME.width) * MORPH_STAGGER : null,
)
const SERVICES_DELAYS = HERO_HEXES.map((spec) =>
  spec.services ? (spec.services.x / FRAME.width) * MORPH_STAGGER : null,
)

// How far toward the camera a hex arcs halfway through the move
const MORPH_LIFT = 1.4

const mix = (a: number, b: number, t: number) => a + (b - a) * t

interface HeroHexesProps {
  /** The hero section: its hexes scroll with it until the next one is reached */
  sectionRef: RefObject<HTMLElement | null>
  /**
   * The section after the hero. Once it's reached, the hexes move into its
   * composition and from then on scroll with it.
   */
  nextSectionRef: RefObject<HTMLElement | null>
  /**
   * The section after that (services). Once it's reached, the hexes with a
   * `services` placement leave the next section's composition for its
   * corners; the scene stays on screen until it leaves.
   */
  servicesSectionRef: RefObject<HTMLElement | null>
  /** Fires once, as the intro is finishing (immediately with reduced motion) */
  onIntroSettle?: () => void
}

export function HeroHexes({
  sectionRef,
  nextSectionRef,
  servicesSectionRef,
  onIntroSettle,
}: HeroHexesProps) {
  const setActive = useStageActivity()
  const size = useThree((state) => state.size)
  const [field] = useState(createHeroField)
  const morph = useMemo(() => HERO_HEXES.map(() => ({ t: 0 })), [])
  const servicesMorph = useMemo(() => HERO_HEXES.map(() => ({ t: 0 })), [])
  const states = useMemo(
    () => ({
      hero: heroStates('hero', size.width, size.height),
      next: heroStates('next', size.width, size.height),
      services: heroStates('services', size.width, size.height),
    }),
    [size.width, size.height],
  )
  const rootRef = useRef<Group>(null)
  const parallaxRef = useRef<Group>(null)
  const pointer = useRef({ x: 0, y: 0, smoothX: 0, smoothY: 0 })
  const reducedMotion = useMemo(() => prefersReducedMotion(), [])
  // Read through a ref so a new callback identity doesn't rebuild the intro
  const onIntroSettleRef = useRef(onIntroSettle)
  useIsomorphicLayoutEffect(() => {
    onIntroSettleRef.current = onIntroSettle
  }, [onIntroSettle])

  const drift = useMemo(() => {
    const random = mulberry32(7)
    return HERO_HEXES.map(() => ({ phase: random() * Math.PI * 2, speed: 0.25 + random() * 0.25 }))
  }, [])

  useEffect(() => () => field.dispose(), [field])

  // Images stream in after first paint and cross-fade over the flat fills
  useEffect(() => {
    const controller = new AbortController()
    let texture: DataArrayTexture | null = null

    loadImageArrayTexture(HERO_IMAGES, { width: 512, overscan: 1.08, signal: controller.signal })
      .then((loaded) => {
        if (controller.signal.aborted) {
          loaded.dispose()
          return
        }
        texture = loaded
        field.setImages(loaded)
        gsap.to(field.uniforms.uImageMix, {
          value: 1,
          duration: reducedMotion ? 0 : 0.8,
          ease: 'power2.out',
        })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error)
      })

    return () => {
      controller.abort()
      gsap.killTweensOf(field.uniforms.uImageMix)
      field.uniforms.uImageMix.value = 0
      field.setImages(null)
      texture?.dispose()
    }
  }, [field, reducedMotion])

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current
    const next = nextSectionRef.current
    const services = servicesSectionRef.current
    if (!section || !next || !services) return

    const ctx = gsap.context(() => {
      // On screen from the hero entering until the services section leaves
      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        endTrigger: services,
        end: 'bottom top',
        onToggle: (self) => {
          setActive(self.isActive)
          if (rootRef.current) rootRef.current.visible = self.isActive
        },
      })

      ScrollTrigger.create({
        trigger: next,
        start: MORPH_START,
        animation: buildMorph(morph, NEXT_DELAYS),
        toggleActions: 'play none none reverse',
      })
      ScrollTrigger.create({
        trigger: services,
        start: SERVICES_MORPH_START,
        animation: buildMorph(servicesMorph, SERVICES_DELAYS),
        toggleActions: 'play none none reverse',
      })

      const settle = () => onIntroSettleRef.current?.()
      if (reducedMotion) {
        settle()
        return
      }
      const intro = buildIntro(field)
      intro.call(settle, undefined, Math.max(0, intro.duration() - INTRO_SETTLE_LEAD))
      intro.play()
    })

    return () => ctx.revert()
  }, [
    field,
    morph,
    servicesMorph,
    reducedMotion,
    sectionRef,
    nextSectionRef,
    servicesSectionRef,
    setActive,
  ])

  useEffect(() => {
    if (reducedMotion) return
    const onPointerMove = (event: PointerEvent) => {
      // Touch pointers would snap the scene around on every tap
      if (event.pointerType !== 'mouse') return
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = 1 - (event.clientY / window.innerHeight) * 2
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [reducedMotion])

  useFrame((state, delta) => {
    const parallax = parallaxRef.current
    const hero = sectionRef.current
    const next = nextSectionRef.current
    const services = servicesSectionRef.current
    if (!parallax || !hero || !next || !services) return

    // Scroll attachment, in world units on the screen plane (N px of scroll
    // moves things N px there; deeper layers lag behind, for free parallax).
    // Each composition rides with its own section, and a moving hex blends
    // between the two, so the move stays continuous while the page scrolls.
    // The shared background is a pinned backdrop until the next section
    // reaches the top, then leaves with it. Services placements ride with
    // that section's top or bottom (see the placement's anchor), rigidly:
    // their offset is pushed out with depth so the line holds together
    // instead of deeper hexes lagging behind.
    const unitsPerPx = STAGE_VIEW_HEIGHT / state.size.height
    const heroOffset = -hero.getBoundingClientRect().top * unitsPerPx
    const nextTop = next.getBoundingClientRect().top
    const nextOffset = -nextTop * unitsPerPx
    const backdropOffset = Math.max(0, -nextTop) * unitsPerPx
    const servicesRect = services.getBoundingClientRect()
    const servicesOffset = {
      top: -servicesRect.top * unitsPerPx,
      bottom: (state.size.height - servicesRect.bottom) * unitsPerPx,
    }

    // Layout: hero composition -> next section's -> services', per hex
    field.instances.forEach((instance, i) => {
      const a = states.hero[i]
      const b = states.next[i]
      const c = states.services[i]
      const t = morphEase(morph[i].t)
      const t2 = morphEase(servicesMorph[i].t)
      const scroll = HERO_HEXES[i].to ? mix(heroOffset, nextOffset, t) : backdropOffset
      const { base, look } = instance
      base.x = mix(mix(a.x, b.x, t), c.x, t2)
      const rigid = (STAGE_CAMERA_Z - c.z) / STAGE_CAMERA_Z
      base.y = mix(mix(a.y, b.y, t) + scroll, c.y + servicesOffset[c.anchor] * rigid, t2)
      base.z = a.z + (Math.sin(Math.PI * t) + Math.sin(Math.PI * t2)) * MORPH_LIFT
      base.scale = mix(mix(a.scale, b.scale, t), c.scale, t2)
      look.imageAlpha = mix(mix(a.imageAlpha, b.imageAlpha, t), c.imageAlpha, t2)
      look.softness = mix(mix(a.softness, b.softness, t), c.softness, t2)
    })

    if (!reducedMotion) {
      const dt = Math.min(delta, 1 / 20)
      const p = pointer.current
      const k = 1 - Math.exp(-dt * 3)
      p.smoothX += (p.x - p.smoothX) * k
      p.smoothY += (p.y - p.smoothY) * k
      // Orbit around the screen plane: the front cluster shifts against the
      // cursor while the background drifts with it
      parallax.position.set(-p.smoothX * 0.12, -p.smoothY * 0.08, 0)
      parallax.rotation.set(p.smoothY * 0.025, -p.smoothX * 0.035, 0)

      // Kept small: neighbouring hexes sit ~15px apart in the reference, so
      // two drifting in opposite directions must never close that gap
      const t = state.clock.elapsedTime
      field.instances.forEach((instance, i) => {
        const { phase, speed } = drift[i]
        const amplitude = instance.base.scale * 0.006
        const d = instance.drift
        d.x = Math.cos(t * speed * 0.7 + phase * 1.3) * amplitude * 0.6
        d.y = Math.sin(t * speed + phase) * amplitude
        d.rotX = Math.sin(t * speed * 0.8 + phase * 2.1) * 0.02
        d.rotY = Math.cos(t * speed * 0.6 + phase * 0.7) * 0.025
        d.rotZ = Math.sin(t * speed * 0.5 + phase * 1.7) * 0.004
      })
    }

    field.update()
  })

  return (
    <group ref={rootRef}>
      <group ref={parallaxRef}>
        <primitive object={field.mesh} />
      </group>
    </group>
  )
}
