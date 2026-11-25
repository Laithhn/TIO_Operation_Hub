import { describe, expect, it } from 'vitest'
import type { ComponentType } from 'react'
import { renderWithProviders } from './renderWithProviders'

// Every src/pages/*/Skeleton.tsx is a route-level loading fallback (see
// app/router/pageRoute.ts's pageRoute()) rendered directly by react-router, never by its own
// page's index.test.tsx - so without this file, every one of them sits at 0% function coverage
// forever, which is most of why the project-wide function-coverage floor in vite.config.ts kept
// tripping. import.meta.glob picks up every existing AND future page's Skeleton automatically,
// so a newly scaffolded page (pnpm gen:page) is covered here without needing its own test for it.
const skeletonModules = import.meta.glob<{ default: ComponentType }>('../pages/*/Skeleton.tsx', {
  eager: true,
})

describe('page Skeletons', () => {
  const entries = Object.entries(skeletonModules)

  it('found at least one page Skeleton to render', () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  for (const [path, module] of entries) {
    const pageName = path.match(/\/pages\/([^/]+)\/Skeleton\.tsx$/)?.[1] ?? path

    it(`renders ${pageName}'s Skeleton without crashing`, () => {
      const Skeleton = module.default
      // renderWithProviders, not a bare render - a page Skeleton can read Redux state (e.g.
      // dashboard's reads the active theme via useTheme()) even though it's a pure loading
      // placeholder, so it still needs a real store/router context to mount.
      const { container } = renderWithProviders(<Skeleton />)
      expect(container).not.toBeEmptyDOMElement()
    })
  }
})
