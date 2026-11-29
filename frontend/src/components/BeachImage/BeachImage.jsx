import { useState } from 'react'
import { webpSrcSet } from './beachImage'

/**
 * A beach photo that downloads a small WebP sized for the screen, falling back
 * to the original JPG. If the photo fails, `fallbackSrc` is shown instead
 * (when given) and `onError` is called. Other props go to the <img>.
 */
export default function BeachImage({ src, sizes, fallbackSrc, onError, ...imgProps }) {
  const [failed, setFailed] = useState(false)
  const handleError = (e) => {
    if (fallbackSrc) setFailed(true)
    if (onError) onError(e)
  }
  if (failed) return <img src={fallbackSrc} decoding="async" {...imgProps} />

  const srcSet = webpSrcSet(src)
  const img = <img src={src} decoding="async" onError={handleError} {...imgProps} />
  if (!srcSet) return img
  return (
    <picture style={{ display: 'contents' }}>
      <source type="image/webp" srcSet={srcSet} sizes={sizes} />
      {img}
    </picture>
  )
}
