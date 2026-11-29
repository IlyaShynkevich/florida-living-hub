import { describe, expect, it } from 'vitest'
import { flagTone, rainLevel, ripLevel, uvLevel, waterLevel, waveLevel, windLevel } from './glance'

describe('glance levels', () => {
  it('uses the WHO/EPA UV bands', () => {
    expect(uvLevel(2.9).verdict).toBe('Low')
    expect(uvLevel(4.6)).toMatchObject({ verdict: 'Moderate', tone: 'fair' })
    expect(uvLevel(7).verdict).toBe('High')
    expect(uvLevel(9).verdict).toBe('Very high')
    expect(uvLevel(12)).toMatchObject({ verdict: 'Extreme', pct: 1 })
  })

  it('places each value on its meter', () => {
    expect(windLevel(15).pct).toBeCloseTo(0.5)
    expect(waveLevel(3).pct).toBeCloseTo(0.5)
    expect(waterLevel(75).pct).toBeCloseTo(0.5)
    expect(rainLevel(10).pct).toBeCloseTo(0.1)
  })

  it('names the conditions in plain words', () => {
    expect(windLevel(7).verdict).toBe('Calm')
    expect(windLevel(22).verdict).toBe('Very windy')
    expect(waveLevel(1.5).verdict).toBe('Calm water')
    expect(waveLevel(4.5).verdict).toBe('Rough')
    expect(waterLevel(72).verdict).toBe('Cool')
    expect(rainLevel(60).verdict).toBe('Likely')
  })

  it('shows no data, never a guess, when a value is missing', () => {
    for (const fn of [uvLevel, windLevel, waveLevel, waterLevel, rainLevel]) {
      expect(fn(null)).toEqual({ verdict: 'No data', tone: 'none', pct: null })
    }
  })

  it('never turns "no NWS alert" into "low rip current risk"', () => {
    expect(ripLevel({ status: 'alert', risk: 'High' })).toMatchObject({ tone: 'bad', steps: 3 })
    expect(ripLevel({ status: 'alert', risk: 'Moderate' })).toMatchObject({ steps: 2 })
    expect(ripLevel({ status: 'no-alert' })).toEqual({
      verdict: 'No warning',
      tone: 'none',
      steps: 0,
    })
    expect(ripLevel(undefined).verdict).toBe('Unavailable')
  })

  it('colours the gauge by the flag, not the raw number', () => {
    expect(flagTone('Go')).toBe('good')
    expect(flagTone('Caution')).toBe('poor')
    expect(flagTone('Avoid')).toBe('bad')
    expect(flagTone(undefined)).toBe('none')
  })
})
