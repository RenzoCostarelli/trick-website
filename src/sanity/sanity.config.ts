import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'

import { sanityDataset, sanityProjectId } from './env'
import { schemaTypes } from './schemaTypes'

export default defineConfig({
  name: 'default',
  title: 'Trick Studios',
  projectId: sanityProjectId,
  dataset: sanityDataset,
  basePath: '/studio',
  plugins: [structureTool(), visionTool()],
  schema: {
    types: schemaTypes,
  },
})
