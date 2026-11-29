import { rowMarks, summarize, COMPARE_GROUPS } from './compareRows'

const row = (label) => COMPARE_GROUPS.flatMap((g) => g.rows).find((r) => r.label === label)

describe('compare highlights', () => {
  it('lower wind is better, higher score is better', () => {
    expect(rowMarks(row('Wind'), [{ windSpeed: 5 }, { windSpeed: 12 }])).toEqual([
      'better',
      'worse',
    ])
    expect(rowMarks(row('Beach Day Score'), [{ beachScore: 60 }, { beachScore: 90 }])).toEqual([
      'worse',
      'better',
    ])
  })

  it('with three beaches the middle one is plain and ties share a mark', () => {
    expect(rowMarks(row('UV index'), [{ uvIndex: 3 }, { uvIndex: 5 }, { uvIndex: 8 }])).toEqual([
      'better',
      null,
      'worse',
    ])
    expect(rowMarks(row('UV index'), [{ uvIndex: 3 }, { uvIndex: 3 }, { uvIndex: 8 }])).toEqual([
      'better',
      'better',
      'worse',
    ])
  })

  it('never marks equal, missing or uncomparable values', () => {
    expect(rowMarks(row('Wind'), [{ windSpeed: 7 }, { windSpeed: 7 }])).toEqual([null, null])
    expect(rowMarks(row('Wind'), [{ windSpeed: null }, { windSpeed: 7 }])).toEqual([null, null])
    expect(rowMarks(row('Sunrise'), [{}, {}])).toEqual([null, null])
    const tide = (status, level) => ({ redTide: { status, level } })
    expect(
      rowMarks(row('Red tide (FWC)'), [tide('no-recent-sample'), tide('sampled', 'high')])
    ).toEqual([null, null])
  })

  it('marks red tide only between sampled beaches, lower level is better', () => {
    const tide = (level) => ({ redTide: { status: 'sampled', level } })
    expect(rowMarks(row('Red tide (FWC)'), [tide('not-present'), tide('medium')])).toEqual([
      'better',
      'worse',
    ])
  })

  it('ranks flags, rip current, parking and amenities sensibly', () => {
    expect(rowMarks(row('Beach flag'), [{ status: 'Go' }, { status: 'Avoid' }])).toEqual([
      'better',
      'worse',
    ])
    expect(
      rowMarks(row('Rip current (NWS)'), [
        { ripCurrent: { status: 'alert', risk: 'High' } },
        { ripCurrent: { status: 'no-alert' } },
      ])
    ).toEqual(['worse', 'better'])
    expect(
      rowMarks(row('Rip current (NWS)'), [
        { ripCurrent: { status: 'unavailable' } },
        { ripCurrent: { status: 'no-alert' } },
      ])
    ).toEqual([null, null])
    expect(
      rowMarks(row('Parking difficulty'), [
        { parkingDifficulty: 'Easy' },
        { parkingDifficulty: 'Difficult' },
      ])
    ).toEqual(['better', 'worse'])
    expect(
      rowMarks(row('Parking'), [
        { amenities: { parking: { status: 'paid' } } },
        { amenities: { parking: { status: 'free' } } },
      ])
    ).toEqual(['worse', 'better'])
    expect(
      rowMarks(row('Lifeguards'), [
        { amenities: { lifeguards: { status: 'unknown' } } },
        { amenities: { lifeguards: { status: 'yes' } } },
      ])
    ).toEqual([null, null])
  })

  it('air temperature closest to 82°F is better', () => {
    expect(
      rowMarks(row('Air temperature'), [{ airTemperature: 95 }, { airTemperature: 80 }])
    ).toEqual(['worse', 'better'])
  })

  it('counts better and worse rows per beach', () => {
    const totals = summarize([
      { windSpeed: 5, uvIndex: 2, beachScore: 90 },
      { windSpeed: 10, uvIndex: 6, beachScore: 70 },
    ])
    expect(totals[0]).toMatchObject({ better: 3, worse: 0 })
    expect(totals[1]).toMatchObject({ better: 0, worse: 3 })
  })
})
