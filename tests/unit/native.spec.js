import { mount } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { App } from '@capacitor/app'
import { Share } from '@capacitor/share'
import { useAndroidBack, shareDraft } from '@/composables/useNative'

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
}))
vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(), minimizeApp: vi.fn() } }))
vi.mock('@capacitor/share', () => ({ Share: { share: vi.fn() } }))

it('closes an open sheet first, otherwise backgrounds the app and removes the listener on unmount', async () => {
  const sheet = ref('people')
  const close = vi.fn(() => {
    sheet.value = ''
  })
  const remove = vi.fn()
  App.addListener.mockResolvedValue({ remove })
  const wrapper = mount({
    setup() {
      useAndroidBack(sheet, close)
      return () => null
    },
  })
  const [event, back] = App.addListener.mock.calls[0]
  expect(event).toBe('backButton')
  back()
  expect(close).toHaveBeenCalledOnce()
  expect(App.minimizeApp).not.toHaveBeenCalled()
  back()
  expect(App.minimizeApp).toHaveBeenCalledOnce()
  wrapper.unmount()
  await Promise.resolve()
  expect(remove).toHaveBeenCalledOnce()
})

it('only shares reviewed drafts and makes no delivery claim on cancellation', async () => {
  const store = { canShare: false, draft: { text: '交接測試' } }
  await shareDraft(store)
  expect(Share.share).not.toHaveBeenCalled()
  store.canShare = true
  Share.share.mockRejectedValueOnce(new Error('Share canceled'))
  expect(await shareDraft(store)).toBe('')
  expect(Share.share).toHaveBeenCalledWith(expect.objectContaining({ text: store.draft.text }))
  Share.share.mockRejectedValueOnce(new Error('unavailable'))
  expect(await shareDraft(store)).toContain('複製')
})
