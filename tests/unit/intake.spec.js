import { it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
import { parseReplies, splitAddress, valid } from '@/core/admin/intake'
it('checks numbering and dates before import', () => {
  const r = parseReplies('1. 姓名｜陳大文\n2. 2028年2月29日\n2. 新值\n3. 未知\n說明', [
    { question: '姓名' },
    { question: '日期' },
  ])
  expect(r.map((x) => x.selected)).toEqual([true, true, false, false, false])
  expect(r[0].key).toBe('zh')
  expect(r[1].value).toBe('2028-02-29')
  expect(valid('date', '2027-02-29')).toBe(false)
  expect(valid('reading', '0.0')).toBe(true)
  expect(valid('reading', '1.2.3')).toBe(false)
  expect(splitAddress('測試花園第3座12樓A室')).toEqual({
    estate: '測試花園',
    block: '3',
    floor: '12',
    unit: 'A',
  })
})
it('keeps private fields out of drafts, invalidates and clears on change', () => {
  setActivePinia(createPinia())
  const s = useTransfer()
  s.changeApplicant('p1')
  s.generate()
  s.verify('verified')
  s.sessionFor('hke').receive({
    zh: '測試名',
    email: 'sample@example.com',
    account: '0000123',
    date: '2027-01-02',
  })
  expect(s.work.verification).toBe('pending')
  expect(s.work.items.name.status).toBe('received')
  expect(s.stale).toBe(true)
  expect(s.proposed).not.toMatch(/測試名|0000123|sample@/)
  s.changeApplicant('p2')
  expect(s.work.records).toEqual({})
  s.sessionFor('water').receive({ en: 'TEST' })
  s.reset()
  expect(s.sessionFor('water').work.records).toEqual({})
})
