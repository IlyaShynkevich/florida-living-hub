import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { resetBeachStore } from '../data/beachStore'
import { resetFavorites } from '../data/favorites'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  // Beach data is shared across the site and saved in the browser: start each test clean.
  resetBeachStore()
  localStorage.clear()
  resetFavorites()
})

// jsdom has no scrollTo; ScrollToTop calls it on every route change.
window.scrollTo = () => {}

// jsdom has no matchMedia either (used for the mobile nav offset).
window.matchMedia =
  window.matchMedia ||
  ((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false
    },
  }))
