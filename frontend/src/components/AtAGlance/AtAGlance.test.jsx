import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import AtAGlance from './AtAGlance'
import { beach } from '../../test/utils'

const show = (b) =>
  render(
    <MemoryRouter>
      <AtAGlance beach={b} />
    </MemoryRouter>
  )

describe('AtAGlance', () => {
  it('shows the score, the flag and the main reason first', () => {
    const b = beach('siesta-key')
    show(b)
    const card = screen.getByRole('region', { name: 'Today at a glance' })
    expect(within(card).getByText(String(b.recommendation.score))).toBeInTheDocument()
    expect(
      within(card).getByRole('img', { name: 'Beach flag status: Caution' })
    ).toBeInTheDocument()
    expect(within(card).getByText(/high rip current risk/)).toBeInTheDocument()
  })

  it('gives every meter a value and a plain word', () => {
    show(beach('siesta-key'))
    const meters = within(screen.getByRole('list', { name: "Today's conditions" })).getAllByRole(
      'listitem'
    )
    expect(meters).toHaveLength(7)
    expect(meters[0]).toHaveTextContent(/Rip current\s*High\s*Stay out of the water/)
    expect(meters[1]).toHaveTextContent(/UV index\s*4\.6\s*Moderate/)
    expect(meters[2]).toHaveTextContent(/Wind\s*7 mph\s*Calm/)
    expect(meters[6]).toHaveTextContent(/Red tide\s*Not present\s*FWC sample from/)
  })

  it('says when FWC has no recent sample instead of claiming no red tide', () => {
    show({ ...beach('clearwater-beach'), redTide: { status: 'no-recent-sample' } })
    expect(screen.getByText('No recent sample')).toBeInTheDocument()
    expect(screen.queryByText('Not present')).toBeNull()
  })

  it('shows dashes and no score when live weather is missing', () => {
    const b = beach('siesta-key')
    show({
      ...b,
      uvIndex: null,
      windSpeed: null,
      liveDataError: 'Live weather could not be retrieved.',
      recommendation: { ...b.recommendation, score: null },
    })
    expect(screen.getAllByText('–').length).toBeGreaterThanOrEqual(3)
    expect(screen.getByText('Waiting for live weather')).toBeInTheDocument()
    expect(screen.getAllByText('No data').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be retrieved/)
  })
})
