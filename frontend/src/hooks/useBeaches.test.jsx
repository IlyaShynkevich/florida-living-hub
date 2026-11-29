import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HeroBeachSwitcher from '../components/HeroBeachSwitcher/HeroBeachSwitcher'
import BeachFinderPage from '../pages/BeachFinderPage'
import BeachDetailPage from '../pages/BeachDetailPage'
import { mockApi, jsonResponse, fixture, renderAt } from '../test/utils'
import { SNAPSHOT_URL } from '../data/beachStore'

const SAVED_KEY = 'flh-beaches-v1'
const never = () => new Promise(() => {})

function saveInBrowser(minutesAgo) {
  localStorage.setItem(
    SAVED_KEY,
    JSON.stringify({
      data: fixture.data,
      meta: fixture.meta,
      savedAt: Date.now() - minutesAgo * 60000,
    })
  )
}

describe('fast first paint with saved beach data', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))

  it('shows beaches saved on an earlier visit at once, labeled with their age', async () => {
    saveInBrowser(20)
    mockApi((url) => (url.endsWith('/api/beaches') ? never() : undefined))
    renderAt(<HeroBeachSwitcher />)
    expect(screen.getByAltText(/Siesta Key Beach/)).toBeInTheDocument()
    expect(screen.getByText(/Saved conditions from 20 min ago/)).toBeInTheDocument()
    expect(screen.getByText(/Getting live data/)).toBeInTheDocument()
  })

  it('swaps in live data and drops the saved label when the backend answers', async () => {
    saveInBrowser(20)
    mockApi()
    renderAt(<HeroBeachSwitcher />)
    await screen.findByAltText(/Siesta Key Beach/)
    await vi.waitFor(() => expect(screen.queryByText(/Saved conditions/)).not.toBeInTheDocument())
  })

  it('keeps saved data with a retry when the backend fails', async () => {
    const user = userEvent.setup()
    saveInBrowser(45)
    let down = true
    mockApi((url) => (url.endsWith('/api/beaches') && down ? jsonResponse({}, 503) : undefined))
    renderAt(<BeachFinderPage />)
    expect(await screen.findByText(/Live data could not load/)).toBeInTheDocument()
    expect(screen.getByText(/Saved conditions from 45 min ago/)).toBeInTheDocument()
    expect(screen.queryByText(/Could not load beach data/)).not.toBeInTheDocument()
    down = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await vi.waitFor(() => expect(screen.queryByText(/Saved conditions/)).not.toBeInTheDocument())
  })

  it('shows the GitHub snapshot while a slow backend wakes up', async () => {
    const savedAt = new Date(Date.now() - 10 * 60000).toISOString()
    mockApi((url) => {
      if (url.endsWith('/api/beaches')) return never()
      if (url === SNAPSHOT_URL) return jsonResponse({ savedAt, response: fixture })
      return undefined
    })
    renderAt(<HeroBeachSwitcher />)
    expect(screen.getByText(/Waking up/)).toBeInTheDocument()
    expect(
      await screen.findByAltText(/Siesta Key Beach/, {}, { timeout: 3000 })
    ).toBeInTheDocument()
    expect(screen.getByText(/Saved conditions from 10 min ago/)).toBeInTheDocument()
  })

  it('shows a skeleton, not a blank page, while Beach Finder loads', () => {
    mockApi((url) => (url.endsWith('/api/beaches') ? never() : undefined))
    renderAt(<BeachFinderPage />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading beaches...')
  })

  it('opens a beach page instantly when the beach is already known', async () => {
    saveInBrowser(5)
    mockApi((url) => (url.includes('/api/beaches/') ? never() : undefined))
    renderAt(<BeachDetailPage />, { path: '/beaches/lido-key', route: '/beaches/:id' })
    const lido = fixture.data.find((b) => b.id === 'lido-key')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(lido.name)
    expect(screen.getByText(/Saved conditions from 5 min ago/)).toBeInTheDocument()
  })
})
