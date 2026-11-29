import { useSyncExternalStore } from 'react'
import { getFavorites, subscribeFavorites, toggleFavorite } from '../data/favorites'

/** { favorites: string[], isFavorite(id), toggle(id) } – shared by every page. */
export default function useFavorites() {
  const favorites = useSyncExternalStore(subscribeFavorites, getFavorites, () => [])
  return {
    favorites,
    isFavorite: (id) => favorites.includes(id),
    toggle: toggleFavorite,
  }
}
