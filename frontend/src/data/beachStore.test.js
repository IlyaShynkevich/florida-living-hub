import { fixture, mockApi, jsonResponse } from '../test/utils'
import {
  fetchLiveBeaches,
  fetchSnapshot,
  findKnownBeach,
  readSaved,
  MAX_SAVED_AGE_MS,
  SNAPSHOT_URL,
} from './beachStore'

const SAVED_KEY = 'flh-beaches-v1'

describe('beachStore', () => {
  it('shares one request between callers and saves the result in the browser', async () => {
    const fetchFn = mockApi()
    const [a, b] = await Promise.all([fetchLiveBeaches(), fetchLiveBeaches()])
    expect(a).toBe(b)
    expect(fetchFn.mock.calls.filter(([u]) => String(u).endsWith('/api/beaches'))).toHaveLength(1)
    expect(a.data).toHaveLength(fixture.data.length)
    expect(readSaved().data).toHaveLength(fixture.data.length)
  })

  it('reuses fresh live data instead of asking again, unless forced', async () => {
    const fetchFn = mockApi()
    await fetchLiveBeaches()
    await fetchLiveBeaches()
    await fetchLiveBeaches({ force: true })
    expect(fetchFn.mock.calls.filter(([u]) => String(u).endsWith('/api/beaches'))).toHaveLength(2)
  })

  it('reports a failed request and lets the next call try again', async () => {
    let fail = true
    mockApi((url) => (url.endsWith('/api/beaches') && fail ? jsonResponse({}, 503) : undefined))
    await expect(fetchLiveBeaches()).rejects.toThrow('Request failed: 503')
    fail = false
    await expect(fetchLiveBeaches()).resolves.toHaveProperty('data')
  })

  it('ignores saved data that is too old or broken', () => {
    localStorage.setItem(
      SAVED_KEY,
      JSON.stringify({ data: fixture.data, savedAt: Date.now() - MAX_SAVED_AGE_MS - 1000 })
    )
    expect(readSaved()).toBeNull()
    localStorage.setItem(SAVED_KEY, '{not json')
    expect(readSaved()).toBeNull()
  })

  it('reads the GitHub snapshot and rejects an old one', async () => {
    expect(SNAPSHOT_URL).toBeTruthy()
    let savedAt = new Date().toISOString()
    mockApi((url) =>
      url === SNAPSHOT_URL ? jsonResponse({ savedAt, response: fixture }) : undefined
    )
    const snap = await fetchSnapshot()
    expect(snap.data).toHaveLength(fixture.data.length)
    expect(snap.savedAt).toBe(Date.parse(savedAt))

    savedAt = new Date(Date.now() - MAX_SAVED_AGE_MS - 60000).toISOString()
    expect(await fetchSnapshot()).toBeNull()
  })

  it('treats a missing snapshot as no snapshot', async () => {
    mockApi((url) => (url === SNAPSHOT_URL ? jsonResponse({}, 404) : undefined))
    expect(await fetchSnapshot()).toBeNull()
  })

  it('finds a beach already loaded, for an instant detail page', async () => {
    expect(findKnownBeach('lido-key')).toBeNull()
    mockApi()
    await fetchLiveBeaches()
    expect(findKnownBeach('lido-key').beach.name).toBe(
      fixture.data.find((b) => b.id === 'lido-key').name
    )
    expect(findKnownBeach('nope')).toBeNull()
  })
})
