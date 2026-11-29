import { redTideRank, redTideView, sampleDate } from './redTide'

const sampled = (level, label) => ({
  status: 'sampled',
  level,
  label,
  sampledOn: '2026-11-16',
  location: 'Siesta Beach',
})

describe('redTideView', () => {
  it('shows the FWC level, date and place', () => {
    expect(redTideView(sampled('not-present', 'Not present'))).toEqual({
      short: 'Not present',
      tone: 'good',
      detail: 'FWC sample from Nov 16 at Siesta Beach.',
    })
    expect(redTideView(sampled('low', 'Low')).tone).toBe('caution')
    expect(redTideView(sampled('high', 'High')).tone).toBe('danger')
  })

  it('never turns missing data into "none"', () => {
    expect(redTideView({ status: 'no-recent-sample' }).short).toBe('No recent sample')
    expect(redTideView({ status: 'unavailable' }).short).toBe('Unavailable')
    expect(redTideView(undefined).short).toBe('Unavailable')
  })

  it('formats the sample date without shifting the day', () => {
    expect(sampleDate('2026-11-16')).toBe('Nov 16')
    expect(sampleDate(null)).toBe('')
  })

  it('ranks only sampled beaches for comparisons', () => {
    expect(redTideRank({ redTide: sampled('not-present') })).toBe(0)
    expect(redTideRank({ redTide: sampled('medium') })).toBe(3)
    expect(redTideRank({ redTide: { status: 'no-recent-sample' } })).toBeNull()
  })
})
