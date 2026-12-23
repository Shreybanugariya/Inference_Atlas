import { describe, expect, it } from 'vitest'
import { ALL_MODULES, findModule } from './curriculum'
import { GLOSSARY } from './glossary'
import { LESSONS } from './lessons'
import { QUIZ_BANK } from './quizBank'

const ids = new Set(ALL_MODULES.map((m) => m.id))
const resolve = (href: string) => {
  const [, track = '', slug = ''] = href.split('/')
  return findModule(track, slug)
}

describe('curriculum integrity', () => {
  it('module ids are unique', () => {
    expect(ids.size).toBe(ALL_MODULES.length)
  })
  it('every prerequisite exists', () => {
    for (const m of ALL_MODULES) for (const p of m.prereqs ?? []) expect(ids.has(p), `${m.id} -> ${p}`).toBe(true)
  })
  it('ready modules have a lesson file, and every lesson file is registered', () => {
    for (const m of ALL_MODULES.filter((x) => x.status === 'ready')) expect(LESSONS[m.id], m.id).toBeDefined()
    for (const id of Object.keys(LESSONS)) expect(ids.has(id), id).toBe(true)
  })
  it('glossary links point to real modules', () => {
    for (const t of GLOSSARY) if (t.href) expect(resolve(t.href), `${t.id} -> ${t.href}`).toBeDefined()
  })
  it('quiz banks belong to registered modules and have valid answers', () => {
    for (const [id, qs] of Object.entries(QUIZ_BANK)) {
      expect(ids.has(id), id).toBe(true)
      for (const q of qs) expect(q.answer).toBeLessThan(q.options.length)
    }
  })
})

describe('part ids', () => {
  it('lettered part titles start with their own id', async () => {
    const { TRACKS } = await import('./curriculum')
    for (const t of TRACKS)
      for (const p of t.parts) {
        const m = /^([A-Z])\. /.exec(p.title)
        if (m) expect(m[1], `${t.id}: ${p.title}`).toBe(p.id)
      }
  })
})

describe('core path', () => {
  it('every core path entry is a registered module', async () => {
    const { CORE_PATH, ALL_MODULES } = await import('./curriculum')
    for (const id of CORE_PATH) expect(ALL_MODULES.some((m) => m.id === id), id).toBe(true)
  })
})
