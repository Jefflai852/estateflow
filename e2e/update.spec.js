import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import process from 'node:process'

test('AC-08 a new service worker waits without discarding the open checklist', async ({
  page,
  browserName,
}) => {
  test.skip(
    !process.env.CI || browserName !== 'chromium',
    'Uses the production service worker in Chromium',
  )
  // Serve two worker revisions from an isolated origin without changing the build.
  let revision = 1
  const types = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.svg': 'image/svg+xml',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png',
  }
  const server = createServer(async (req, res) => {
    const file = req.url === '/' ? 'index.html' : req.url.slice(1)
    if (!/^((assets|ocr)\/)?[\w.-]+$/.test(file)) return res.writeHead(404).end()
    try {
      const data = await readFile('dist/' + file)
      res.writeHead(200, {
        'content-type': types[extname(file)] || 'application/octet-stream',
        'cache-control': 'no-store',
      })
      res.end(file === 'sw.js' ? data.toString() + '\n// revision ' + revision : data)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    await page.goto('http://127.0.0.1:' + server.address().port)
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await page.reload()
    await page.getByRole('button', { name: '直接核對' }).click()
    await page.getByRole('button', { name: '核對通訊地址' }).click()
    revision++
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })
    await page.getByRole('button', { name: '稍後更新' }).click()
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1')
    await page.getByRole('button', { name: '結束工作' }).click()
    await page.getByRole('button', { name: '確認結束工作' }).click()
    await expect(page.getByRole('button', { name: '立即更新' })).toBeVisible()
  } finally {
    server.close()
  }
})
