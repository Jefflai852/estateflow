import { test, expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const dialog = (page) => page.getByRole('dialog')
const progress = (page) => page.getByRole('progressbar')
async function chooseTenant(page) {
  await page.getByRole('button', { name: /相關人士/ }).click()
  await dialog(page).getByLabel('申請人').selectOption('p1')
  await button(page, '返回清單').click()
}
async function checkDate(page, value) {
  await page.locator('#row-date').click()
  await page.locator('input[type=date]').fill(value)
  await button(page, '已核對').click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('港燈電力賬戶轉名')
})

test('AC-01/03/04 mobile checklist, deferred verification and admin handover', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await chooseTenant(page)
  await button(page, '核對物業及現有電力賬戶').click()
  await checkDate(page, '2027-06-01')
  await page.locator('#row-name').click()
  await expect(button(page, '姓名相符')).toBeDisabled()
  await button(page, '已收到待核對').click()
  await expect(progress(page)).toHaveAttribute('value', '2')
  await button(page, '姓名相符').click()
  await button(page, '核對聯絡資料及電郵').click()
  await button(page, '核對通訊地址').click()
  await page.locator('#row-billing').click()
  await expect(button(page, '客戶已確認')).toBeDisabled()
  for (const select of await page.locator('#detail-billing select:has(option[value=""])').all()) {
    await select.selectOption({ index: 1 })
  }
  await button(page, '客戶已確認').click()
  await page.locator('#row-verification').click()
  await page.getByLabel('電郵控制者').selectOption('p2')
  await expect(button(page, '延後驗證')).toBeDisabled()
  await expect(progress(page)).toHaveAttribute('value', '6')
  await page.getByRole('checkbox').check()
  await button(page, '延後驗證').click()
  await expect(progress(page)).toHaveAttribute('value', '7')
  await expect(page.locator('#row-verification')).toContainText('待驗證')
  await button(page, '交接訊息').click()
  await expect(dialog(page).getByLabel('本次收件人')).toHaveValue('p4')
  await expect(page.locator('textarea')).toHaveValue(/2027-06-01.*待驗證.*業主/s)
  await expect(button(page, '開啟 WhatsApp')).toBeDisabled()
  await dialog(page).getByRole('checkbox').check()
  await expect(page.getByRole('link', { name: '開啟 WhatsApp' })).toHaveAttribute(
    'href',
    /^https:\/\/wa.me\/\?text=/,
  )
  await button(page, '關閉').click()
  await page.getByRole('checkbox').uncheck()
  await expect(progress(page)).toHaveAttribute('value', '6')
  await expect(page.getByText('準備完成')).toHaveCount(0)
})

test('AC-02/05/06 personal data stays in scope, cancelled edits persist and stale drafts are blocked', async ({
  page,
}) => {
  await chooseTenant(page)
  await button(page, '產生訊息').click()
  const draft = page.locator('textarea')
  await expect(draft).toHaveValue(/賬戶號碼/)
  await expect(draft).not.toHaveValue(/聯絡電話/)
  await draft.fill('這是手動修改')
  page.once('dialog', (prompt) => prompt.dismiss())
  await button(page, '重新產生草稿').click()
  await expect(draft).toHaveValue('這是手動修改')
  await dialog(page).getByRole('checkbox').check()
  await page.getByLabel('本次收件人').selectOption('p1')
  await expect(dialog(page).getByRole('alert')).toContainText('草稿已過時')
  await expect(button(page, '複製')).toBeDisabled()
  page.once('dialog', (prompt) => prompt.accept())
  await button(page, '重新產生草稿').click()
  await expect(draft).toHaveValue(/聯絡電話/)
  await expect(draft).not.toHaveValue(/賬戶號碼/)
  await page.getByLabel('訊息用途').selectOption('relay')
  await expect(button(page, '重新產生草稿')).toBeDisabled()
  await dialog(page).getByLabel('申請人姓名').check()
  await button(page, '重新產生草稿').click()
  await expect(draft).toHaveValue(/姓名/)
  await expect(draft).not.toHaveValue(/聯絡電話/)
  await button(page, '關閉').click()
  await checkDate(page, '2027-05-22')
  await page.getByRole('button', { name: /產生訊息.*草稿已過時/ }).click()
  await expect(button(page, '開啟 WhatsApp')).toBeDisabled()
  await expect(dialog(page).getByRole('alert')).toContainText('草稿已過時')
})

test('AC-07 switching tabs keeps state, reload and end each clear the work', async ({
  page,
  context,
}) => {
  await button(page, '核對物業及現有電力賬戶').click()
  await button(page, '產生訊息').click()
  await page.locator('textarea').fill('只留在記憶體的測試字串')
  await dialog(page).getByRole('checkbox').check()
  await context.route('https://wa.me/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Test destination' }),
  )
  const popup = page.waitForEvent('popup')
  await page.getByRole('link', { name: '開啟 WhatsApp' }).click()
  const whatsapp = await popup
  await whatsapp.close()
  await page.bringToFront()
  await expect(page.locator('textarea')).toHaveValue('只留在記憶體的測試字串')
  await expect(progress(page)).toHaveAttribute('value', '1')
  const storage = await page.evaluate(() => ({
    local: { ...localStorage },
    session: { ...sessionStorage },
  }))
  expect(storage.local).toEqual({})
  // Vue Router can save the viewport on visibilitychange, never application state.
  const { 'vue-router:scroll': scroll, ...other } = storage.session
  expect(other).toEqual({})
  for (const position of Object.values(JSON.parse(scroll || '{}'))) {
    expect(position).toEqual({ left: expect.any(Number), top: expect.any(Number) })
  }
  await page.reload()
  await expect(progress(page)).toHaveAttribute('value', '0')
  await button(page, '產生訊息').click()
  await expect(page.locator('textarea')).not.toHaveValue(/測試字串/)
  await button(page, '關閉').click()
  await chooseTenant(page)
  await button(page, '核對通訊地址').click()
  await button(page, '結束工作').click()
  await button(page, '確認結束工作').click()
  await expect(progress(page)).toHaveAttribute('value', '0')
  await expect(page.locator('.roles')).toContainText('申請人未確認')
})

test('small screens retain usable controls without horizontal scrolling', async ({ page }) => {
  for (const width of [320, 375, 412, 768]) {
    await page.setViewportSize({ width, height: 740 })
    await page.locator('#row-date').click()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    await button(page, '產生訊息').click()
    expect(await dialog(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await button(page, '關閉').click()
  }
})

test('email notification is addressed to the confirmed controller only', async ({ page }) => {
  await page.locator('#row-verification').click()
  await page.getByLabel('電郵控制者').selectOption('p2')
  await button(page, '預約驗證訊息').click()
  await expect(page.getByLabel('本次收件人')).toHaveValue('p2')
  await expect(page.locator('textarea')).toHaveValue(/查收電郵/)
  await expect(page.locator('textarea')).not.toHaveValue(/賬戶號碼/)
  await button(page, '關閉').click()
  await page.getByLabel('電郵控制者').selectOption('p1')
  await button(page, '預約驗證訊息').click()
  await expect(page.getByLabel('本次收件人')).toHaveValue('p1')
  await expect(button(page, '複製')).toBeDisabled()
})

test('water and gas isolate drafts, scope and conditional requirements', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await button(page, '水務').click()
  await chooseTenant(page)
  const path = page.locator('.situation select')
  await path.selectOption('joint')
  await expect(page.locator('#row-joint')).toBeVisible()
  await button(page, '水務資源').click()
  await expect(dialog(page).getByRole('link', { name: /PDF/ })).toHaveAttribute(
    'href',
    /wwo1145.pdf/,
  )
  await button(page, '關閉').click()
  await button(page, '產生訊息').click()
  await expect(page.locator('textarea')).toHaveValue(/WWO 1145/)
  await button(page, '關閉').click()
  await path.selectOption('removed')
  await expect(page.locator('#row-joint')).toHaveCount(0)
  await expect(page.locator('#row-removed')).toBeVisible()
  await page.locator('footer .message').click()
  await expect(button(page, '開啟 WhatsApp')).toBeDisabled()
  await button(page, '重新產生草稿').click()
  await expect(page.locator('textarea')).not.toHaveValue(/WWO 1145/)
  await button(page, '關閉').click()
  await button(page, '煤氣').click()
  await expect(page.locator('.roles')).toContainText('未確認')
  await path.selectOption('connect')
  await expect(page.locator('#row-connect')).toContainText('上門')
  await path.selectOption('connected')
  await expect(page.locator('#row-connect')).toHaveCount(0)
  await chooseTenant(page)
  await checkDate(page, '2027-07-12')
  await button(page, '核對用氣地址及接駁狀況').click()
  await button(page, '核對最新煤氣錶度數照片').click()
  await button(page, '核對完整租約或臨時買賣合約').click()
  await button(page, '核對聯絡及通訊資料').click()
  await page.locator('#row-name').click()
  await button(page, '已收到待核對').click()
  await button(page, '姓名相符').click()
  await page.locator('#row-billing').click()
  await expect(button(page, '客戶已確認')).toBeDisabled()
  for (const select of await page.locator('#detail-billing select:has(option[value=""])').all()) {
    await select.selectOption({ index: 1 })
  }
  await button(page, '客戶已確認').click()
  await button(page, '交接訊息').click()
  await expect(page.locator('textarea')).toHaveValue(/煤氣.*2027-07-12.*照片/s)
  await expect(page.locator('textarea')).not.toHaveValue(/水錶|港燈|電郵驗證|上門/)
  await button(page, '關閉').click()
  await button(page, '水務').click()
  await expect(path).toHaveValue('removed')
  await button(page, '結束工作').click()
  await button(page, '確認結束工作').click()
  await button(page, '煤氣').click()
  await expect(progress(page)).toHaveAttribute('value', '0')
  await expect(path).toHaveValue('')
})

test('theme follows system until set manually and layout adapts', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: /外觀：跟隨系統/ }).click()
  await expect(root).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: /外觀：淺色/ }).click()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await page.setViewportSize({ width: 1024, height: 768 })
  const summary = page.locator('.summary')
  const list = page.locator('.checklist')
  expect((await summary.boundingBox()).x).toBeGreaterThan((await list.boundingBox()).x)
  await page.setViewportSize({ width: 360, height: 800 })
  expect((await summary.boundingBox()).y).toBeLessThan((await list.boundingBox()).y)
})

test('search and batch selection are limited to visible ordinary rows', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 704 })
  const search = page.getByRole('searchbox')
  await search.fill('通訊')
  await expect(page.locator('.item')).toHaveCount(1)
  await button(page, '批量核對').click()
  await button(page, '選取通訊地址').click()
  await button(page, '確認核對 1 項').click()
  await expect(progress(page)).toHaveAttribute('value', '1')
  await button(page, '撤銷上次核對操作').click()
  await expect(progress(page)).toHaveAttribute('value', '0')
  await search.fill('姓名')
  await expect(button(page, '批量核對')).toBeDisabled()
  await search.fill('不存在')
  await expect(page.getByText('找不到相符項目')).toBeVisible()
  await button(page, '清除搜尋').click()
  await expect(page.locator('.item')).toHaveCount(7)
})
