/**
 * Makes the app icons in public/icons/ from public/icon-source.svg (`npm run icons`).
 * Run it again after changing the source; the PNGs are committed.
 */
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
const source = `${root}public/icon-source.svg`
const outDir = `${root}public/icons`

/** Spruce, the icon's own background, behind the shrunk-down block of the maskable icon. */
const SPRUCE = '#2F5D50'
/** A maskable icon may be cut to a circle 80% wide: the block is shrunk so its corners stay inside. */
const MASKABLE_SCALE = 0.72

async function plain(svg: Buffer, size: number, name: string) {
  await sharp(svg, { density: 300 }).resize(size, size).png().toFile(`${outDir}/${name}`)
  console.log(`  ${name}`)
}

async function maskable(svg: Buffer, size: number, name: string) {
  const inner = Math.round(size * MASKABLE_SCALE)
  const block = await sharp(svg, { density: 300 }).resize(inner, inner).png().toBuffer()
  await sharp({ create: { width: size, height: size, channels: 4, background: SPRUCE } })
    .composite([{ input: block, gravity: 'centre' }])
    .png()
    .toFile(`${outDir}/${name}`)
  console.log(`  ${name}`)
}

async function main() {
  const svg = await readFile(source)
  await mkdir(outDir, { recursive: true })
  console.log('Writing public/icons/')
  await plain(svg, 192, 'icon-192.png')
  await plain(svg, 512, 'icon-512.png')
  await maskable(svg, 512, 'icon-maskable-512.png')
  await plain(svg, 180, 'apple-touch-icon.png')
}

main().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
