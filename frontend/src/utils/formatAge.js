/** "12 min ago", "3 h ago": how old saved data is, in plain words. */
export function formatAge(savedAt, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - savedAt) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 90) return `${minutes} min ago`
  return `${Math.round(minutes / 60)} h ago`
}
