import { PlusIcon } from '@/components/PlusIcon'

interface CaseStudyCardProps {
  title: string
  studio: string
  services: string
  image: string
  className?: string
}

export function CaseStudyCard({
  title,
  studio,
  services,
  image,
  className = '',
}: CaseStudyCardProps) {
  return (
    <article
      data-case-card
      className={`clip-mask group relative aspect-544/280 w-full overflow-hidden bg-trick-dark [--clip-cut-size:1.625rem] [--clip-round:0.5rem] [--clip-radius:0.25rem] ${className}`}
    >
      <img
        src={image}
        alt=""
        loading="lazy"
        className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-premium group-hover:scale-105"
      />
      <div className="absolute inset-x-0 bottom-0 flex h-[30.6%] items-center justify-between gap-4 bg-linear-to-r from-trick-primary-600 via-trick-primary-700 to-trick-primary-300 pr-[11%] pl-7.5">
        <div className="font-trick-heading text-trick-white">
          <h3 className="text-xl leading-tight font-black uppercase md:text-2xl">
            {title}
          </h3>
          <p className="text-sm leading-snug font-semibold">{studio}</p>
          <p className="text-sm leading-snug font-light">{services}</p>
        </div>
        <PlusIcon />
      </div>
    </article>
  )
}
