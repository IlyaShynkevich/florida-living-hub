import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HeroBeachSwitcher, { HERO_HEADLINE } from './HeroBeachSwitcher'
import { mockApi, jsonResponse, fixture, renderAt } from '../../test/utils'

describe('HeroBeachSwitcher', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))

  it('loads, then shows Siesta Key first', async () => {
    mockApi()
    renderAt(<HeroBeachSwitcher />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(HERO_HEADLINE)
    expect(screen.getByRole('status')).toHaveTextContent(/Waking up/)
    expect(await screen.findByAltText(/Siesta Key Beach/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siesta Key' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(screen.getByRole('img', { name: 'Beach flag status: Caution' })).toBeInTheDocument()
    expect(screen.getByText('Water temp')).toBeInTheDocument()
  })

  it('switches beach when a chip is clicked', async () => {
    const user = userEvent.setup()
    mockApi()
    renderAt(<HeroBeachSwitcher />)
    await screen.findByAltText(/Siesta Key Beach/)
    await user.click(screen.getByRole('button', { name: 'Clearwater Beach' }))
    expect(screen.getByAltText(/Clearwater Beach/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clearwater Beach' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Siesta Key' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })

  it('moves focus between chips with arrow keys', async () => {
    const user = userEvent.setup()
    mockApi()
    renderAt(<HeroBeachSwitcher />)
    await screen.findByAltText(/Siesta Key Beach/)
    screen.getByRole('button', { name: 'Siesta Key' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Clearwater Beach' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(screen.getByRole('button', { name: 'St. Pete Beach' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('button', { name: 'Siesta Key' })).toHaveFocus()
  })

  it('shows a retry button when the API fails, and recovers', async () => {
    const user = userEvent.setup()
    let fail = true
    mockApi(() => (fail ? jsonResponse({}, 503) : undefined))
    renderAt(<HeroBeachSwitcher />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/unavailable right now/)
    fail = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByAltText(/Siesta Key Beach/)).toBeInTheDocument()
  })

  it('says which beach is missing instead of hiding it', async () => {
    const without = { ...fixture, data: fixture.data.filter((b) => b.name !== 'Siesta Key Beach') }
    mockApi((url) => (url.endsWith('/api/beaches') ? jsonResponse(without) : undefined))
    renderAt(<HeroBeachSwitcher />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/Siesta Key is missing/)
  })

  it('labels backup NWS weather and shows rain chance instead of UV', async () => {
    const data = fixture.data.map((b) =>
      b.name === 'Siesta Key Beach' ? { ...b, dataStatus: 'backup-weather', uvIndex: null } : b
    )
    mockApi((url) =>
      url.endsWith('/api/beaches') ? jsonResponse({ ...fixture, data }) : undefined
    )
    renderAt(<HeroBeachSwitcher />)
    expect(await screen.findByText('Live · National Weather Service')).toBeInTheDocument()
    expect(screen.getByText('Rain chance')).toBeInTheDocument()
    expect(screen.queryByText('UV')).not.toBeInTheDocument()
  })

  it('links to all 17 beaches', () => {
    mockApi()
    renderAt(<HeroBeachSwitcher />)
    expect(screen.getByRole('link', { name: 'See all 17 beaches' })).toHaveAttribute(
      'href',
      '/beach-finder'
    )
    return waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument())
  })
})
