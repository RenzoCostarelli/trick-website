export interface Stat {
  value: string
  label: string
  /** Animate the leading number counting up (skip for years/placeholders) */
  countUp?: boolean
}

export const STATS: Stat[] = [
  { value: '300+', label: 'Professionals', countUp: true },
  { value: '2010', label: 'Founded' },
  { value: '3', label: 'AR + US Offices', countUp: true },
  { value: '0000', label: 'Lorem Ipsum' },
]
