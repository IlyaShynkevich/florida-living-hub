import { render, screen, within } from '@testing-library/react'
import BeachDayTimeline from './BeachDayTimeline'
import { shortHour, windowLabel } from '../../utils/timelineFormat'

// 2026-07-01, Florida on EDT (UTC-4): local hour h = UTC h + 4.
const at = (h) => new Date(Date.UTC(2026, 6, 1, h + 4)).toISOString()
const row = (h, quality, extra = {}) => ({
  at: at(h),
  temp: 84,
  uv: 5,
  wind: 8,
  rain: 10,
  sky: 'Sunny',
  quality,
  reasons: [],
  ...extra,
})

const timeline = {
  hours: [
    row(8, 'great'),
    row(9, 'great'),
    row(10, 'great'),
    row(11, 'ok', { uv: 9, reasons: ['Strong sun'] }),
    row(12, 'poor', { sky: 'Stormy', rain: 70, reasons: ['Storms'] }),
    row(13, 'great'),
  ],
  best: { start: at(8), end: at(11), hours: 3, quality: 'great' },
}

describe('timelineFormat', () => {
  it('labels hours in beach time', () => {
    expect(shortHour(at(8))).toBe('8a')
    expect(shortHour(at(12))).toBe('12p')
    expect(shortHour(at(15))).toBe('3p')
    expect(windowLabel(at(8), at(11))).toBe('8 am – 11 am')
  })
})

describe('BeachDayTimeline', () => {
  it('shows the best time in big text and one column per hour', () => {
    render(<BeachDayTimeline timeline={timeline} now={Date.parse(at(7))} />)
    expect(screen.getByTestId('best-time')).toHaveTextContent('Best time today: 8 am – 11 am')
    const strip = screen.getByRole('list', { name: 'Hour by hour' })
    const hours = within(strip).getAllByRole('listitem')
    expect(hours).toHaveLength(6)
    expect(hours.map((h) => h.dataset.quality)).toEqual([
      'great',
      'great',
      'great',
      'ok',
      'poor',
      'great',
    ])
  })

  it('describes each hour for screen readers', () => {
    render(<BeachDayTimeline timeline={timeline} now={Date.parse(at(7))} />)
    expect(
      screen.getByRole('listitem', {
        name: '12p: Poor 84°F 70% rain wind 8 mph UV 5 (Storms)',
      })
    ).toBeInTheDocument()
  })

  it('fades hours that are over and trims the best window to now', () => {
    render(<BeachDayTimeline timeline={timeline} now={Date.parse(at(9)) + 20 * 60e3} />)
    const hours = within(screen.getByRole('list', { name: 'Hour by hour' })).getAllByRole(
      'listitem'
    )
    expect(hours[0].className).toMatch(/past/)
    expect(hours[1].className).toMatch(/current/)
    expect(hours[1]).toHaveTextContent('Now')
    expect(screen.getByTestId('best-time')).toHaveTextContent('9 am – 11 am')
  })

  it('says so when no good hours are left', () => {
    render(<BeachDayTimeline timeline={{ ...timeline, best: null }} now={Date.parse(at(7))} />)
    expect(screen.getByTestId('best-time')).toHaveTextContent('No good beach hours left today.')
  })

  it('says daylight is over after the last hour', () => {
    render(<BeachDayTimeline timeline={timeline} now={Date.parse(at(20))} />)
    expect(screen.getByTestId('best-time')).toHaveTextContent(
      'Daylight is over. Check back tomorrow.'
    )
  })

  it('renders nothing without a timeline (typical or missing weather)', () => {
    const { container } = render(<BeachDayTimeline timeline={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
