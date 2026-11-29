import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FavoriteButton from './FavoriteButton'
import { FAVORITES_KEY, getFavorites, resetFavorites } from '../../data/favorites'

describe('FavoriteButton', () => {
  it('saves and removes a beach in local storage, no cookie', async () => {
    const user = userEvent.setup()
    render(<FavoriteButton beachId="lido-key" beachName="Lido Key Beach" />)
    const btn = screen.getByRole('button', { name: 'Save Lido Key Beach to favorites' })
    expect(btn).toHaveAttribute('aria-pressed', 'false')

    await user.click(btn)
    expect(
      screen.getByRole('button', { name: 'Remove Lido Key Beach from favorites' })
    ).toHaveAttribute('aria-pressed', 'true')
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY))).toEqual(['lido-key'])
    expect(document.cookie).toBe('')

    await user.click(screen.getByRole('button', { name: /Remove/ }))
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY))).toEqual([])
  })

  it('keeps every button for the same beach in step', async () => {
    const user = userEvent.setup()
    render(
      <>
        <FavoriteButton beachId="siesta-key" beachName="Siesta Key Beach" />
        <FavoriteButton beachId="siesta-key" beachName="Siesta Key Beach" variant="overlay" />
      </>
    )
    await user.click(screen.getAllByRole('button')[1])
    for (const b of screen.getAllByRole('button')) expect(b).toHaveAttribute('aria-pressed', 'true')
  })

  it('survives broken saved data', () => {
    localStorage.setItem(FAVORITES_KEY, '{not json')
    resetFavorites()
    expect(getFavorites()).toEqual([])
  })
})
