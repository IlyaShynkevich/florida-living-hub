import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CompareBeachesPage from './CompareBeachesPage'
import { parseSelection } from './compareRows'
import { mockApi, fixture, renderAt } from '../test/utils'

const nameOf = (id) => fixture.data.find((b) => b.id === id).name

// Column headers of the table head: "Fact" plus one per beach.
const headNames = () =>
  [...document.querySelectorAll('thead tr:first-child th')].map((h, i) =>
    i === 0 ? 'Fact' : h.textContent
  )

function renderCompare(query = '') {
  return renderAt(<CompareBeachesPage />, { path: `/compare${query}`, route: '/compare' })
}

describe('CompareBeachesPage', () => {
  it('reads the chosen beaches from the link, without duplicates, at most 3', () => {
    expect(parseSelection('a,b,a,c,d')).toEqual(['a', 'b', 'c'])
    expect(parseSelection('')).toEqual([])
    expect(parseSelection(null)).toEqual([])
  })

  it('asks for two beaches before showing a table', async () => {
    mockApi()
    renderCompare()
    expect(await screen.findByText('Choose at least two beaches to compare them.')).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Second beach')).toBeDisabled()
  })

  it('shows two beaches side by side from a shared link', async () => {
    mockApi()
    renderCompare('?beaches=siesta-key,lido-key')
    const table = await screen.findByRole('table', { name: 'Beach comparison' })
    expect(headNames()).toEqual(['Fact', nameOf('siesta-key'), nameOf('lido-key')])
    for (const label of ['Beach flag', 'Water temperature', 'Rip current (NWS)', 'Restrooms']) {
      expect(within(table).getByRole('rowheader', { name: label })).toBeInTheDocument()
    }
    // Each fact row has one cell per beach.
    const water = within(table).getByRole('rowheader', { name: 'Water temperature' }).closest('tr')
    expect(within(water).getAllByRole('cell')).toHaveLength(2)
  })

  it('marks the better value green and the worse red, with icons and a summary', async () => {
    const id = 'lido-key'
    mockApi((url) => {
      if (!url.endsWith('/api/beaches')) return undefined
      const body = structuredClone(fixture)
      const s = body.data.find((b) => b.id === 'siesta-key')
      const l = body.data.find((b) => b.id === id)
      s.windSpeed = 5
      l.windSpeed = 15
      l.uvIndex = s.uvIndex
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) })
    })
    renderCompare(`?beaches=siesta-key,${id}`)
    const table = await screen.findByRole('table')
    const wind = within(table).getByRole('rowheader', { name: 'Wind' }).closest('tr')
    const [siesta, lido] = within(wind).getAllByRole('cell')
    expect(siesta).toHaveAttribute('data-mark', 'better')
    expect(siesta).toHaveTextContent('(better)')
    expect(lido).toHaveAttribute('data-mark', 'worse')
    expect(lido).toHaveTextContent('(worse)')
    // Equal values are not marked.
    const uv = within(table).getByRole('rowheader', { name: 'UV index' }).closest('tr')
    for (const cell of within(uv).getAllByRole('cell'))
      expect(cell).not.toHaveAttribute('data-mark')
    // Rows that can't be compared are never marked.
    const sunrise = within(table).getByRole('rowheader', { name: 'Sunrise' }).closest('tr')
    for (const cell of within(sunrise).getAllByRole('cell')) {
      expect(cell).not.toHaveAttribute('data-mark')
    }
    const summary = within(table).getByRole('rowheader', { name: 'Summary' }).closest('tr')
    expect(within(summary).getAllByRole('cell')[0]).toHaveTextContent(/\d+ better/)
    expect(within(summary).getAllByRole('cell')[0]).toHaveTextContent(/\d+ worse/)
  })

  it('adds a third beach and removes one with the pickers', async () => {
    const user = userEvent.setup()
    mockApi()
    renderCompare('?beaches=siesta-key,lido-key')
    await screen.findByRole('table')
    const third = screen.getByLabelText('Third beach (optional)')
    // Beaches already chosen can't be picked twice.
    expect(within(third).getByRole('option', { name: nameOf('siesta-key') })).toBeDisabled()
    await user.selectOptions(third, 'clearwater-beach')
    expect(headNames()).toHaveLength(4)

    await user.selectOptions(screen.getByLabelText('First beach'), '')
    expect(headNames()).toEqual(['Fact', nameOf('lido-key'), nameOf('clearwater-beach')])
  })

  it('ignores unknown beaches in old links', async () => {
    mockApi()
    renderCompare('?beaches=atlantis,siesta-key')
    expect(await screen.findByText('Choose at least two beaches to compare them.')).toBeVisible()
    expect(screen.getByLabelText('First beach')).toHaveValue('siesta-key')
  })

  it('says "Not available" instead of guessing missing values', async () => {
    const id = 'lido-key'
    mockApi((url) => {
      if (!url.endsWith('/api/beaches')) return undefined
      const body = structuredClone(fixture)
      body.data.find((b) => b.id === id).waterTemperature = null
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) })
    })
    renderCompare(`?beaches=siesta-key,${id}`)
    const table = await screen.findByRole('table')
    const row = within(table).getByRole('rowheader', { name: 'Water temperature' }).closest('tr')
    expect(within(row).getAllByRole('cell')[1]).toHaveTextContent('Not available')
  })
})
