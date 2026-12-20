import { Buffer } from 'node:buffer'
import { test, expect } from '@playwright/test'

test('offline English name recognition stays local and requires manual verification', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await context.setOffline(true)
  await page.locator('#row-name').click()
  await page.getByText('本機 OCR 姓名核對').click()
  await page.getByLabel('待核對姓名').fill('chan tai man')
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 650
    canvas.height = 130
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 650, 130)
    ctx.fillStyle = 'black'
    ctx.font = 'bold 64px Arial'
    ctx.fillText('CHAN TAI MAN', 30, 87)
    return canvas.toDataURL().split(',')[1]
  })
  await page.getByLabel('選擇姓名截圖').setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: Buffer.from(image, 'base64'),
  })
  await expect(page.getByText(/拼寫一致/)).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('button', { name: '姓名相符' })).toBeDisabled()
  await page.getByText('清除姓名及結果').click()
  await expect(page.getByLabel('待核對姓名')).toHaveValue('')
  await expect(page.getByText(/辨識結果/)).toHaveCount(0)
})

test('print layout isolates the chosen move and excludes other screens', async ({ page }) => {
  await page.goto('/')
  await page.getByText('交接總覽', { exact: true }).click()
  await page.getByLabel('已簽租約').selectOption('已核對')
  await page.getByLabel('水務署承接帳戶').check()
  await page.emulateMedia({ media: 'print' })
  const report = page.locator('#handover-report')
  await expect(report).toBeVisible()
  await expect(report).toContainText(/已簽租約\s*已核對/)
  await expect(report).toContainText('水務署承接帳戶')
  await expect(page.locator('header')).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('button', { name: '遷出', exact: true }).click()
  await expect(report).not.toContainText('已簽租約')
})
