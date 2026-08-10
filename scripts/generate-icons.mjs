/**
 * アプリアイコンを生成する。`npm run icons` で public/ に書き出す。
 *
 * 図案はアプリ本体と同じ PTP シートのポケット。
 * 3つは押し出し済み（青磁）、1つが未開封（山吹）で、
 * 「まだ残っている」がアイコンの時点で伝わるようにしている。
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publicDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public')

const INK = '#232b3d'
const CELADON = '#5d9a8f'
const CELADON_DEEP = '#3f7268'
const AMBER = '#e8ac4b'
const AMBER_DEEP = '#c2861f'

/**
 * @param {number} scale ポケット群が占める割合。マスカブルは安全域に収めるため小さくする。
 */
function buildSvg(scale) {
  const size = 512
  const pocketW = 150
  const pocketH = 182
  const gap = 34
  const gridW = pocketW * 2 + gap
  const gridH = pocketH * 2 + gap

  const pockets = [
    { row: 0, col: 0, taken: true },
    { row: 0, col: 1, taken: true },
    { row: 1, col: 0, taken: true },
    { row: 1, col: 1, taken: false },
  ]
    .map(({ row, col, taken }) => {
      const x = col * (pocketW + gap)
      const y = row * (pocketH + gap)
      const fill = taken ? 'url(#taken)' : 'url(#pending)'
      const stroke = taken ? CELADON_DEEP : AMBER_DEEP
      return `<rect x="${x}" y="${y}" width="${pocketW}" height="${pocketH}"
        rx="56" ry="70" fill="${fill}" stroke="${stroke}" stroke-width="7" />`
    })
    .join('\n')

  const translate = (size - gridW * scale) / 2
  const translateY = (size - gridH * scale) / 2

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="taken" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${CELADON_DEEP}" />
      <stop offset="1" stop-color="${CELADON}" />
    </linearGradient>
    <linearGradient id="pending" x1="0.3" y1="0.1" x2="0.8" y2="1">
      <stop offset="0" stop-color="#ffe0a6" />
      <stop offset="0.45" stop-color="${AMBER}" />
      <stop offset="1" stop-color="${AMBER_DEEP}" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="${INK}" />
  <g transform="translate(${translate} ${translateY}) scale(${scale})">
${pockets}
  </g>
</svg>`
}

const targets = [
  { file: 'icon-192.png', size: 192, scale: 0.82 },
  { file: 'icon-512.png', size: 512, scale: 0.82 },
  { file: 'apple-touch-icon.png', size: 180, scale: 0.82 },
  { file: 'icon-512-maskable.png', size: 512, scale: 0.58 },
]

await mkdir(publicDir, { recursive: true })

for (const { file, size, scale } of targets) {
  const png = await sharp(Buffer.from(buildSvg(scale))).resize(size, size).png().toBuffer()
  await writeFile(resolve(publicDir, file), png)
  console.log(`${file} (${size}x${size})`)
}

await writeFile(resolve(publicDir, 'icon.svg'), buildSvg(0.82))
console.log('icon.svg')
