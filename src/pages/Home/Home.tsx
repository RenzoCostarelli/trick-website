import { Hero } from '@/components/Hero'
import { Services } from '@/components/Services'
import { StatsBar } from '@/components/StatsBar'

export function Home() {
  return (
    <main>
      <Hero />
      <StatsBar />
      <Services />
    </main>
  )
}
