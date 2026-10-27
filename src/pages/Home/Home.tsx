import { About } from '@/components/About'
import { Careers } from '@/components/Careers'
import { Footer } from '@/components/Footer'
import { Hero } from '@/components/Hero'
import { LiveBanner } from '@/components/LiveBanner'
import { Services } from '@/components/Services'
import { StatsBar } from '@/components/StatsBar'

export function Home() {
  return (
    <main>
      <Hero />
      <StatsBar />
      <Services />
      <LiveBanner />
      <About />
      <Careers />
      <Footer />
    </main>
  )
}
