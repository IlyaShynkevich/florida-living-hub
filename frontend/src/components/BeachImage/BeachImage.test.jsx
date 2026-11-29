import { render, screen, fireEvent } from '@testing-library/react'
import BeachImage from './BeachImage'
import { webpSrcSet } from './beachImage'

describe('BeachImage', () => {
  it('offers small WebP copies of beach photos', () => {
    expect(webpSrcSet('/images/beaches/siesta-key.jpg')).toBe(
      '/images/beaches/siesta-key-480.webp 480w, /images/beaches/siesta-key-960.webp 960w'
    )
    expect(webpSrcSet('/images/placeholder-beach.svg')).toBeNull()
    expect(webpSrcSet(undefined)).toBeNull()
  })

  it('renders a picture with the WebP source and the JPG fallback', () => {
    const { container } = render(
      <BeachImage src="/images/beaches/lido-key.jpg" sizes="400px" alt="Lido" />
    )
    const source = container.querySelector('source')
    expect(source).toHaveAttribute('type', 'image/webp')
    expect(source.getAttribute('srcset')).toContain('lido-key-480.webp')
    expect(screen.getByAltText('Lido')).toHaveAttribute('src', '/images/beaches/lido-key.jpg')
  })

  it('shows the fallback image when the photo fails', () => {
    const onError = vi.fn()
    render(
      <BeachImage
        src="/images/beaches/lido-key.jpg"
        alt="Lido"
        fallbackSrc="/images/placeholder-beach.svg"
        onError={onError}
      />
    )
    fireEvent.error(screen.getByAltText('Lido'))
    expect(screen.getByAltText('Lido')).toHaveAttribute('src', '/images/placeholder-beach.svg')
    expect(onError).toHaveBeenCalled()
  })
})
