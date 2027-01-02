import { test, expect, type Page } from '@playwright/test'

/** Most visits have already closed the popup and answered the cookie notice. */
async function seenBefore(page: Page) {
  await page.context().addCookies([
    { name: 'nolef_modal_dismissed', value: '1', url: 'http://localhost:3000' },
    { name: 'cookie-consent', value: 'yes', url: 'http://localhost:3000' },
  ])
}

test('every address in the sitemap opens', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  expect(paths.length).toBeGreaterThan(200)
  const broken: string[] = []
  for (const path of paths) {
    const res = await request.get(path)
    if (res.status() !== 200) broken.push(`${res.status()} ${path}`)
  }
  expect(broken).toEqual([])
})

for (const path of [
  '/',
  '/blog/',
  '/blog/page/8/',
  '/events/',
  '/media/',
  '/apply/',
  '/p/va-expungement/',
  '/p/meet-our-founder/',
  '/cookie-policy/',
  '/donation-policy/',
]) {
  test(`${path} loads cleanly and fits a phone`, async ({ page }) => {
    await seenBefore(page)
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) problems.push(m.text())
    })
    page.on('response', (r) => {
      if (r.url().startsWith('http://localhost') && r.status() >= 400) problems.push(r.url())
    })
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('#ffc-standard-footer')).toHaveCount(1)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    ).toBeLessThanOrEqual(0)
    expect(problems).toEqual([])
  })
}

test('the popup opens once, closes, and stays closed', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T15:00:00Z'))
  await page.goto('/')
  const popup = page.locator('#site-popup')
  const days = await popup.getAttribute('data-last-day')
  test.skip(!days || days < '2027-01-02', 'no popup is scheduled')
  await expect(popup).toBeVisible()
  await popup.getByRole('button', { name: 'Close announcement' }).click()
  await expect(popup).toBeHidden()
  await page.reload()
  await expect(popup).toBeHidden()
})

test('the menu opens on a computer and on a phone', async ({ page }) => {
  await seenBefore(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Get Acquainted' }).hover()
  await expect(page.getByRole('link', { name: 'Meet Our Founder' })).toBeVisible()
  await page.setViewportSize({ width: 375, height: 800 })
  await page.reload()
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await page.getByRole('button', { name: 'Get Help' }).click()
  await page.getByRole('link', { name: 'Apply', exact: true }).click()
  await expect(page).toHaveURL(/\/apply\/$/)
})

test('the application opens the form for the chosen situation', async ({ page, context }) => {
  await seenBefore(page)
  await context.route('https://secure.lglforms.com/**', (r) => r.fulfill({ body: 'form' }))
  await page.goto('/apply/')
  const next = page.getByRole('button', { name: 'CONTINUE' })
  await expect(next).toBeDisabled()
  await page.getByText('Specialty Services', { exact: true }).click()
  await expect(next).toBeHidden()
  await expect(page.getByText('please contact us directly')).toBeVisible()
  await page.getByText('Re-Entry', { exact: true }).click()
  const [form] = await Promise.all([context.waitForEvent('page'), next.click()])
  expect(form.url()).toContain('secure.lglforms.com/form_engine/s/0ba0rk5BaILpfWtiEt9HBQ')
})

test('the photo slideshow moves', async ({ page }) => {
  await seenBefore(page)
  // The home page's cards float without end, so a click never finds the button at rest
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const photos = page.locator('.home-carousel img')
  await expect(photos.nth(0)).toHaveCSS('opacity', '1')
  await page.getByRole('button', { name: 'Next photo' }).click()
  await expect(photos.nth(1)).toHaveCSS('opacity', '1')
})

test('old addresses still arrive', async ({ page }) => {
  await seenBefore(page)
  await page.goto('/faqs/')
  await expect(page).toHaveURL(/\/faq\/$/)
  await page.goto('/happy-new-year-2018/')
  await expect(page).toHaveURL(/\/blog\/happy-new-year-2018\/$/)
  await page.goto('/blog/?page=3')
  await expect(page).toHaveURL(/\/blog\/page\/3\/$/)
})

test('a wrong address shows the not-found page', async ({ page }) => {
  await page.goto('/404.html')
  await expect(page.getByRole('heading', { name: 'PAGE NOT FOUND' })).toBeVisible()
})
