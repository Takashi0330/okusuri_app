/**
 * 実際のブラウザで一通り操作してスクリーンショットを撮る、目視確認用のスクリプト。
 * 事前に `npm run preview` を別で起動しておくこと。
 *
 *   node scripts/screenshot.mjs <出力先ディレクトリ>
 */
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import puppeteer from 'puppeteer-core'

const outDir = resolve(process.argv[2] ?? 'shots')
const baseUrl = process.env.PREVIEW_URL ?? 'http://localhost:4173/'
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'

await mkdir(outDir, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: edge,
  headless: true,
  args: ['--no-sandbox'],
})

const page = await browser.newPage()
// iPhone 15 相当
await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true })

const errors = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})

const shot = async (name) => {
  await new Promise((r) => setTimeout(r, 450))
  await page.screenshot({ path: resolve(outDir, `${name}.png`) })
  console.log(`  → ${name}.png`)
}

/** 表示テキストでボタンを探して押す。 */
const clickText = async (text, nth = 0) => {
  const handle = await page.evaluateHandle(
    (label, index) => {
      const nodes = [...document.querySelectorAll('button')].filter((node) =>
        node.textContent?.includes(label),
      )
      return nodes[index] ?? null
    },
    text,
    nth,
  )
  const element = handle.asElement()
  if (!element) throw new Error(`ボタンが見つかりません: ${text} (${nth})`)
  // 画面下部に固定されたタブバーにクリックを奪われないよう、必ず中央まで送ってから押す
  await element.evaluate((node) => node.scrollIntoView({ block: 'center' }))
  await element.click()
  await new Promise((r) => setTimeout(r, 250))
}

const fill = async (label, value) => {
  const handle = await page.evaluateHandle((text) => {
    const field = [...document.querySelectorAll('.field')].find((node) =>
      node.querySelector('.field__label')?.textContent?.includes(text),
    )
    return field?.querySelector('input, textarea') ?? null
  }, label)
  const element = handle.asElement()
  if (!element) throw new Error(`入力欄が見つかりません: ${label}`)
  await element.evaluate((node) => node.scrollIntoView({ block: 'center' }))
  await element.click({ count: 3 })
  await element.type(value)
}

console.log('起動:', baseUrl)
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
await page.goto(baseUrl, { waitUntil: 'networkidle2' })

console.log('1. 空の状態')
await shot('01-empty')

console.log('2. 薬を2件登録')
await clickText('薬を登録する') // 今日の画面 → 薬タブへ移動
await clickText('薬を登録する') // 薬タブ → 登録フォームを開く
await fill('薬の名前', 'ロキソニン錠60mg')
await fill('1回に飲む量', '1錠')
await clickText('夕')
await shot('02-form')
await clickText('保存する')

await clickText('薬を追加する')
await fill('薬の名前', 'アムロジピン錠5mg')
await fill('1回に飲む量', '1錠')
await clickText('昼')
await clickText('夕')
await clickText('保存する')
await shot('03-medications')

console.log('3. 今日の画面')
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('.tabbar__item')].find((node) =>
    node.textContent?.includes('今日'),
  )
  tab?.click()
})
await shot('04-today')

console.log('4. 朝の分を記録')
await clickText('朝の分を飲んだ')
await shot('05-today-morning-taken')

console.log('5. 履歴')
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('.tabbar__item')].find((node) =>
    node.textContent?.includes('履歴'),
  )
  tab?.click()
})
await shot('06-history')

console.log('6. 設定')
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('.tabbar__item')].find((node) =>
    node.textContent?.includes('設定'),
  )
  tab?.click()
})
await shot('07-settings')

console.log('7. 再読み込みして保存を確認')
await page.reload({ waitUntil: 'networkidle2' })
await shot('08-after-reload')

const persisted = await page.evaluate(() => {
  const title = document.querySelector('.screen-title')?.textContent ?? ''
  const cards = document.querySelectorAll('.slot-card').length
  return { title, cards }
})
console.log('再読み込み後:', JSON.stringify(persisted))

console.log('8. ダークモード')
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }])
await shot('09-today-dark')

await browser.close()

if (errors.length > 0) {
  console.error('\nブラウザのエラー:')
  for (const error of errors) console.error(' ', error)
  process.exit(1)
}
console.log('\nエラーなし')
