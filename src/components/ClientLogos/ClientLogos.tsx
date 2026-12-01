import { Marquee } from '@/components/Marquee'

const CLIENTS = [
  { name: '2K', src: '/images/clients/2k.png', height: 'h-12.5' },
  { name: 'Konami', src: '/images/clients/konami.png', height: 'h-5' },
  { name: 'Gearbox Software', src: '/images/clients/gearbox.png', height: 'h-7.5' },
  { name: 'nWay', src: '/images/clients/nway.png', height: 'h-11' },
  { name: 'Revolve', src: '/images/clients/revolve.png', height: 'h-5' },
  { name: 'Skillz', src: '/images/clients/skillz.png', height: 'h-7' },
  { name: 'V (partner)', src: '/images/clients/v.png', height: 'h-12.5' },
  { name: 'Sprocket', src: '/images/clients/sproket.png', height: 'h-9' },
  { name: 'Sqaer', src: '/images/clients/sqaer.png', height: 'h-6' },
  { name: 'PhotoButler', src: '/images/clients/photobutler.png', height: 'h-14' },
]

export function ClientLogos() {
  return (
    <section
      id="clients"
      aria-label="Clients"
      className="flex h-30 flex-col justify-center border-y border-trick-white/20 bg-trick-black"
    >
      <Marquee durationSeconds={30}>
        <ul className="flex items-center gap-18 pr-6">
          {CLIENTS.map((client) => (
            <li key={client.name} className="shrink-0">
              <img
                src={client.src}
                alt={client.name}
                loading="lazy"
                className={`w-auto ${client.height}`}
              />
            </li>
          ))}
        </ul>
      </Marquee>
    </section>
  )
}
