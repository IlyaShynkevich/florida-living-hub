// Link previews (Open Graph / Twitter cards) for shared links.
//
// Chat apps and social sites do not run JavaScript, so they only see the
// static HTML. At build time (see vite.config.js) each beach gets its own copy
// of index.html, /beaches/<id>.html, with that beach's title, description and
// photo. The app itself is unchanged: the copy loads the same React bundle.

export const SITE_NAME = 'Florida Living Hub'
export const DEFAULT_TITLE = 'Florida Living Hub – is your beach good today?'
export const DEFAULT_DESCRIPTION =
  "Today's flag, weather, rip current and red tide for 17 Gulf Coast beaches in Florida."
export const DEFAULT_IMAGE = '/images/hero.jpg'

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Absolute URL when we know the site's address; crawlers need one for images. */
function absolute(siteUrl, path) {
  return siteUrl ? `${siteUrl.replace(/\/$/, '')}${path}` : path
}

/** The <meta> tags for one page, as an HTML string. */
export function previewTags({ title, description, image, path }, siteUrl) {
  const tags = [
    ['property', 'og:site_name', SITE_NAME],
    ['property', 'og:type', 'website'],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:image', absolute(siteUrl, image)],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', title],
    ['name', 'twitter:description', description],
    ['name', 'twitter:image', absolute(siteUrl, image)],
  ]
  if (siteUrl) tags.splice(2, 0, ['property', 'og:url', absolute(siteUrl, path)])
  return tags.map(([k, n, v]) => `<meta ${k}="${n}" content="${escapeHtml(v)}" />`).join('\n    ')
}

/** Title and description shown for a shared beach link. */
export function beachPreview(beach) {
  return {
    title: `${beach.name} – today's beach conditions`,
    description: `${beach.place}. Today's flag, weather, rip current and red tide. ${beach.description}`,
    image: beach.image,
    path: `/beaches/${beach.id}`,
  }
}

/**
 * Turns the built index.html into a page for one preview: swaps the <title>
 * and description, and adds the preview tags before </head>.
 */
export function pageWithPreview(indexHtml, preview, siteUrl) {
  return indexHtml
    .replace(/\s*<meta (property="og:|name="twitter:)[^>]*>/g, '')
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(preview.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(preview.description)}" />`
    )
    .replace('</head>', `    ${previewTags(preview, siteUrl)}\n  </head>`)
}
