import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import BeachMapPage from './BeachMapPage'
import { fixture, mockApi, renderAt } from '../test/utils'
import { countFlags } from '../utils/mapStatus'

function DetailStub() {
  return <h1>Beach detail stub</h1>
}

function renderMap() {
  return renderAt(
    <Routes>
      <Route path="/map" element={<BeachMapPage />} />
      <Route path="/beaches/:id" element={<DetailStub />} />
    </Routes>,
    { path: '/map' }
  )
}

// jsdom has no layout, so every element is 0x0 and Leaflet cannot place the
// map. Give elements a phone-sized box for every test (the config restores
// mocks after each test, so this must be beforeEach, not beforeAll).
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500)
})

describe('BeachMapPage', () => {
  it('puts one pin per beach on the map, colored by its flag', async () => {
    mockApi()
    const { container } = renderMap()
    expect(screen.getByRole('heading', { level: 1, name: 'Beach map' })).toBeInTheDocument()
    // Pins are drawn by Leaflet after React renders the list: wait for them.
    await waitFor(() =>
      expect(container.querySelectorAll('[data-beach-id]')).toHaveLength(fixture.data.length)
    )
    const expected = fixture.data.find((b) => b.id === 'siesta-key').status
    await waitFor(() => {
      const siesta = container.querySelector('[data-beach-id="siesta-key"]')
      expect(siesta.dataset.flag).toBe(expected)
      expect(siesta).toHaveAttribute('aria-label', `Siesta Key Beach: ${expected}`)
    })
  })

  it('shows how many beaches fly each flag', async () => {
    mockApi()
    renderMap()
    const tally = await screen.findByLabelText("Today's flags")
    const counts = countFlags(fixture.data)
    expect(within(tally).getByText(/Go/).textContent).toBe(`${counts.Go} Go`)
    expect(within(tally).getByText(/Caution/).textContent).toBe(`${counts.Caution} Caution`)
    expect(within(tally).getByText(/Avoid/).textContent).toBe(`${counts.Avoid} Avoid`)
  })

  it('lists every beach as a link, best flag first', async () => {
    mockApi()
    renderMap()
    const list = await screen.findByRole('navigation', { name: 'Beaches by flag' })
    const links = within(list).getAllByRole('link')
    expect(links).toHaveLength(fixture.data.length)
    const order = { Go: 0, Caution: 1, Avoid: 2 }
    const flags = links.map((a) => {
      const id = a.getAttribute('href').split('/').pop()
      return order[fixture.data.find((b) => b.id === id).status] ?? 3
    })
    expect(flags).toEqual([...flags].sort((a, b) => a - b))
  })

  it('opens the beach from a pin card', async () => {
    mockApi()
    const { container } = renderMap()
    await screen.findByRole('navigation', { name: 'Beaches by flag' })
    // fireEvent, not userEvent: jsdom has no pointer positions, and Leaflet
    // reads them on the fast double clicks userEvent sends.
    fireEvent.click(container.querySelector('[data-beach-id="lido-key"]'))
    fireEvent.click(await screen.findByRole('button', { name: 'Open Lido Key Beach' }))
    expect(await screen.findByRole('heading', { name: 'Beach detail stub' })).toBeInTheDocument()
  })

  it('shows a grey "no flag" pin instead of guessing when a beach has no flag', async () => {
    const data = fixture.data.map((b) => (b.id === 'lido-key' ? { ...b, status: null } : b))
    mockApi((url) =>
      url.endsWith('/api/beaches')
        ? Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ ...fixture, data }),
          })
        : undefined
    )
    const { container } = renderMap()
    const tally = await screen.findByLabelText("Today's flags")
    expect(within(tally).getByText(/No flag yet/).textContent).toBe('1 No flag yet')
    expect(container.querySelector('[data-beach-id="lido-key"]').dataset.flag).toBe('Unknown')
  })
})
