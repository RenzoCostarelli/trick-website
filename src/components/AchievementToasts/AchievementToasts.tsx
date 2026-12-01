import { useRef } from 'react'

import { useIsomorphicLayoutEffect } from '@/hooks/useIsomorphicLayoutEffect'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/gsap'
import { type Stat, STATS } from '@/lib/stats'

interface AchievementToastsProps {
  className?: string
  /** 'load' plays once on mount; 'scroll' plays when the list scrolls into view */
  playOn?: 'load' | 'scroll'
  /** Seconds to wait before the first card pops (load mode only) */
  delay?: number
}

const STAGGER = 0.45

function splitValue(value: string) {
  const match = /^(\d+)(.*)$/.exec(value)
  return match ? { number: match[1], suffix: match[2] } : { number: value, suffix: '' }
}

function TrophyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
    </svg>
  )
}

function AchievementCard({ stat }: { stat: Stat }) {
  const { number, suffix } = splitValue(stat.value)

  return (
    <li
      data-achievement
      className="clip-mask relative flex w-60 items-center gap-2.5 overflow-hidden bg-trick-black/75 py-2.5 pr-4 pl-2.5 backdrop-blur-md [--clip-cut-size:0.625rem]"
    >
      <span
        data-achievement-shine
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-trick-white/25 to-transparent"
      />
      <span
        data-achievement-badge
        className="clip-hex grid size-10 shrink-0 place-items-center bg-linear-to-br from-trick-secondary-300 to-trick-primary-500 text-trick-white"
      >
        <TrophyIcon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-trick-heading text-xl leading-none font-black text-trick-white">
          <span data-achievement-count={stat.countUp ? number : undefined}>
            {number}
          </span>
          {suffix}
        </p>
        <p className="mt-0.5 font-trick-sans text-[0.6875rem] font-semibold tracking-wider text-trick-text-muted uppercase">
          {stat.label}
        </p>
        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-trick-white/15">
          <span
            data-achievement-progress
            className="block h-full origin-left bg-linear-to-r from-trick-secondary-300 to-trick-primary-500"
          />
        </span>
      </div>
    </li>
  )
}

/**
 * Game-style "achievement unlocked" toasts for the studio stats: each card
 * slides in, its badge pops, the XP bar fills, a shine sweeps across and the
 * number counts up. Plays on mount or on scroll, depending on `playOn`.
 */
export function AchievementToasts({
  className = '',
  playOn = 'load',
  delay = 1.4,
}: AchievementToastsProps) {
  const listRef = useRef<HTMLUListElement>(null)

  useIsomorphicLayoutEffect(() => {
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      const tl = playOn === 'scroll' ? gsap.timeline({ paused: true }) : gsap.timeline({ delay })

      gsap.utils.toArray<HTMLElement>('[data-achievement]').forEach((card, i) => {
        const at = i * STAGGER
        const badge = card.querySelector('[data-achievement-badge]')
        const progress = card.querySelector('[data-achievement-progress]')
        const shine = card.querySelector('[data-achievement-shine]')
        const count = card.querySelector<HTMLElement>('[data-achievement-count]')

        tl.from(card, { xPercent: 120, opacity: 0, duration: 0.6, ease: 'back.out(1.4)' }, at)
          .from(badge, { scale: 0, rotate: -90, duration: 0.5, ease: 'back.out(2)' }, at + 0.25)
          .from(progress, { scaleX: 0, duration: 0.9, ease: 'power2.out' }, at + 0.3)
          .to(shine, { xPercent: 400, duration: 0.8, ease: 'power2.inOut' }, at + 0.35)

        if (count) {
          tl.from(
            count,
            { textContent: 0, snap: { textContent: 1 }, duration: 0.9, ease: 'power2.out' },
            at + 0.3,
          )
        }
      })

      if (playOn === 'scroll') {
        ScrollTrigger.create({
          trigger: listRef.current,
          animation: tl,
          start: 'top 80%',
          toggleActions: 'play none none reverse',
        })
      }
    }, listRef)

    return () => ctx.revert()
  }, [playOn, delay])

  return (
    <ul ref={listRef} aria-label="Studio stats" className={`flex flex-col gap-3 ${className}`}>
      {STATS.map((stat) => (
        <AchievementCard key={stat.label} stat={stat} />
      ))}
    </ul>
  )
}
