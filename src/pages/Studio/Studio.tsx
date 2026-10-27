import { Studio as SanityStudio } from 'sanity'

import config from '@/sanity/sanity.config'

export function StudioPage() {
  return <SanityStudio config={config} />
}
