import { render } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { vi } from 'vitest'
import fixture from './fixtures/beaches.json'

export { fixture }

/** A deep copy of one beach from the saved API response, with overrides. */
export function beach(id = 'lido-key', overrides = {}) {
  const b = fixture.data.find((x) => x.id === id)
  if (!b) throw new Error(`no fixture beach ${id}`)
  return { ...structuredClone(b), ...overrides }
}

function jsonResponse(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    json: () => Promise.resolve(body),
  })
}

/**
 * Replaces window.fetch with a fake backend that answers from the fixture.
 * Pass `handler(url, init)` to override; return undefined to fall through.
 */
export function mockApi(handler) {
  const fn = vi.fn((input, init) => {
    const url = String(input)
    const custom = handler && handler(url, init)
    if (custom) return custom
    if (url.endsWith('/api/beaches')) return jsonResponse(fixture)
    const m = url.match(/\/api\/beaches\/([^/?]+)$/)
    if (m) {
      const b = fixture.data.find((x) => x.id === decodeURIComponent(m[1]))
      return b
        ? jsonResponse({ success: true, data: b, meta: fixture.meta })
        : jsonResponse({ success: false, message: 'Beach not found' }, 404)
    }
    return jsonResponse({ success: false, message: 'Route not found' }, 404)
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

export { jsonResponse }

/** Renders `ui` inside a router at `path` (and optional route pattern). */
export function renderAt(ui, { path = '/', route } = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      {route ? (
        <Routes>
          <Route path={route} element={ui} />
        </Routes>
      ) : (
        ui
      )}
    </MemoryRouter>
  )
}
