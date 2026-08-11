/**
 * ランクごとの見え方を確認するためのスクリプト。
 * 服薬記録を直接 IndexedDB に流し込み、育った状態を再現して撮る。
 * 事前に `npm run preview` を別で起動しておくこと。
 *
 *   node scripts/screenshot-growth.mjs <出力先ディレクトリ>
 */
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import puppeteer from 'puppeteer-core'

const outDir = resolve(process.argv[2] ?? 'shots-growth')
const baseUrl = process.env.PREVIEW_URL ?? 'http://localhost:4173/'
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'

const DAY_CUTOFF_HOUR = 4

function pad2(n) {
  return String(n).padStart(2, '0')
}

function addDays(date, days) {
  const [y, m, d] = date.split('-').map(Number)
  const at = new Date(Date.UTC(y, m - 1, d + days))
  return `${at.getUTCFullYear()}-${pad2(at.getUTCMonth() + 1)}-${pad2(at.getUTCDate())}`
}

/** アプリと同じ論理日の計算。 */
function logicalToday() {
  const now = new Date()
  const calendar = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
  return now.getHours() < DAY_CUTOFF_HOUR ? addDays(calendar, -1) : calendar
}

const today = logicalToday()

/**
 * 朝夕2回の薬を completedDays 日分きっちり飲んだ状態を作る。
 * takeToday が false なら今日の分だけ未記録にする。
 */
function buildData({ completedDays, takeToday, partialToday = false }) {
  const startDate = addDays(today, -(completedDays - 1))
  const records = []

  for (let i = 0; i < completedDays; i++) {
    const date = addDays(startDate, i)
    const isToday = date === today
    if (isToday && !takeToday) continue

    records.push({ medicationId: 'a', date, slot: 'morning', takenAt: `${date}T08:00:00.000Z` })
    if (isToday && partialToday) continue
    records.push({ medicationId: 'a', date, slot: 'evening', takenAt: `${date}T19:00:00.000Z` })
  }

  return {
    version: 1,
    medications: [
      {
        id: 'a',
        name: 'ロキソニン錠60mg',
        dose: '1錠',
        slots: ['morning', 'evening'],
        startDate,
        endDate: null,
        note: '',
        gtin: null,
      },
    ],
    records,
    settings: {
      dayCutoffHour: DAY_CUTOFF_HOUR,
      slotLabels: { morning: '朝', noon: '昼', evening: '夕', bedtime: '寝る前' },
      slotOrder: ['morning', 'noon', 'evening', 'bedtime'],
    },
  }
}

const scenarios = [
  {
    name: '1-fresh',
    caption: 'はじめまして（記録なし）',
    data: { ...buildData({ completedDays: 1, takeToday: false }), records: [] },
  },
  {
    name: '2-rankup',
    caption: 'なかよしに到達した日（14日め・お祝い）',
    data: buildData({ completedDays: 14, takeToday: true }),
  },
  {
    name: '3-veteran',
    caption: 'しんゆう・今日はまだ途中',
    data: buildData({ completedDays: 200, takeToday: true, partialToday: true }),
  },
  {
    name: '4-legend',
    caption: 'でんせつ（400日）',
    data: buildData({ completedDays: 400, takeToday: true }),
  },
]

await mkdir(outDir, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: edge,
  headless: true,
  args: ['--no-sandbox'],
})

const page = await browser.newPage()
await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true })

const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})

await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
await page.goto(baseUrl, { waitUntil: 'networkidle2' })

const seed = async (data) => {
  await page.evaluate(async (json) => {
    await new Promise((done, fail) => {
      const open = indexedDB.open('medication-tracker')
      open.onupgradeneeded = () => open.result.createObjectStore('state')
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('state', 'readwrite')
        tx.objectStore('state').put(json, 'appData')
        tx.oncomplete = () => {
          db.close()
          done()
        }
        tx.onerror = () => fail(tx.error)
      }
      open.onerror = () => fail(open.error)
    })
  }, JSON.stringify(data))
}

const openTab = async (label) => {
  await page.evaluate((text) => {
    const tab = [...document.querySelectorAll('.tabbar__item')].find((node) =>
      node.textContent?.includes(text),
    )
    tab?.click()
  }, label)
  await new Promise((r) => setTimeout(r, 500))
}

for (const scenario of scenarios) {
  console.log(`${scenario.name}: ${scenario.caption}`)
  await seed(scenario.data)
  await page.reload({ waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, 600))

  await page.screenshot({ path: resolve(outDir, `${scenario.name}-today.png`) })

  await openTab('履歴')
  await page.screenshot({ path: resolve(outDir, `${scenario.name}-growth.png`) })
  await openTab('今日')

  const shown = await page.evaluate(() => ({
    speech: document.querySelector('.speech')?.textContent ?? '',
    rank: document.querySelector('.rank-bar__name')?.textContent ?? '',
    next: document.querySelector('.rank-bar__next')?.textContent ?? '',
  }))
  console.log(`   ${JSON.stringify(shown)}`)
}

await browser.close()

if (errors.length > 0) {
  console.error('\nブラウザのエラー:')
  for (const error of errors) console.error(' ', error)
  process.exit(1)
}
console.log('\nエラーなし')
