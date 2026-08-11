/**
 * アプリアイコンを生成する。`npm run icons` で public/ に書き出す。
 *
 * 図案は相棒のカプセル生物。ホーム画面に並んだときに一目で分かるよう、
 * 画面内のマスコットより線を太く、装飾は「なかよし」相当（ほっぺと手）までに抑えている。
 * 姿は src/components/Mascot.tsx と揃えること。
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publicDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public')

const BG = '#efe9f9'
const BODY_TOP = '#7fd0ba'
const BODY_BOTTOM = '#ddf3ec'
const EDGE = '#3f9583'
const INK = '#3d3550'
const CHEEK = '#f2a0b2'

/**
 * @param {number} scale マスカブル用は安全域に収めるため小さくする。
 */
function buildSvg(scale) {
  const size = 512
  // Mascot.tsx の viewBox 0 0 100 120 を 512 に合わせる
  const inner = 512 * scale
  const offsetX = (size - inner) / 2
  const offsetY = (size - inner * 1.2) / 2
  const unit = inner / 100

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <clipPath id="capsule">
      <rect x="24" y="28" width="52" height="72" rx="26" />
    </clipPath>
  </defs>
  <rect width="${size}" height="${size}" fill="${BG}" />
  <g transform="translate(${offsetX} ${offsetY}) scale(${unit})">
    <ellipse cx="39" cy="101" rx="8" ry="4.5" fill="${EDGE}" />
    <ellipse cx="61" cy="101" rx="8" ry="4.5" fill="${EDGE}" />

    <g stroke="${EDGE}" stroke-width="5" stroke-linecap="round" fill="none">
      <path d="M25 68 q-9 1 -11 9" />
      <path d="M75 68 q9 1 11 9" />
    </g>

    <g clip-path="url(#capsule)">
      <rect x="24" y="28" width="52" height="40" fill="${BODY_TOP}" />
      <rect x="24" y="68" width="52" height="32" fill="${BODY_BOTTOM}" />
      <path d="M24 68 h52" stroke="${EDGE}" stroke-width="1.5" opacity="0.55" />
      <ellipse cx="38" cy="40" rx="9" ry="6" fill="#ffffff" opacity="0.34" />
    </g>
    <rect x="24" y="28" width="52" height="72" rx="26" fill="none" stroke="${EDGE}" stroke-width="3" />

    <g fill="${CHEEK}" opacity="0.75">
      <ellipse cx="32" cy="61" rx="4.6" ry="3.1" />
      <ellipse cx="68" cy="61" rx="4.6" ry="3.1" />
    </g>

    <circle cx="40" cy="52" r="5" fill="${INK}" />
    <circle cx="60" cy="52" r="5" fill="${INK}" />
    <circle cx="38.2" cy="50.2" r="1.7" fill="#ffffff" />
    <circle cx="58.2" cy="50.2" r="1.7" fill="#ffffff" />
    <path d="M43 60 q7 7 14 0" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" fill="none" />
  </g>
</svg>`
}

const targets = [
  { file: 'icon-192.png', size: 192, scale: 0.78 },
  { file: 'icon-512.png', size: 512, scale: 0.78 },
  { file: 'apple-touch-icon.png', size: 180, scale: 0.78 },
  { file: 'icon-512-maskable.png', size: 512, scale: 0.54 },
]

await mkdir(publicDir, { recursive: true })

for (const { file, size, scale } of targets) {
  const png = await sharp(Buffer.from(buildSvg(scale))).resize(size, size).png().toBuffer()
  await writeFile(resolve(publicDir, file), png)
  console.log(`${file} (${size}x${size})`)
}

await writeFile(resolve(publicDir, 'icon.svg'), buildSvg(0.78))
console.log('icon.svg')
