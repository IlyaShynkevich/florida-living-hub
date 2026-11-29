// Every route renders inside the real App shell (navbar, footer, bottom nav)
// with the API faked from the saved fixture.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { mockApi } from './test/utils'

function renderApp(path) {
  window.history.pushState({}, '', path)
  return render(<App />)
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mockApi()
})

const PAGES = [
  ['/', /Is your beach good today\?/],
  ['/beach-finder', 'Beach Finder'],
  ['/beaches/siesta-key', 'Siesta Key Beach'],
  ['/calculator', 'Florida utility costs'],
  ['/about', 'About Florida Living Hub'],
  ['/privacy', 'Privacy Policy'],
  ['/terms', 'Terms of Use'],
  ['/safety', 'Beach safety disclaimer'],
  ['/contact', 'Contact us'],
]

describe('App routes', () => {
  it.each(PAGES)('%s renders its page title', async (path, title) => {
    renderApp(path)
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content'
    )
  })

  it('old /beaches link redirects to the Beach Finder', async () => {
    renderApp('/beaches')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Beach Finder' })
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/beach-finder')
  })

  it('footer links reach every legal page and contact', async () => {
    renderApp('/')
    const footer = screen.getByRole('contentinfo')
    const legal = within(footer).getByRole('navigation', { name: 'Legal' })
    expect(within(legal).getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
    expect(within(legal).getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms')
    expect(within(legal).getByRole('link', { name: 'Beach safety' })).toHaveAttribute(
      'href',
      '/safety'
    )
    expect(within(footer).getByRole('link', { name: 'Contact' })).toHaveAttribute(
      'href',
      '/contact'
    )
  })

  it('bottom nav switches pages and marks the active tab', async () => {
    const user = userEvent.setup()
    renderApp('/')
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    // Compare is one tap away on phones, not hidden in the footer
    expect(within(nav).getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare')
    await user.click(within(nav).getByRole('link', { name: 'Utility' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Florida utility costs' })
    ).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Utility' })).toHaveAttribute(
      'aria-current',
      'page'
    )
  })
})
