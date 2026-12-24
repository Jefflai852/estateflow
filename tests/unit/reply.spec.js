import { beforeEach, it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
let store
beforeEach(() => {
  setActivePinia(createPinia())
  store = useTransfer()
})
it('keeps answers in the draft only, protects edits and clears them on reset', () => {
  store.generate()
  expect(store.draft.form.items).toHaveLength(2)
  const original = store.proposed
  store.reviewed = true
  store.fillAnswer(0, '已核實')
  expect(store.draft.text).toContain('｜已核實')
  expect(store.proposed).toBe(original)
  expect(store.canShare).toBe(false)
  store.generate()
  expect(store.draft.text).toContain('｜已核實')
  store.recipient = 'p1'
  store.fillAnswer(1, '不應寫入')
  expect(store.draft.text).not.toContain('不應寫入')
  store.generate(true)
  expect(store.draft.text).not.toContain('｜已核實')
  store.edit('手動修改')
  store.fillAnswer(0, '不應寫入')
  expect(store.draft.text).toBe('手動修改')
  store.reset()
  expect(store.draft).toBeNull()
})
it('only asks about explicitly authorised relay items and avoids duplicate requests', () => {
  const b = store.bundle
  b.toggle('water')
  b.toggle('gas')
  b.apply('p1', '2027-02-01')
  b.mode = 'relay'
  b.scope = ['water:contact', 'gas:contact']
  b.generate()
  expect(b.draft.form.items).toHaveLength(2)
  expect(b.draft.text).toContain('【水務、煤氣】聯絡方式')
  expect(b.draft.text).not.toContain('2027-02-01')
  b.fillAnswer(0, '已確認')
  b.scope = ['gas:date']
  expect(b.stale).toBe(true)
  b.generate(true)
  expect(b.draft.form.items).toHaveLength(1)
  expect(b.draft.text).not.toMatch(/水務|聯絡方式|已確認/)
  expect(b.draft.text).toContain('2027-02-01')
  store.select('gas')
  store.setStatus('date', 'checked')
  expect(b.proposed).toBe('')
  expect(b.canShare).toBe(false)
})
it('verification asks for a time without requesting any code', () => {
  store.mode = 'verification'
  store.recipient = 'p1'
  store.generate()
  expect(store.draft.form.items.map((x) => x.question)).toEqual(['方便查收電郵的時段'])
  expect(store.draft.text).toContain('請勿傳送')
})

it('keeps service and bundle answers, approval and reset independent', () => {
  const bundle = store.bundle
  bundle.toggle('hke')
  store.generate()
  bundle.generate()
  store.reviewed = true
  bundle.reviewed = true
  expect(bundle.canShare).toBe(true)
  bundle.fillAnswer(0, '合併追問')
  expect(bundle.canShare).toBe(false)
  expect(store.canShare).toBe(true)
  expect(store.draft.text).not.toContain('合併追問')
  bundle.reset()
  expect(bundle.draft).toBeNull()
  expect(store.canShare).toBe(true)
})

it('keeps answers and requires another review when switching formats', () => {
  store.generate()
  store.fillAnswer(0, '確認')
  store.reviewed = true
  store.formatDraft(true)
  expect(store.canShare).toBe(false)
  expect(store.draft.text).toContain('：確認')
  expect(store.draft.text).not.toContain('＿＿＿')
  expect(store.draft.text).toContain('驗證碼')
  store.formatDraft(false)
  expect(store.draft.text).toContain('｜確認')
  store.recipient = 'p1'
  store.formatDraft(true)
  expect(store.draft.text).toContain('｜確認')
})
