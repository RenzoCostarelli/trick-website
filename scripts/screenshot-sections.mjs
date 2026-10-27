import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://localhost:5173/'
const sections = ['#services', '#about', '#careers']

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(url, { waitUntil: 'networkidle' })

await page.screenshot({ path: '.screenshots/section-hero.png' })

for (const selector of sections) {
  await page.locator(selector).scrollIntoViewIfNeeded()
  await page.waitForTimeout(700)
  const name = selector.replace('#', '')
  await page.screenshot({ path: `.screenshots/section-${name}.png` })
}

await page.locator('footer').scrollIntoViewIfNeeded()
await page.waitForTimeout(300)
await page.screenshot({ path: '.screenshots/section-footer.png' })

await browser.close()
console.log('Saved section screenshots to .screenshots/')
