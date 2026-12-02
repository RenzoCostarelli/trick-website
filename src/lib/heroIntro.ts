/**
 * Lets the Header wait for the Hero's intro sequence without the two
 * components knowing about each other. The flag covers subscribers that
 * arrive after the intro already finished.
 */
const HERO_INTRO_DONE = 'trick:hero-intro-done'

let introDone = false

export function markHeroIntroDone() {
  introDone = true
  window.dispatchEvent(new Event(HERO_INTRO_DONE))
}

export function onHeroIntroDone(callback: () => void) {
  if (introDone) {
    callback()
    return () => {}
  }
  window.addEventListener(HERO_INTRO_DONE, callback, { once: true })
  return () => window.removeEventListener(HERO_INTRO_DONE, callback)
}

/** True when the current page renders a Hero (it carries data-hero) */
export const pageHasHero = () => document.querySelector('[data-hero]') !== null
