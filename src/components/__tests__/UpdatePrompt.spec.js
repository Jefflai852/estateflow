import { beforeEach, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import UpdatePrompt from '../feedback/UpdatePrompt.vue'
import { useTransfer } from '@/stores/transfer'
import { useRegisterSW } from 'virtual:pwa-register/vue'

vi.mock('virtual:pwa-register/vue', () => ({ useRegisterSW: vi.fn() }))
beforeEach(() => setActivePinia(createPinia()))

it('AC-08 defers an update until the active session has ended', async () => {
  const update = vi.fn()
  useRegisterSW.mockReturnValue({ needRefresh: ref(true), updateServiceWorker: update })
  const store = useTransfer()
  store.work.items.name.status = 'received'
  const ui = mount(UpdatePrompt)
  expect(ui.text()).toContain('稍後更新')
  await ui.get('button').trigger('click')
  expect(ui.text()).toBe('')
  expect(update).not.toHaveBeenCalled()
  expect(store.work.items.name.status).toBe('received')
  store.reset()
  await ui.vm.$nextTick()
  expect(ui.text()).toContain('立即更新')
  await ui.get('button').trigger('click')
  expect(update).toHaveBeenCalledWith(true)
  ui.unmount()
})
