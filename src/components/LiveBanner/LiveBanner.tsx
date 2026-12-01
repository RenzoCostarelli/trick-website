import { Marquee } from '@/components/Marquee'

export function LiveBanner() {
  return (
    <section className="bg-trick-black py-8">
      <Marquee durationSeconds={18}>
        <span className="font-trick-heading text-4xl font-bold text-trick-white uppercase md:text-6xl">
          Making the games <span className="text-trick-secondary-300">we live</span>
        </span>
      </Marquee>
    </section>
  )
}
