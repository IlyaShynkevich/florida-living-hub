import { renderHook, waitFor } from '@testing-library/react'
import useFetch from './useFetch'
import { mockApi, jsonResponse, fixture } from '../test/utils'

describe('useFetch', () => {
  it('returns data and meta from the API', async () => {
    mockApi()
    const { result } = renderHook(() => useFetch('/api/beaches'))
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.data).toHaveLength(17)
    expect(result.current.meta).toEqual(fixture.meta)
    expect(result.current.error).toBeNull()
  })

  it('reports HTTP errors', async () => {
    mockApi(() => jsonResponse({ success: false }, 500))
    const { result } = renderHook(() => useFetch('/api/beaches'))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBe('Request failed: 500')
    expect(result.current.data).toBeNull()
  })

  it('reports network errors', async () => {
    mockApi(() => Promise.reject(new Error('Failed to fetch')))
    const { result } = renderHook(() => useFetch('/api/beaches'))
    await waitFor(() => expect(result.current.error).toBe('Failed to fetch'))
  })

  it('does nothing without a url', () => {
    const fetchFn = mockApi()
    const { result } = renderHook(() => useFetch(null))
    expect(result.current.loading).toBe(false)
    expect(fetchFn).not.toHaveBeenCalled()
  })
})
