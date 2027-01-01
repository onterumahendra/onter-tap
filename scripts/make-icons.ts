import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { appPalette } from '../src/theme/palette'

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url))
const outputDirectory = join(publicDirectory, 'icons')
const logoPath = fileURLToPath(
  new URL('./assets/onter-tap-logo.png', import.meta.url),
)
const sourceLogo = await sharp(logoPath)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
const brandColour = {
  red: Number.parseInt(appPalette.brand.slice(1, 3), 16),
  green: Number.parseInt(appPalette.brand.slice(3, 5), 16),
  blue: Number.parseInt(appPalette.brand.slice(5, 7), 16),
}

for (let offset = 0; offset < sourceLogo.data.length; offset += 4) {
  if (sourceLogo.data[offset + 3] === 0) continue
  sourceLogo.data[offset] = brandColour.red
  sourceLogo.data[offset + 1] = brandColour.green
  sourceLogo.data[offset + 2] = brandColour.blue
}

const logoBuffer = await sharp(sourceLogo.data, {
  raw: {
    width: sourceLogo.info.width,
    height: sourceLogo.info.height,
    channels: 4,
  },
})
  .png()
  .toBuffer()

await mkdir(outputDirectory, { recursive: true })

for (const [fileName, size, logoScale] of [
  ['onter-tap-favicon.png', 64, 0.82],
  ['onter-tap-192.png', 192, 0.82],
  ['onter-tap-512.png', 512, 0.82],
  ['onter-tap-maskable-512.png', 512, 0.72],
  ['onter-tap-apple-touch-icon-180.png', 180, 0.82],
] as const) {
  const logoSize = Math.round(size * logoScale)
  const logo = await sharp(logoBuffer)
    .resize(logoSize, logoSize, { fit: 'contain' })
    .png()
    .toBuffer()

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: appPalette.surface,
    },
  })
    .composite([{ input: logo, gravity: 'centre' }])
    .png()
    .toFile(
      join(
        fileName === 'onter-tap-favicon.png' ? publicDirectory : outputDirectory,
        fileName,
      ),
    )
}
