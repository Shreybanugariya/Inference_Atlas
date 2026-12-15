import type { ComponentType } from 'react'

// Every content/<track>/<slug>.mdx file becomes a lazily loaded lesson with id "track/slug".
const files = import.meta.glob<{ default: ComponentType }>('./*/*.mdx')

export const LESSONS: Record<string, () => Promise<{ default: ComponentType }>> = Object.fromEntries(
  Object.entries(files).map(([path, load]) => [path.replace(/^\.\//, '').replace(/\.mdx$/, ''), load]),
)
