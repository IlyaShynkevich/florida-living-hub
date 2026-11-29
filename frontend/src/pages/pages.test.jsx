import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BeachFinderPage from './BeachFinderPage'
import BeachDetailPage from './BeachDetailPage'
import ContactPage from './ContactPage'
import PrivacyPage from './PrivacyPage'
import TermsPage from './TermsPage'
import SafetyPage from './SafetyPage'
import HomePage from './HomePage'
import { mockApi, jsonResponse, renderAt } from '../test/utils'

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))

describe('BeachFinderPage', () => {
  it('lists all 17 beaches grouped by region', async () => {
    mockApi()
    renderAt(<BeachFinderPage />)
    expect(screen.getByText('Loading beaches...')).toBeInTheDocument()
    const cards = await screen.findAllByRole('button', { name: /showing the overview/ })
    expect(cards).toHaveLength(17)
    for (const region of [
      'Sarasota Area',
      'Charlotte County Area',
      'Tampa Bay Area',
      'Southwest Florida / Naples Area',
    ]) {
      expect(
        screen.getByRole('heading', { level: 2, name: new RegExp(region) })
      ).toBeInTheDocument()
    }
  })

  it('filters by region', async () => {
    const user = userEvent.setup()
    mockApi()
    renderAt(<BeachFinderPage />)
    await screen.findAllByRole('button', { name: /showing the overview/ })
    const filters = screen.getByRole('group', { name: 'Filter by region' })
    await user.click(within(filters).getByRole('button', { name: 'Tampa Bay Area' }))
    const cards = screen.getAllByRole('button', { name: /showing the overview/ })
    expect(cards).toHaveLength(3)
    expect(screen.getByText('3 beaches')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 2, name: /Sarasota Area/ })
    ).not.toBeInTheDocument()
    await user.click(within(filters).getByRole('button', { name: 'All regions' }))
    expect(screen.getAllByRole('button', { name: /showing the overview/ })).toHaveLength(17)
  })

  it('shows an error when the API is down', async () => {
    mockApi(() => jsonResponse({}, 503))
    renderAt(<BeachFinderPage />)
    expect(
      await screen.findByText(/Could not load beach data: Request failed: 503/)
    ).toBeInTheDocument()
  })
})

describe('BeachDetailPage', () => {
  const renderBeach = (id) =>
    renderAt(<BeachDetailPage />, { path: `/beaches/${id}`, route: '/beaches/:id' })

  it('shows score, recommendation, weather, safety and amenities', async () => {
    mockApi()
    renderBeach('siesta-key')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Siesta Key Beach' })
    ).toBeInTheDocument()
    for (const h of [
      'Today at a glance',
      'Why this score',
      'Sun, tides and waves',
      'In the water',
      'Amenities',
      'Check before you go',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: h })).toBeInTheDocument()
    }
    expect(screen.getAllByText('Caution').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/high rip current risk/i).length).toBeGreaterThan(0)
  })

  it('shows an error for a beach that does not exist', async () => {
    mockApi()
    renderBeach('atlantis')
    expect(await screen.findByText(/Could not load beach: Request failed: 404/)).toBeInTheDocument()
  })

  it('asks the API for the encoded id', async () => {
    const fetchFn = mockApi()
    renderBeach('lido-key')
    await screen.findByRole('heading', { level: 1, name: 'Lido Key Beach' })
    expect(fetchFn).toHaveBeenCalledWith('/api/beaches/lido-key')
  })
})

describe('HomePage', () => {
  it('links to each part of the site and shows the plan', async () => {
    mockApi()
    renderAt(<HomePage />)
    expect(
      screen.getByRole('heading', { level: 2, name: 'What you can do here' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Where this is headed' })
    ).toBeInTheDocument()
    expect(screen.getAllByText('Live now').length).toBeGreaterThan(0)
    for (const [name, href] of [
      [/Open Beach Finder/, '/beach-finder'],
      [/Compare beaches/, '/compare'],
      [/Estimate costs/, '/calculator'],
      [/Open the map/, '/map'],
    ])
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
    await screen.findByAltText(/Siesta Key Beach/)
  })
})

describe('ContactPage', () => {
  it('is a placeholder: no real details and the form is disabled', () => {
    renderAt(<ContactPage />)
    expect(screen.getAllByText('Coming soon')).toHaveLength(4)
    expect(screen.queryByRole('link', { name: /@/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Send/ })).toBeDisabled()
    expect(screen.getByLabelText('Name')).toBeDisabled()
  })
})

describe('Legal pages', () => {
  it.each([
    [PrivacyPage, 'Privacy Policy', 'Cookies, analytics and tracking'],
    [TermsPage, 'Terms of Use', 'Information only, not advice'],
    [SafetyPage, 'Beach safety disclaimer', 'Conditions change fast'],
  ])('%#: renders its title and key section', (Page, title, section) => {
    renderAt(<Page />)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: section })).toBeInTheDocument()
  })

  it.each([
    [PrivacyPage, 'Cookies, analytics and tracking', 'cookies-analytics-and-tracking'],
    [TermsPage, 'Information only, not advice', 'information-only-not-advice'],
    [SafetyPage, 'Conditions change fast', 'conditions-change-fast'],
  ])(
    '%#: lists its sections under "On this page" with working anchors',
    async (Page, label, id) => {
      const { container } = renderAt(<Page />)
      const toc = await screen.findByRole('navigation', { name: 'On this page' })
      const link = within(toc).getByRole('link', { name: label })
      expect(link).toHaveAttribute('href', `/#${id}`)
      expect(container.querySelector(`section#${id} > h2`)).toHaveTextContent(label)
    }
  )

  it.each([PrivacyPage, TermsPage, SafetyPage, ContactPage])(
    'page %# never uses an em dash',
    (Page) => {
      const { container } = renderAt(<Page />)
      expect(container.textContent).not.toContain('\u2014')
    }
  )
})

describe('Favorites on Beach Finder', () => {
  it('shows a favorites filter once a beach is saved', async () => {
    const user = userEvent.setup()
    mockApi()
    renderAt(<BeachFinderPage />)
    await screen.findAllByRole('button', { name: /showing the overview/ })
    const filters = screen.getByRole('group', { name: 'Filter by region' })
    expect(within(filters).queryByRole('button', { name: /Your favorites/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Save Lido Key Beach to favorites' }))
    await user.click(within(filters).getByRole('button', { name: 'Your favorites (1)' }))
    const cards = screen.getAllByRole('button', { name: /showing the overview/ })
    expect(cards).toHaveLength(1)
    expect(cards[0]).toHaveAccessibleName(/^Lido Key Beach/)

    await user.click(screen.getByRole('button', { name: 'Remove Lido Key Beach from favorites' }))
    expect(screen.getByText(/No favorites yet/)).toBeInTheDocument()
  })
})
