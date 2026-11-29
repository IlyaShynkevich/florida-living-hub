import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CompareBeachesPage from './CompareBeachesPage'
import { parseSelection } from './compareRows'
import { mockApi, fixture, renderAt } from '../test/utils'

const nameOf = (id) => fixture.data.find((b) => b.id === id).name

// Column headers of the table head: "Fact" plus one per beach.
const headNames = () =>
  within(document.querySelector('thead'))
    .getAllByRole('columnheader')
    .map((h) => h.textContent)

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

  it('stays neutral: no winner, no "best", no ranking words', async () => {
    mockApi()
    renderCompare('?beaches=siesta-key,lido-key,clearwater-beach')
    const table = await screen.findByRole('table')
    expect(table.textContent).not.toMatch(/winner|best choice|better|worse|#1|ranked/i)
    expect(document.body.textContent).toMatch(/no ranking and no winner/)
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
