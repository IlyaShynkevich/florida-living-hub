import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BeachScore from './BeachScore/BeachScore'
import StatusBadge from './StatusBadge/StatusBadge'
import SafetyDisclaimer from './SafetyDisclaimer/SafetyDisclaimer'
import BeachAlerts from './BeachAlerts/BeachAlerts'
import BeachAmenities from './BeachAmenities/BeachAmenities'
import TodayAtBeach from './TodayAtBeach/TodayAtBeach'
import OfficialSources from './OfficialSources/OfficialSources'
import BestTimeToGo from './BestTimeToGo/BestTimeToGo'
import { beach } from '../test/utils'

const inRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('BeachScore', () => {
  it('shows the number out of 100', () => {
    render(<BeachScore score={84} />)
    expect(screen.getByText('84')).toBeInTheDocument()
    expect(screen.getByText('/100')).toBeInTheDocument()
  })
  it('shows an en dash, never 0, when there is no score', () => {
    render(<BeachScore score={null} />)
    expect(screen.getByText('–')).toBeInTheDocument()
    expect(screen.queryByText('/100')).not.toBeInTheDocument()
    expect(screen.getByText('Waiting for live weather')).toBeInTheDocument()
  })
})

describe('StatusBadge', () => {
  it.each(['Go', 'Caution', 'Avoid'])('labels the %s flag for screen readers', (status) => {
    render(<StatusBadge status={status} />)
    expect(screen.getByRole('img', { name: `Beach flag status: ${status}` })).toHaveTextContent(
      status
    )
  })
  it('renders nothing without a status', () => {
    const { container } = render(<StatusBadge status={null} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('can hide the text label', () => {
    render(<StatusBadge status="Go" showLabel={false} />)
    expect(screen.getByRole('img')).not.toHaveTextContent('Go')
  })
})

describe('SafetyDisclaimer', () => {
  it('always links to the full safety page', () => {
    inRouter(<SafetyDisclaimer />)
    expect(screen.getByRole('link', { name: /full safety disclaimer/i })).toHaveAttribute(
      'href',
      '/safety'
    )
  })
  it('shows freshness when live', () => {
    inRouter(<SafetyDisclaimer liveData={{ status: 'live', ageMinutes: 5 }} />)
    expect(screen.getByText(/updated 5 min ago/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
  it.each([
    ['stale', /not refreshing/],
    ['typical', /typical for June/],
    ['unavailable', /unavailable/],
  ])('raises an alert when the feed is %s', (status, text) => {
    inRouter(<SafetyDisclaimer liveData={{ status, typicalMonth: 'June' }} />)
    expect(screen.getByRole('alert')).toHaveTextContent(text)
  })
  it('NWS fallback is live data, not an alert', () => {
    inRouter(<SafetyDisclaimer liveData={{ status: 'fallback' }} />)
    expect(screen.getByText(/National Weather Service/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('BeachAlerts', () => {
  it('renders nothing when there are no alerts', () => {
    const { container } = render(<BeachAlerts alerts={[]} status="live" />)
    expect(container).toBeEmptyDOMElement()
  })
  it('lists each active alert with what to do', () => {
    const siesta = beach('siesta-key')
    render(<BeachAlerts alerts={siesta.alerts} status="live" />)
    expect(screen.getByText('⚠️ Rip Current Statement')).toBeInTheDocument()
    expect(screen.getByText(/Swim near a lifeguard/)).toBeInTheDocument()
  })
  it('says so when alerts could not be checked', () => {
    render(<BeachAlerts alerts={[]} status="unavailable" />)
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be checked/)
  })
})

describe('BeachAmenities', () => {
  it('shows all seven amenity rows and official sources', () => {
    const b = beach('siesta-key')
    render(<BeachAmenities amenities={b.amenities} />)
    for (const label of [
      'Parking',
      'Restrooms',
      'Showers',
      'Lifeguards',
      'Dogs',
      'Accessibility',
      'Food',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    const links = screen.getAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
    for (const a of links) expect(a.getAttribute('href')).toMatch(/^https:\/\//)
  })
  it('shows "Not confirmed" for unknown values instead of guessing', () => {
    render(<BeachAmenities amenities={{ parking: { status: 'unknown' }, sources: [] }} />)
    expect(screen.getAllByText('Not confirmed')).toHaveLength(7)
  })
  it('renders nothing without data', () => {
    const { container } = render(<BeachAmenities amenities={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('TodayAtBeach', () => {
  it('shows sunrise, sunset and waves', () => {
    render(<TodayAtBeach today={beach('lido-key').today} />)
    expect(screen.getByText('Sunrise')).toBeInTheDocument()
    expect(screen.getByText('Sunset')).toBeInTheDocument()
    expect(screen.getByText(/1\.5 ft/)).toBeInTheDocument()
  })
  it('explains when live sun and tide data is missing', () => {
    render(<TodayAtBeach today={null} />)
    expect(screen.getByRole('alert')).toHaveTextContent(/unavailable/)
  })
})

describe('OfficialSources', () => {
  it('links to official sites in a new tab', () => {
    render(<OfficialSources sources={beach('naples-pier').officialSources} />)
    const links = screen.getAllByRole('link')
    expect(links.length).toBeGreaterThanOrEqual(4)
    for (const a of links) {
      expect(a.getAttribute('href')).toMatch(/^https:\/\//)
      expect(a).toHaveAttribute('target', '_blank')
      expect(a.getAttribute('rel')).toMatch(/noopener/)
    }
  })
})

describe('BestTimeToGo', () => {
  it('warns to stay out of the water during a high rip current', () => {
    render(
      <BestTimeToGo uvIndex={3} heatRisk="Low" weatherCondition="Sunny" ripCurrentRisk="High" />
    )
    expect(screen.getByText('Anytime today')).toBeInTheDocument()
    expect(screen.getByText(/stay out of the water/)).toBeInTheDocument()
  })
})
