import { it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
import { parseReplies, splitAddress, valid, rowErrors } from '@/core/admin/intake'
it('checks numbering and dates before import', () => {
  const r = parseReplies('1. 姓名｜陳大文\n2. 2028年2月29日\n2. 新值\n3. 未知\n說明', [
    { question: '姓名' },
    { question: '日期' },
  ])
  expect(r.map((x) => x.selected)).toEqual([true, false, false, false, false])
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
it('matches full-width numbering and prioritises the meter label over phone length', () => {
  const rows = parseReplies('１．錶讀數｜00123456\n２）日期｜29/2/2028\n３：其他｜甲｜乙')
  expect(rows.map((row) => row.value)).toEqual(['00123456', '2028-02-29', '甲｜乙'])
  expect(rows[0].key).toBe('reading')
  expect(rowErrors(rows).size).toBe(0)
})
it('requires a single answer for repeated numbers and flags invalid calendar dates', () => {
  const rows = parseReplies('1. 29/02/2027\n2. 12345678\n2. test@example.com')
  expect(rows.map((row) => row.selected)).toEqual([true, false, false])
  expect(rowErrors(rows).get(rows[0])).toContain('日期')
  rows.forEach((row) => (row.selected = true))
  expect(rowErrors(rows).get(rows[2])).toContain('編號')
  rows[1].selected = false
  rows[0].value = '2027-02-28'
  expect(rowErrors(rows).size).toBe(0)
})
