import { PlusIcon } from '@/components/PlusIcon'

interface FeatureCardProps {
  title: string
  description: string
  /** Transparent-background art layered over the brand gradient */
  image: string
  className?: string
}

export function FeatureCard({ title, description, image, className = '' }: FeatureCardProps) {
  return (
    <article
      className={`clip-mask flex aspect-352/431 w-full max-w-88 flex-col bg-trick-white [--clip-cut-size:3.75rem] [--clip-radius:0.4375rem] [--clip-round:0.125rem] ${className}`}
    >
      <div className="relative h-[40.6%] shrink-0 overflow-hidden bg-linear-to-tr from-trick-secondary-300 via-trick-primary-700 to-trick-primary-300">
        <img src={image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      </div>
      <div className="flex flex-1 flex-col px-8 pt-5 pb-8">
        <h3 className="font-trick-heading text-[2rem] leading-tight font-black text-trick-black">
          {title}
        </h3>
        <p className="mt-3 font-trick-sans text-xl leading-7 text-trick-black">{description}</p>
        <PlusIcon className="mt-auto text-trick-black" />
      </div>
    </article>
  )
}
