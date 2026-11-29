import { formatAge } from './formatAge'

describe('formatAge', () => {
  const now = Date.parse('2026-06-01T12:00:00Z')
  it('says minutes, then hours', () => {
    expect(formatAge(now - 10 * 1000, now)).toBe('just now')
    expect(formatAge(now - 12 * 60000, now)).toBe('12 min ago')
    expect(formatAge(now - 3 * 3600000, now)).toBe('3 h ago')
  })
})
