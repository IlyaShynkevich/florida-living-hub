import { calcBestTimeToGo } from './bestTimeToGo'

describe('calcBestTimeToGo', () => {
  it('stormy is never recommended', () => {
    expect(
      calcBestTimeToGo({ uvIndex: 2, heatRisk: 'Low', weatherCondition: 'Stormy' }).severity
    ).toBe('avoid')
  })
  it('rainy says to check for clearing', () => {
    expect(
      calcBestTimeToGo({ uvIndex: 2, heatRisk: 'Low', weatherCondition: 'Rainy' }).window
    ).toBe('Check for clearing')
  })
  it('extreme UV means early morning', () => {
    const r = calcBestTimeToGo({ uvIndex: 11, heatRisk: 'Low', weatherCondition: 'Sunny' })
    expect(r.window).toMatch(/Early morning/)
    expect(r.reason).toMatch(/extreme/)
  })
  it('high UV with extreme heat means early morning too', () => {
    expect(
      calcBestTimeToGo({ uvIndex: 9, heatRisk: 'Extreme', weatherCondition: 'Sunny' }).window
    ).toMatch(/Early morning/)
  })
  it('high UV and high heat is a caution', () => {
    const r = calcBestTimeToGo({ uvIndex: 8, heatRisk: 'High', weatherCondition: 'Sunny' })
    expect(r.window).toBe('Morning or late afternoon')
    expect(r.severity).toBe('caution')
  })
  it('high UV alone is a mild caution', () => {
    expect(
      calcBestTimeToGo({ uvIndex: 8, heatRisk: 'Low', weatherCondition: 'Sunny' }).severity
    ).toBe('mild-caution')
  })
  it('heat alone suggests morning or evening', () => {
    expect(
      calcBestTimeToGo({ uvIndex: 3, heatRisk: 'High', weatherCondition: 'Sunny' }).window
    ).toBe('Morning or evening')
  })
  it('mild conditions are good anytime', () => {
    expect(
      calcBestTimeToGo({ uvIndex: 3, heatRisk: 'Low', weatherCondition: 'Sunny' })
    ).toMatchObject({
      window: 'Anytime today',
      severity: 'good',
    })
  })
  it('missing heat risk is treated as Moderate, not as extreme', () => {
    expect(
      calcBestTimeToGo({ uvIndex: 3, heatRisk: null, weatherCondition: 'Sunny' }).severity
    ).toBe('good')
  })
})
