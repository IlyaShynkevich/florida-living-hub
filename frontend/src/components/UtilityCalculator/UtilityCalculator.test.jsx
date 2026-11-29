import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UtilityCalculator from './UtilityCalculator'
import { mockApi, jsonResponse } from '../../test/utils'

const RESULT = {
  success: true,
  data: {
    city: 'Miami',
    apartmentSize: '2 Bedroom',
    numberOfPeople: 3,
    estimates: { electricity: 165, water: 52, internet: 0, total: 217 },
    disclaimer: 'These are rough estimates and should not be treated as exact prices.',
  },
}

describe('UtilityCalculator', () => {
  it('posts the form and shows the estimate', async () => {
    const user = userEvent.setup()
    const fetchFn = mockApi((url) =>
      url.endsWith('/api/utility-estimate') ? jsonResponse(RESULT) : undefined
    )
    const { container } = render(<UtilityCalculator />)
    const [city, size] = container.querySelectorAll('select')
    await user.selectOptions(city, 'Miami')
    await user.selectOptions(size, '2 Bedroom')
    const people = container.querySelector('input[name="numberOfPeople"]')
    await user.clear(people)
    await user.type(people, '3')
    await user.click(screen.getByLabelText(/Include Internet/))
    await user.click(screen.getByRole('button', { name: 'Calculate Estimate' }))

    expect(
      await screen.findByText(/Estimated Monthly Utilities – Miami, 2 Bedroom/)
    ).toBeInTheDocument()
    expect(screen.getByText('$217/mo')).toBeInTheDocument()
    expect(screen.queryByText(/Internet$/)).not.toBeInTheDocument()

    const [url, init] = fetchFn.mock.calls[0]
    expect(url).toBe('/api/utility-estimate')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      city: 'Miami',
      apartmentSize: '2 Bedroom',
      numberOfPeople: 3,
      internetNeeded: false,
    })
  })

  it('shows the server error message', async () => {
    const user = userEvent.setup()
    mockApi(() => jsonResponse({ success: false, message: 'Number of people must be 1–5' }, 400))
    render(<UtilityCalculator />)
    await user.click(screen.getByRole('button', { name: 'Calculate Estimate' }))
    expect(await screen.findByText(/Number of people must be 1–5/)).toBeInTheDocument()
  })

  it('disables the button while calculating', async () => {
    const user = userEvent.setup()
    let resolve
    mockApi(
      () =>
        new Promise((r) => {
          resolve = r
        })
    )
    render(<UtilityCalculator />)
    await user.click(screen.getByRole('button', { name: 'Calculate Estimate' }))
    expect(screen.getByRole('button', { name: 'Calculating...' })).toBeDisabled()
    resolve({ ok: true, status: 200, json: () => Promise.resolve(RESULT) })
    expect(await screen.findByText('$217/mo')).toBeInTheDocument()
  })
})
