import { formatBeachTime as rawTime, formatBeachDateTime as rawDateTime } from './formatTime'

// Some Node/ICU versions put a narrow no-break space before AM/PM.
const plain = (s) => s.replace(/\s/g, ' ')
const formatBeachTime = (v) => plain(rawTime(v))
const formatBeachDateTime = (v) => plain(rawDateTime(v))

describe('formatTime', () => {
  it('shows times in Florida (Eastern) time, whatever the device zone', () => {
    // 12:02 UTC in November = 7:02 AM EST
    expect(formatBeachTime('2026-11-29T12:02:00.000Z')).toBe('7:02 AM')
    // 16:30 UTC in July = 12:30 PM EDT
    expect(formatBeachTime('2026-07-04T16:30:00.000Z')).toBe('12:30 PM')
  })
  it('includes the weekday for date-times', () => {
    expect(formatBeachDateTime('2026-11-29T22:38:00.000Z')).toBe('Sun 5:38 PM')
  })
  it('shows an en dash for missing or bad values', () => {
    for (const v of [null, undefined, '', 'not a date']) {
      expect(formatBeachTime(v)).toBe('–')
      expect(formatBeachDateTime(v)).toBe('–')
    }
  })
})
