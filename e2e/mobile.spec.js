import { Buffer } from 'node:buffer'
import { test, expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })

async function fits(page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const dialog = document.querySelector('dialog[open]')
        const root = dialog || document.documentElement
        const bar = document.querySelector('footer, .dock') || document.documentElement
        return root.scrollWidth <= root.clientWidth + 1 && bar.scrollWidth <= bar.clientWidth + 1
      }),
    )
    .toBe(true)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '直接核對' }).click()
  await expect(button(page, '港燈')).toBeVisible()
})

test('touch checklist keeps each service selection through rotation', async ({ page }) => {
  const { width, height } = page.viewportSize()
  await fits(page)
  const quick = button(page, '核對物業及現有電力賬戶')
  expect((await quick.boundingBox()).width).toBeGreaterThanOrEqual(44)
  await quick.tap()
  await button(page, '水務').tap()
  const path = page.locator('.situation select')
  await path.selectOption('joint')
  await page.setViewportSize({ width: height, height: width })
  await fits(page)
  await button(page, '煤氣').tap()
  await path.selectOption('connected')
  await button(page, '煤氣資源').tap()
  await expect(page.getByRole('dialog')).toBeVisible()
  await fits(page)
  await button(page, '關閉').tap()
  await page.setViewportSize({ width: 320, height: 568 })
  await fits(page)
  await button(page, '水務').tap()
  await expect(path).toHaveValue('joint')
  await fits(page)
  await button(page, '港燈').tap()
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1')
  await page.locator('#row-date').tap()
  await page.locator('input[type=date]').fill('2027-06-01')
  await fits(page)
})

test('draft remains editable above a simulated keyboard and requires review', async ({ page }) => {
  await page.getByRole('button', { name: /相關人士/ }).tap()
  await page.getByRole('dialog').getByLabel('申請人').selectOption('p1')
  await button(page, '返回清單').tap()
  await button(page, '產生訊息').tap()
  const draft = page.locator('textarea')
  await draft.fill('手機草稿')
  await page.evaluate(() => {
    Object.defineProperties(window.visualViewport, {
      height: { configurable: true, value: 300 },
      offsetTop: { configurable: true, value: 42 },
    })
    window.visualViewport.dispatchEvent(new Event('resize'))
  })
  await expect
    .poll(() =>
      page.evaluate(() => {
        const field = document.querySelector('textarea').getBoundingClientRect()
        const header = document.querySelector('.sheet-top').getBoundingClientRect()
        return header.top >= 41 && field.top >= header.bottom - 1 && field.bottom <= 343
      }),
    )
    .toBe(true)
  await page.evaluate(() => {
    delete window.visualViewport.height
    delete window.visualViewport.offsetTop
    window.visualViewport.dispatchEvent(new Event('resize'))
  })
  await page.setViewportSize({ width: 320, height: 568 })
  await fits(page)
  await expect(draft).toHaveValue('手機草稿')
  await expect(button(page, '開啟 WhatsApp')).toBeDisabled()
  await page.getByRole('dialog').getByRole('checkbox').tap()
  await expect(page.getByRole('link', { name: '開啟 WhatsApp' })).toHaveAttribute(
    'href',
    'https://wa.me/?text=' + encodeURIComponent('手機草稿'),
  )
  await button(page, '關閉').tap()
  await expect(page.locator('body')).not.toHaveClass(/locked/)
})

test('installation is optional and requires an explicit tap', async ({ page }) => {
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.prompt = () => window.dispatchEvent(new Event('appinstalled'))
    window.dispatchEvent(event)
  })
  await button(page, '使用指南').tap()
  const guide = page.getByRole('dialog')
  await expect(guide).toContainText('Safari')
  await expect(guide).toContainText('Android')
  await fits(page)
  await button(page, '安裝 EstateFlow').tap()
  await expect(guide).not.toContainText('加入主畫面')
})

test('CLP agent guidance and customer follow-up remain separate from HK Electric', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await button(page, '中電').tap()
  await page.locator('.situation select').selectOption('agent')
  await fits(page)
  await expect(page.locator('#row-agent')).toBeVisible()
  await expect(page.locator('#row-verification')).toHaveCount(0)
  await button(page, '中電資源').tap()
  await expect(page.getByRole('link', { name: /地產代理/ })).toHaveAttribute(
    'href',
    /^https:\/\/www\.clp\.com\.hk\/zh\/help-support\//,
  )
  await button(page, '關閉').tap()
  await page.getByRole('button', { name: /相關人士/ }).tap()
  await page.getByRole('dialog').getByLabel('申請人').selectOption('p1')
  await button(page, '返回清單').tap()
  await button(page, '產生訊息').tap()
  await page.getByLabel('本次收件人').selectOption('p1')
  await button(page, '重新產生草稿').tap()
  await expect(page.locator('textarea')).toHaveValue(/中電.*驗證電郵/s)
  await button(page, '關閉').tap()
  await page.locator('.situation select').selectOption('self')
  await expect(page.locator('#row-agent')).toHaveCount(0)
  await expect(page.locator('#row-self')).toBeVisible()
  await button(page, '港燈').tap()
  await expect(page.locator('.roles')).toContainText('未確認')
})

test('quick entry keeps optional readings separate for each move', async ({ page }) => {
  await button(page, '遷出').tap()
  await page.getByLabel('水務署結束帳戶').check()
  await page.getByLabel('煤氣終止賬戶').check()
  await page.getByLabel('共用申請人').selectOption('p1')
  await page.getByLabel('共用生效日期').fill('2027-05-12')
  await button(page, '套用至已選服務').tap()
  await page.getByLabel('水錶讀數（選填）').fill('0')
  await page.getByLabel('申請情況').first().selectOption('close')
  await page.setViewportSize({ width: 320, height: 640 })
  await fits(page)
  await button(page, '合併訊息').tap()
  await expect(page.locator('textarea')).toHaveValue(/水務、煤氣/)
  await expect(page.locator('textarea')).not.toHaveValue(/讀數/)
  await button(page, '關閉').tap()
  await button(page, '入住').tap()
  await page.getByLabel('水務署承接帳戶').check()
  await expect(page.getByLabel('水錶讀數（選填）')).toHaveValue('')
  await button(page, '遷出').tap()
  await expect(page.getByLabel('水錶讀數（選填）')).toHaveValue('0')
  await expect(page.getByLabel('煤氣錶讀數（選填）')).toHaveValue('')
  await page.locator('.service button').first().tap()
  await expect(page.locator('.situation select')).toHaveValue('close')
  await expect(page.locator('#row-date')).toContainText('2027-05-12')
})

test('lease calculator checks dates, split and stale drafts at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await fits(page)
  await button(page, '釐印費').tap()
  await page.getByLabel('租期開始日期').fill('2027-01-01')
  await button(page, '2 年').tap()
  await expect(page.getByLabel('租期終止日期')).toHaveValue('2028-12-31')
  await page.getByRole('combobox', { name: '租金計算方式' }).selectOption('monthly')
  await page.getByLabel('每月租金（港元）').fill('15000')
  await page.getByLabel('複本及對應本份數').fill('1')
  await page.getByLabel('簽立日期（選填）').fill('2026-12-20')
  await expect(page.locator('.estimate')).toContainText('HK$905')
  await expect(page.locator('.estimate')).toContainText('HK$452.5')
  await expect(page.locator('.estimate')).toContainText('2027-01-19')
  await fits(page)
  await button(page, '產生草稿').tap()
  await page.getByRole('dialog').getByRole('checkbox').check()
  await expect(page.getByRole('link', { name: '開啟 WhatsApp' })).toBeVisible()
  await page.getByLabel('每月租金（港元）').fill('16000')
  await expect(button(page, '開啟 WhatsApp')).toBeDisabled()
  await button(page, '關閉').tap()
  await button(page, '釐印費').tap()
  await expect(page.getByLabel('每月租金（港元）')).toHaveValue('16000')
  await button(page, '非固定租期').tap()
  await expect(page.getByLabel('平均年租（港元）')).toHaveValue('')
  await button(page, '關閉').tap()
  await button(page, '結束工作').tap()
  await button(page, '確認結束工作').tap()
  await page.getByRole('button', { name: '直接核對' }).click()
  await button(page, '釐印費').tap()
  await expect(page.getByLabel('租期開始日期')).toHaveValue('')
})

test('Apple installation guide is accessible from the guide without exposing URL parameters', async ({
  page,
}) => {
  await page.goto('/?private=123#draft')
  await button(page, '使用指南').tap()
  await button(page, 'iPhone／iPad 安裝教學').tap()
  const guide = page.getByRole('dialog')
  await expect(guide).toContainText('Safari')
  await expect(guide).toContainText(new URL(page.url()).origin + '/')
  await expect(guide).not.toContainText('private=123')
  await expect(button(page, '複製網站網址')).toBeVisible()
  await fits(page)
  await button(page, '關閉').tap()
  await expect(guide).toBeHidden()
})

test('signing fee statement separates commissions', async ({ page }) => {
  await button(page, '簽約費用').tap()
  const dialog = page.getByRole('dialog')
  for (const [name, value] of Object.entries({
    按金: '30000',
    上期租金: '15000',
    已付訂金: '5000',
    租客佣金: '7500',
    業主佣金: '6000',
    釐印費總額: '905',
  })) {
    await dialog.getByLabel(name, { exact: true }).fill(value)
  }
  await dialog.getByLabel('釐印費分攤').selectOption('equal')
  await expect(dialog).toContainText('47,952.5')
  await button(page, '產生草稿').tap()
  await expect(dialog.locator('textarea')).not.toHaveValue(/業主佣金/)
  await fits(page)
})

test('reply table updates WhatsApp text without changing checklist progress', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await button(page, '產生訊息').tap()
  const dlg = page.getByRole('dialog')
  const table = dlg.getByRole('table', { name: '回覆表格' })
  await expect(table).toBeVisible()
  await fits(page)
  const first = table.getByRole('textbox').first()
  await first.fill('已核實')
  const draft = dlg.locator('textarea')
  await expect(draft).toHaveValue(/1\. .*｜已核實\n2\. .*｜＿＿＿/)
  await dlg.getByRole('checkbox').check()
  const link = dlg.getByRole('link', { name: '開啟 WhatsApp' })
  await expect(link).toBeVisible()
  expect(new URL(await link.getAttribute('href')).searchParams.get('text')).toBe(
    await draft.inputValue(),
  )
  await button(page, '簡潔版').tap()
  await expect(draft).toHaveValue(/：已核實/)
  await expect(button(page, '開啟 WhatsApp')).toBeDisabled()
  await button(page, '填寫版').tap()
  await expect(first).toHaveValue('已核實')
  await first.fill('待核對')
  await expect(button(page, '開啟 WhatsApp')).toBeDisabled()
  await button(page, '關閉').tap()
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '0')
  await button(page, '產生訊息').tap()
  await expect(first).toHaveValue('待核對')
  await page.getByLabel('本次收件人').selectOption('p1')
  await expect(table).toBeHidden()
  await expect(button(page, '複製')).toBeDisabled()
})

test('photo can be rotated and adjusted before recognition', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.locator('#row-name').tap()
  await page.getByText('本機 OCR 姓名核對').tap()
  const photo = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 500
    canvas.height = 800
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 500, 800)
    ctx.fillStyle = 'black'
    ctx.fillText('SAMPLE', 180, 400)
    return canvas.toDataURL().split(',')[1]
  })
  await page.getByLabel(/選擇相片/).setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: Buffer.from(photo, 'base64'),
  })
  await expect(button(page, '辨識框內姓名')).toBeEnabled()
  await fits(page)
  const canvas = page.getByLabel('原相片')
  await expect(canvas).toHaveAttribute('width', '500')
  await button(page, '旋轉 90°').tap()
  await expect(canvas).toHaveAttribute('width', '800')
  await page.getByText('微調裁剪範圍').tap()
  await page.getByLabel('左邊界').fill('0.2')
  await expect(page.locator('.selection')).toHaveCSS('left', /\d+.*px/)
  await page.getByLabel('文字增強').uncheck()
  await fits(page)
  await button(page, '清除姓名及結果').tap()
  await expect(canvas).toHaveCount(0)
})

test('reads a tilted name below clipped print on an envelope', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '直接核對' }).click()
  await page.locator('#row-name').tap()
  await page.getByText('本機 OCR 姓名核對').tap()
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 132
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#eee'
    ctx.fillRect(0, 0, 480, 132)
    ctx.fillStyle = '#777'
    ctx.transform(1, 0, -0.14, 1, 0, 0)
    ctx.fillRect(33, 0, 3, 130)
    ctx.resetTransform()
    ctx.fillStyle = '#111'
    ctx.font = '32px Arial'
    ctx.fillText('12345', 390, 10)
    ctx.translate(150, 106)
    ctx.rotate(0.09)
    ctx.fillText('LAM MING', 0, 0)
    return canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
  })
  await page.getByLabel(/選擇相片/).setInputFiles({
    name: 'sample.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(image, 'base64'),
  })
  await button(page, '放大相片').tap()
  await expect(page.getByText('150%', { exact: true })).toBeVisible()
  await fits(page)
  await button(page, '辨識框內姓名').tap()
  await expect(page.getByText(/辨識結果/)).toContainText('LAM MING', { timeout: 12000 })
})

test('intake previews numbered replies and requires explicit confirmation', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '直接核對' }).click()
  await button(page, '資料收集').tap()
  await page
    .getByLabel('貼上 WhatsApp 回覆')
    .fill('1. 陳大文\n2. 2028年2月29日\n3. 客戶@example.com')
  await button(page, '預覽配對').tap()
  await expect(page.getByLabel('資料 2')).toHaveValue('2028-02-29')
  await fits(page)
  page.once('dialog', (d) => d.accept())
  await button(page, '確認套用').tap()
  await expect(page.getByText('已套用，請返回清單核對。')).toBeVisible()
  await button(page, '關閉').tap()
  await button(page, '資料收集').tap()
  await expect(page.getByText('中文姓名 · 陳大文')).toBeVisible()
})

test('rental admin shows the first paid day and clears reminders on end', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /租期計算/ }).tap()
  await page.getByLabel('起租日', { exact: true }).fill('2028-02-01')
  await expect(page.getByText(/租約到期 2030-01-31/)).toBeVisible()
  await page.getByLabel('起租免租（日）').fill('2')
  await expect(page.getByText('開始計租 2028-02-03')).toBeVisible()
  await page.getByLabel(/租約簽立日/).fill('2028-02-01')
  await page.getByLabel(/電郵驗證時間/).fill('2028-02-10T12:00')
  await fits(page)
  await button(page, '關閉').tap()
  await expect(page.getByText(/釐印期限 · 2028-03-02/)).toBeVisible()
  await expect(page.getByText(/電郵驗證 · 2028-02-10/)).toBeVisible()
  await button(page, '結束工作').tap()
  await button(page, '確認結束工作').tap()
  await expect(page.getByText(/釐印期限 · 2028/)).toHaveCount(0)
})

test('duplicate replies and date errors stay editable before applying', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await button(page, '資料收集').tap()
  const paste = page.getByLabel('貼上 WhatsApp 回覆')
  await paste.fill('１．29/2/2027\n２）12345678\n2. 87654321')
  await page.getByLabel('編號對照').selectOption('none')
  await expect(paste).not.toHaveValue('')
  await button(page, '預覽配對').tap()
  await expect(page.getByText('重複編號', { exact: true })).toHaveCount(2)
  await expect(button(page, '確認套用')).toBeDisabled()
  await expect(page.getByLabel('資料 1')).toHaveAttribute('aria-invalid', 'true')
  await page.getByLabel('資料 1').fill('29/2/2028')
  const checks = page.locator('.entry input[type="checkbox"]')
  await checks.nth(1).check()
  await checks.nth(2).check()
  await expect(button(page, '確認套用')).toBeDisabled()
  await checks.nth(1).uncheck()
  await expect(button(page, '確認套用')).toBeEnabled()
  await fits(page)
  page.once('dialog', (d) => d.dismiss())
  await button(page, '確認套用').tap()
  await expect(page.getByLabel('資料 3')).toHaveValue('87654321')
  page.once('dialog', (d) => d.accept())
  await page.getByLabel('編號對照').selectOption('single')
  await expect(paste).toHaveValue(/29\/2\/2027/)
  await expect(checks).toHaveCount(0)
})

test('lease date import respects cancellation', async ({ page }) => {
  await button(page, '釐印費').tap()
  await page.getByLabel('租期開始日期').fill('2028-02-29')
  await button(page, '1 年').tap()
  await button(page, '關閉').tap()
  await button(page, '租務行政').tap()
  page.once('dialog', (d) => d.dismiss())
  await button(page, '帶入釐印費資料').tap()
  await expect(page.getByLabel('總租期（月）')).toHaveValue('24')
  page.once('dialog', (d) => d.accept())
  await button(page, '帶入釐印費資料').tap()
  await expect(page.getByLabel('總租期（月）')).toHaveValue('12')
  await expect(page.getByText(/租約到期 2029-02-28/)).toBeVisible()
})

test('water opening routes distinguish first supply from takeover and reconnection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 })
  await button(page, '水務').tap()
  await fits(page)
  await page.getByRole('button', { name: /首次開戶/ }).tap()
  await expect(page.locator('#row-first')).toBeVisible()
  await button(page, '水務資源').tap()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('link', { name: /首次供水/ })).toHaveAttribute(
    'href',
    'https://www.wsd.gov.hk/',
  )
  await expect(dialog.getByRole('link', { name: /PDF|網上承接/ })).toHaveCount(0)
  await button(page, '關閉').tap()
  await page.locator('.situation select').selectOption('online')
  await expect(page.locator('#row-first')).toHaveCount(0)
  await button(page, '水務資源').tap()
  await expect(dialog.getByRole('link', { name: /網上承接/ })).toHaveAttribute('href', /takeUp/)
  await button(page, '關閉').tap()
  await page.locator('.situation select').selectOption('removed')
  await button(page, '水務資源').tap()
  await expect(dialog.getByRole('link', { name: /PDF/ })).toHaveAttribute('href', /wwo542c/)
})

test('home workflow keeps utility progress and lease documents separate', async ({ page }) => {
  await page.goto('/')
  await fits(page)
  await page.getByRole('button', { name: /入住開戶/ }).tap()
  await page.getByRole('button', { name: /水務署承接/ }).tap()
  await page.getByRole('button', { name: /開始辦理/ }).tap()
  await expect(page.getByLabel('水務署承接帳戶')).toBeChecked()
  await button(page, '3 核對').tap()
  await expect(page.locator('h1')).toContainText('水務')
  await button(page, '‹ 工作台').tap()
  await button(page, '工作進度').tap()
  await expect(page.getByText(/入住 · 水務 · 供水地址/)).toBeVisible()
  await button(page, '首頁').tap()
  await page.getByRole('button', { name: /文件核對/ }).tap()
  await page.getByLabel('租約草稿及雙方資料核對').check()
  await button(page, '關閉').tap()
  await expect(page.getByRole('button', { name: /文件核對/ })).toContainText('1 / 7')
  await page.getByRole('button', { name: /相片辨識/ }).tap()
  await expect(page.getByLabel('相片欄位')).toBeVisible()
  await fits(page)
})

test('CLP agent deadline, mobile validation and English follow-up at narrow width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await button(page, '中電').tap()
  await page.locator('.situation select').selectOption('agent')
  await button(page, '資料收集').tap()
  await page.getByText('直接填寫資料表').tap()
  await page.getByLabel('客戶手提電話').fill('+8613800000000')
  await page.getByLabel('電郵地址', { exact: true }).fill('sample@example.test')
  await button(page, '加入核對預覽').tap()
  await expect(button(page, '確認套用')).toBeDisabled()
  await page.getByLabel('欄位 1').selectOption('phone')
  page.once('dialog', (d) => d.accept())
  await button(page, '確認套用').tap()
  await expect(button(page, '複製電郵地址')).toBeVisible()
  await fits(page)
  await button(page, '關閉').tap()
  await button(page, '產生訊息').tap()
  await page.getByLabel('本次收件人').selectOption('p1')
  await page.getByLabel('對客訊息語言').selectOption('en')
  await expect(page.locator('textarea')).toHaveValue(/verification email/)
  await expect(page.locator('textarea')).not.toHaveValue(
    /sample@|138000|Which email|[\u4e00-\u9fff]/,
  )
  await fits(page)
  await button(page, '關閉').tap()
  await page.getByText('辦理進度及上門預約', { exact: false }).first().tap()
  await page.getByLabel('辦理階段').selectOption('client')
  await page.getByLabel('實際提交日期').fill('2024-02-25')
  await page.getByLabel('異常處理').selectOption('documents')
  await expect(page.getByText(/補交提醒日 2024-03-03/)).toBeVisible()
  await fits(page)
  await button(page, '‹ 工作台').tap()
  await button(page, '工作進度').tap()
  await page.getByRole('button', { name: /入住 · 中電 · 待補交文件/ }).tap()
  await expect(page.getByLabel('辦理階段')).toHaveValue('client')
})

test('visit preferences stay distinct from a confirmed interval', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await button(page, '煤氣').tap()
  await page.locator('.situation select').selectOption('connect')
  await page.locator('.tracker summary').tap()
  await page.getByRole('combobox', { name: '上門安排', exact: true }).selectOption('full')
  await page.getByLabel('首選時間（未預約）').fill('2027-01-03T10:00')
  await page.getByLabel('後備時間（未預約）').fill('2027-01-04T10:00')
  await fits(page)
  await page.getByRole('combobox', { name: '上門安排', exact: true }).selectOption('booked')
  await page.getByLabel('已確認上門日期').fill('2027-01-05')
  await page.getByLabel('開始時間').fill('13:00')
  await page.getByLabel('結束時間').fill('12:00')
  await expect(page.locator('.tracker [role=alert]')).toBeVisible()
  await page.getByLabel('結束時間').fill('15:00')
  await expect(page.locator('.tracker [role=alert]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /安排開門 · 13:00–15:00/ })).toBeVisible()
  await fits(page)
})

test('shared property and separate tenant profiles do not mix requests', async ({ page }) => {
  await button(page, '遷出').tap()
  await button(page, '入住').tap()
  await page.getByLabel('水務署承接帳戶').check()
  await page.getByLabel('住宅煤氣開戶').check()
  await page.getByLabel('共用物業地址').fill('EXAMPLE BUILDING A')
  await button(page, '套用至已選服務').tap()
  await page.getByText(/管理多名申請人/).tap()
  for (const name of ['租客甲', '租客乙']) {
    await page.getByLabel('申請人代稱').fill(name)
    await button(page, '新增申請人').tap()
  }
  const who = page.getByRole('combobox', { name: '申請人', exact: true })
  for (const [index, id] of ['person-1', 'person-2'].entries()) {
    page.once('dialog', (d) => d.accept())
    await who.nth(index).selectOption(id)
    await expect(who.nth(index)).toHaveValue(id)
  }
  await page.setViewportSize({ width: 320, height: 690 })
  await fits(page)
  await button(page, '合併訊息').tap()
  await page.getByRole('combobox', { name: '收件人', exact: true }).selectOption('p1')
  await page.getByLabel('本次對應申請人').selectOption('person-1')
  await button(page, '重新產生草稿').tap()
  await expect(page.locator('textarea')).toHaveValue(/水務/)
  await expect(page.locator('textarea')).not.toHaveValue(/煤氣|EXAMPLE|租客甲|租客乙/)
})
