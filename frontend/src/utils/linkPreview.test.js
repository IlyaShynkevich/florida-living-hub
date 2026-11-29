import { beachPreview, pageWithPreview, previewTags } from './linkPreview'
import beachMeta from '../data/shareMeta.json'

const INDEX = `<!doctype html><html><head>
<title>Florida Living Hub</title>
<meta name="description" content="Old" />
<meta property="og:title" content="Old site title" />
</head><body><div id="root"></div></body></html>`

describe('link previews', () => {
  const siesta = beachMeta.find((b) => b.id === 'siesta-key')

  it('has preview data for all 17 beaches', () => {
    expect(beachMeta).toHaveLength(17)
    for (const b of beachMeta) expect(b.image).toMatch(/^\/images\/beaches\/.+\.jpg$/)
  })

  it('builds a beach page with its own title, description and photo', () => {
    const html = pageWithPreview(INDEX, beachPreview(siesta), 'https://example.com')
    expect(html).toContain("<title>Siesta Key Beach – today's beach conditions</title>")
    expect(html).toContain('<meta name="description" content="Sarasota, Sarasota County.')
    expect(html).toContain(
      '<meta property="og:image" content="https://example.com/images/beaches/siesta-key.jpg" />'
    )
    expect(html).toContain(
      '<meta property="og:url" content="https://example.com/beaches/siesta-key" />'
    )
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(html).not.toContain('Old site title')
    expect(html.match(/og:title/g)).toHaveLength(1)
  })

  it('escapes quotes and leaves out og:url without a site address', () => {
    const tags = previewTags(
      { title: 'A "quoted" <beach>', description: 'd', image: '/x.jpg', path: '/' },
      ''
    )
    expect(tags).toContain('content="A &quot;quoted&quot; &lt;beach&gt;"')
    expect(tags).not.toContain('og:url')
  })
})
