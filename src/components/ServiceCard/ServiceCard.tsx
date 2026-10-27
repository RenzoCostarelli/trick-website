interface ServiceCardProps {
  title: string
  description: string
  disciplines: string[]
  isActive: boolean
  onToggle: () => void
}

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
      onClick={onToggle}
      className={`flex min-h-64 flex-col justify-between rounded-3xl p-8 text-left transition-all duration-500 ease-out ${
        isActive
          ? 'flex-[1.8] bg-trick-dark'
          : 'flex-1 bg-trick-white hover:bg-trick-white/90'
      }`}
    >
      <div>
        <h3
          className={`font-trick-heading text-2xl font-bold ${isActive ? 'text-trick-white' : 'text-trick-black'}`}
        >
          {title}
        </h3>
        {isActive ? (
          <ul className="mt-6 space-y-2 font-trick-sans text-sm text-trick-white">
            {disciplines.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 font-trick-sans text-sm text-trick-gray">
            {description}
          </p>
        )}
      </div>
      <span
        className={`mt-8 flex h-10 w-10 items-center justify-center rounded-full border font-trick-sans text-lg ${
          isActive
            ? 'border-trick-white text-trick-white'
            : 'border-trick-black text-trick-black'
        }`}
      >
        {isActive ? '−' : '+'}
      </span>
    </button>
  )
}
