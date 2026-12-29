import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const outputDirectory = fileURLToPath(new URL('../public/icons/', import.meta.url))
const brand = '#4f46e5'

function iconSvg(maskable: boolean): string {
  const background = maskable
    ? `<rect width="512" height="512" fill="${brand}"/>`
    : `<rect x="18" y="18" width="476" height="476" rx="112" fill="${brand}"/>`
  const scale = maskable ? 'translate(0 10) scale(.82)' : 'translate(0 0)'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    ${background}
    <g transform="${scale}" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">
      <path d="M256 126V88M205 139l-27-25M307 139l27-25" stroke-width="16"/>
    </g>
    <path d="M213 293V176c0-23 17-42 38-42s38 19 38 42v70c8-9 22-12 33-6l29 16c21 12 31 36 24 59l-17 55c-7 23-28 39-52 39h-72c-17 0-33-10-41-25l-26-52c-9-18-2-39 16-48 12-6 28-2 36 9z" fill="#fff"/>
    <text x="256" y="461" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="68" font-weight="700">OT</text>
  </svg>`
}

await mkdir(outputDirectory, { recursive: true })
for (const [fileName, size, maskable] of [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-512.png', 512, true],
  ['apple-touch-icon-180.png', 180, false],
] as const) {
  await sharp(Buffer.from(iconSvg(maskable)))
    .resize(size, size)
    .png()
    .toFile(join(outputDirectory, fileName))
}
