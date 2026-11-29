import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ShareButton from './ShareButton'

const props = {
  title: 'Siesta Key Beach – Florida Living Hub',
  text: "Siesta Key Beach: today's flag is Go.",
  url: 'https://example.com/beaches/siesta-key',
}

describe('ShareButton', () => {
  it('opens the phone share sheet when there is one', async () => {
    const user = userEvent.setup()
    const share = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    try {
      render(<ShareButton {...props} />)
      await user.click(screen.getByRole('button', { name: 'Share' }))
      expect(share).toHaveBeenCalledWith(props)
    } finally {
      delete navigator.share
    }
  })

  it('copies the link when there is no share sheet', async () => {
    const user = userEvent.setup()
    render(<ShareButton {...props} />)
    await user.click(screen.getByRole('button', { name: 'Share' }))
    expect(await navigator.clipboard.readText()).toBe(props.url)
    expect(screen.getByRole('button', { name: 'Link copied' })).toBeInTheDocument()
  })

  it('shows the link to copy by hand when copying is blocked', async () => {
    const user = userEvent.setup()
    render(<ShareButton {...props} />)
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    await user.click(screen.getByRole('button', { name: 'Share' }))
    expect(screen.getByRole('textbox', { name: 'Link to copy' })).toHaveValue(props.url)
  })
})
