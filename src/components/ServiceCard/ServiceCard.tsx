import { PlusIcon } from '@/components/PlusIcon'

interface ServiceCardProps {
  title: string
  description: string
  disciplines: string[]
  isActive: boolean
  onToggle: () => void
}

/*
 * Same structure as the Figma case-study card (see CaseStudyCard): an
 * image area on top and the brand purple gradient band along the bottom
 * with Neris Black/SemiBold/Light white text and the boxed plus icon, all
 * under the cut-corner mask. The active card widens and reveals its
 * disciplines in the band.
 */
export function ServiceCard({
  title,
  description,
  disciplines,
  isActive,
  onToggle,
}: ServiceCardProps) {
  return (
    <button
      type="button"
      data-service-card
      aria-expanded={isActive}
      onClick={onToggle}
      className={`clip-mask group flex h-96 flex-col text-left transition-[flex-grow] duration-500 ease-premium [--clip-cut-size:1.625rem] [--clip-radius:0.25rem] [--clip-round:0.5rem] md:h-112 ${
        isActive ? 'md:flex-[1.8]' : 'md:flex-1'
      }`}
    >
      {/* Image placeholder until service artwork is provided */}
      <div aria-hidden="true" className="w-full flex-1 bg-trick-gray" />

      <div className="flex min-h-21.5 shrink-0 items-center justify-between gap-4 bg-linear-to-r from-trick-primary-600 via-trick-primary-700 to-trick-primary-300 py-4 pr-8 pl-7.5 font-trick-heading text-trick-white">
        <div>
          <h3 className="text-xl leading-tight font-black uppercase md:text-2xl">
            {title}
          </h3>
          <p className="text-sm leading-snug font-semibold">{description}</p>
          {isActive && (
            <ul className="flex flex-wrap gap-x-2 text-sm leading-snug font-light">
              {disciplines.map((item, index) => (
                <li key={item} className="flex gap-x-2">
                  {index > 0 && <span aria-hidden="true">·</span>}
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
        <PlusIcon
          className={`text-trick-white transition-transform duration-500 ease-premium ${
            isActive ? 'rotate-45' : 'group-hover:rotate-90'
          }`}
        />
      </div>
    </button>
  )
}
