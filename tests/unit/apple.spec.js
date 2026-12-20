import { afterEach, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import HomePage from '@/pages/HomePage.vue'

vi.mock('@/components/feedback/UpdatePrompt.vue', () => ({ default: { template: '<div />' } }))
vi.mock('/estateflow.svg', () => ({ default: '/estateflow.svg' }))
let page
afterEach(() => {
  page?.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function start(standalone) {
  vi.stubGlobal('matchMedia', () => ({
    matches: standalone,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone')
  page = mount(HomePage, { global: { plugins: [createPinia()] } })
}
it('opens the iPhone guide and copies only the origin and root path', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal(
    'navigator',
    Object.create(navigator, {
      clipboard: { value: { writeText } },
      userAgent: { get: () => 'iPhone', configurable: true },
    }),
  )
  window.history.replaceState({}, '', '/?private=123#draft')
  start(false)
  page.get('dialog').element.showModal = vi.fn()
  await page
    .findAll('button')
    .find((b) => b.text().includes('加入 iPhone'))
    .trigger('click')
  expect(page.get('dialog').text()).toContain('Safari')
  await page
    .findAll('button')
    .find((b) => b.text().includes('複製網站網址'))
    .trigger('click')
  expect(writeText).toHaveBeenCalledWith(location.origin + '/')
})
it('hides the prompt when launched from the home screen', () => {
  start(true)
  expect(page.text()).not.toContain('加入 iPhone')
})
