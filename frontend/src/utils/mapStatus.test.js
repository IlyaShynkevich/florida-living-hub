import { countFlags, flagFor, sortForList, withCoordinates } from './mapStatus'

describe('mapStatus', () => {
  it('uses the beach flag and never invents one', () => {
    expect(flagFor({ status: 'Go' })).toBe('Go')
    expect(flagFor({ status: 'Avoid' })).toBe('Avoid')
    expect(flagFor({ status: null })).toBe('Unknown')
    expect(flagFor({ status: 'Maybe' })).toBe('Unknown')
    expect(flagFor(undefined)).toBe('Unknown')
  })

  it('counts beaches per flag', () => {
    const counts = countFlags([
      { status: 'Go' },
      { status: 'Go' },
      { status: 'Caution' },
      { status: null },
    ])
    expect(counts).toEqual({ Go: 2, Caution: 1, Avoid: 0, Unknown: 1 })
    expect(countFlags(null)).toEqual({ Go: 0, Caution: 0, Avoid: 0, Unknown: 0 })
  })

  it('drops beaches without coordinates', () => {
    const list = [
      { id: 'a', latitude: 27, longitude: -82 },
      { id: 'b', latitude: null, longitude: -82 },
    ]
    expect(withCoordinates(list).map((b) => b.id)).toEqual(['a'])
  })

  it('sorts best flag first, then by score', () => {
    const list = [
      { id: 'avoid', status: 'Avoid', beachScore: 90, latitude: 27 },
      { id: 'go-low', status: 'Go', beachScore: 70, latitude: 27 },
      { id: 'none', status: null, beachScore: null, latitude: 27 },
      { id: 'go-high', status: 'Go', beachScore: 88, latitude: 27 },
      { id: 'caution', status: 'Caution', beachScore: 60, latitude: 27 },
    ]
    expect(sortForList(list).map((b) => b.id)).toEqual([
      'go-high',
      'go-low',
      'caution',
      'avoid',
      'none',
    ])
  })
})
