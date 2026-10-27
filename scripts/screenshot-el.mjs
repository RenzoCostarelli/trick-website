import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:5174/'
const selector = process.argv[3] ?? 'a[href="#contact"]'
const out = process.argv[4] ?? '.screenshots/el.png'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(url, { waitUntil: 'networkidle' })
const el = await page.locator(selector).first()
await el.screenshot({ path: out })
await browser.close()

console.log(`Saved ${out}`)
