// Makes small WebP copies of every beach photo so phones download far less.
// Run after adding or replacing a photo in public/images/beaches/:
//   npm run images
// For each name.jpg it writes name-480.webp and name-960.webp next to it.
// The original .jpg stays as the fallback for very old browsers.
import { readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const dir = join(dirname(fileURLToPath(import.meta.url)), '../public/images/beaches')
export const WIDTHS = [480, 960]

for (const file of readdirSync(dir).filter((f) => f.endsWith('.jpg'))) {
  const base = file.replace(/\.jpg$/, '')
  for (const width of WIDTHS) {
    const out = join(dir, `${base}-${width}.webp`)
    const info = await sharp(join(dir, file)).resize({ width }).webp({ quality: 72 }).toFile(out)
    console.log(`${base}-${width}.webp  ${Math.round(info.size / 1024)} KB`)
  }
}
