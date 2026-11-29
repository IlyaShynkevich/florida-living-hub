// Every beach photo /images/beaches/<name>.jpg also exists as small WebP copies
// (<name>-480.webp, <name>-960.webp), made by `npm run images`.
const BEACH_PHOTO = /^(\/images\/beaches\/[a-z0-9-]+)\.jpg$/

/** srcset of the WebP copies for a beach photo URL, or null for other images. */
export function webpSrcSet(src) {
  const m = typeof src === 'string' && src.match(BEACH_PHOTO)
  if (!m) return null
  return `${m[1]}-480.webp 480w, ${m[1]}-960.webp 960w`
}
