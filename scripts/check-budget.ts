import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const distDirectory = resolve('dist')
const basePath = new URL(process.env.VITE_BASE ?? '/onter-tap/', 'http://local')
  .pathname
const html = await readFile(resolve(distDirectory, 'index.html'), 'utf8')
const assets = new Set(
  Array.from(
    html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))(?:\?[^"']*)?["']/g),
    (match) => match[1],
  ).filter((asset): asset is string => asset !== undefined),
)

if (assets.size === 0) {
  throw new Error('No initial JavaScript or CSS assets were found in dist/index.html.')
}

let javascriptBytes = 0
let stylesheetBytes = 0
for (const asset of assets) {
  const assetPath = new URL(asset, 'http://local').pathname
  const relativePath = assetPath.startsWith(basePath)
    ? assetPath.slice(basePath.length)
    : assetPath.replace(/^\/+/, '')
  const contents = await readFile(resolve(distDirectory, relativePath))
  const compressedBytes = gzipSync(contents).byteLength
  if (assetPath.endsWith('.js')) javascriptBytes += compressedBytes
  if (assetPath.endsWith('.css')) stylesheetBytes += compressedBytes
}

const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(2)} KB`
process.stdout.write(`Initial JavaScript (gzip): ${kilobytes(javascriptBytes)} / 150.00 KB\n`)
process.stdout.write(`Initial CSS (gzip): ${kilobytes(stylesheetBytes)} / 20.00 KB\n`)

const javascriptExceeded = javascriptBytes > 150_000
const stylesheetExceeded = stylesheetBytes > 20_000
if (javascriptExceeded || stylesheetExceeded) {
  throw new Error('The production bundle exceeds the gzip budget.')
}

