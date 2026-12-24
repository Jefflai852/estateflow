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
  await page.getByRole('button', { name: '直接核對' }).click()
  await context.setOffline(true)
  await page.locator('#row-name').click()
  await page.getByText('本機 OCR 姓名核對').click()
  await page.getByLabel('待核對姓名').fill('chan tai man')
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 650
    canvas.height = 500
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 650, 500)
    ctx.fillStyle = 'black'
    ctx.font = 'bold 64px Arial'
    ctx.fillText('NOT THE NAME', 50, 65)
    ctx.fillText('CHAN TAI MAN', 60, 270)
    ctx.fillText('000000', 50, 456)
    return canvas.toDataURL().split(',')[1]
  })
  await page.getByLabel(/選擇相片/).setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: Buffer.from(image, 'base64'),
  })
  await expect(page.getByText('裁剪預覽')).toBeVisible()
  await expect(page.getByText(/辨識結果/)).toHaveCount(0)
  const selection = page.locator('.selection')
  await selection.scrollIntoViewIfNeeded()
  const box = await selection.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 24)
  await page.mouse.up()
  expect((await selection.boundingBox()).y).toBeGreaterThan(box.y + 15)
  await page.getByText('重設裁剪框').click()
  await page.getByText('辨識框內姓名').click()
  await expect(page.getByText(/拼寫一致/)).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('button', { name: '姓名相符' })).toBeDisabled()
  await page.getByLabel('待核對姓名').fill('CHAN TAI MING')
  await expect(page.getByText(/拼寫不同或辨識有誤/)).toBeVisible()
  await expect(page.locator('#row-name')).not.toContainText('待補交')
  await page.getByText('人工確認不符，標記待補交').click()
  await expect(page.locator('#row-name')).toContainText('待補交')
  await expect(page.getByLabel('補交原因')).toHaveValue('姓名不符')
  await expect(page.getByLabel('待核對姓名')).toHaveValue('')
  await expect(page.getByText(/辨識結果/)).toHaveCount(0)
})

test('print layout isolates the chosen move and excludes other screens', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '直接核對' }).click()
  await page.getByText('交接總覽', { exact: true }).click()
  await page.getByLabel('已簽租約').selectOption('已核對')
  await page.getByLabel('水務署承接帳戶').check()
  await page.getByText('預覽交接摘要').click()
  const preview = page.locator('main .handover-summary')
  await expect(preview).toBeVisible()
  await expect(preview).toContainText('水務署承接帳戶')
  await page.emulateMedia({ media: 'print' })
  await expect(preview).toBeHidden()
  const report = page.locator('#handover-report')
  await expect(report).toBeVisible()
  await expect(report).toContainText(/已簽租約\s*已核對/)
  await expect(report).toContainText('水務署承接帳戶')
  await expect(page.locator('header')).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('button', { name: '遷出', exact: true }).click()
  await expect(report).not.toContainText('已簽租約')
})

test('meter OCR keeps leading zeroes and waits for confirmation', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '直接核對' }).click()
  await page.getByRole('button', { name: '資料收集' }).click()
  await page.getByText('賬單及錶讀數 OCR').click()
  await page.getByLabel('相片欄位').selectOption('reading')
  const image = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 460
    c.height = 110
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 460, 110)
    ctx.fillStyle = 'black'
    ctx.font = 'bold 72px Arial'
    ctx.fillText('001234', 90, 82)
    return c.toDataURL().split(',')[1]
  })
  await page.getByLabel('選擇賬單或錶面相片').setInputFiles({
    name: 'meter.png',
    mimeType: 'image/png',
    buffer: Buffer.from(image, 'base64'),
  })
  await page.getByText('辨識框內錶讀數').click()
  await expect(page.getByLabel('資料 1')).toHaveValue('001234', { timeout: 15000 })
  await expect(page.getByText('已收集 · 點選可修改或共用')).toHaveCount(0)
})
