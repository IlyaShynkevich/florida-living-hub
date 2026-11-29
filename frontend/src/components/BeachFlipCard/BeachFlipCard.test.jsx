import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BeachFlipCard from './BeachFlipCard'
import { beach, renderAt } from '../../test/utils'

describe('BeachFlipCard', () => {
  it('shows the overview and links to the detail page', () => {
    const b = beach('lido-key')
    renderAt(<BeachFlipCard beach={b} />)
    expect(screen.getAllByRole('heading', { name: b.name })).toHaveLength(2)
    expect(screen.getByAltText(`${b.name} shoreline`)).toHaveAttribute('src', b.imageUrl)
    const links = screen.getAllByRole('link', { name: /View Details/ })
    for (const l of links) expect(l).toHaveAttribute('href', '/beaches/lido-key')
    expect(screen.getByText('Live Weather')).toBeInTheDocument()
  })

  it('flips with a click and with the keyboard', async () => {
    const user = userEvent.setup()
    renderAt(<BeachFlipCard beach={beach('lido-key')} />)
    const card = screen.getByRole('button', { name: /showing the overview/ })
    expect(card).toHaveAttribute('aria-pressed', 'false')
    await user.click(card)
    expect(card).toHaveAttribute('aria-pressed', 'true')
    expect(card).toHaveAccessibleName(/showing today's conditions/)
    card.focus()
    await user.keyboard('{Enter}')
    expect(card).toHaveAttribute('aria-pressed', 'false')
    await user.keyboard(' ')
    expect(card).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows rip current alerts on the back', () => {
    renderAt(<BeachFlipCard beach={beach('siesta-key')} />)
    expect(screen.getByText(/Rip Current: High/)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Rip Current Statement')
  })

  it('shows dashes, never zeros, for missing weather', () => {
    const b = beach('lido-key', {
      airTemperature: null,
      waterTemperature: null,
      windSpeed: null,
      uvIndex: null,
      beachScore: null,
      dataStatus: 'unavailable',
      liveDataError: 'Live weather data could not be retrieved from Open-Meteo.',
    })
    renderAt(<BeachFlipCard beach={b} />)
    expect(screen.getByText('Weather Unavailable')).toBeInTheDocument()
    expect(screen.getAllByText('–°F')).toHaveLength(2)
    expect(screen.getByText('– mph')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be retrieved/)
  })
})
