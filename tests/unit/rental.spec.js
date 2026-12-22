import { expect, it } from 'vitest'
import { termDates, partialRent, hkTime, dueLabel } from '@/core/admin/tenancy'
import { createPinia, setActivePinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
import { useRental } from '@/stores/rental'
import { useStamp } from '@/stores/stamp'
const lease = { start: '2028-02-29', months: 24, fixed: 12, notice: 1, free: 2, early: false }
it('anchors lease months, leap days and advance notice to commencement', () => {
  const t = termDates(lease)
  expect(t.end).toBe('2030-02-28')
  expect(t.lockedUntil).toBe('2029-02-28')
  expect(t.noticeStart).toBe('2029-03-01')
  expect(t.breakEnd).toBe('2029-03-28')
  expect(t.paidFrom).toBe('2028-03-02')
  expect(termDates({ ...lease, early: true }).breakEnd).toBe(t.lockedUntil)
  expect(termDates({ ...lease, start: '2027-01-31', fixed: 1 }).liveFrom).toBe('2027-03-01')
  expect(termDates({ ...lease, fixed: 24 }).liveFrom).toBe('')
  expect(termDates({ ...lease, free: 800 }).error).toBeTruthy()
  expect(termDates({ ...lease, notice: '' }).error).toBeTruthy()
})
it('deducts free days, handles leap February and rounds only the final payment', () => {
  const start = '2028-02-01',
    t = termDates({ ...lease, start })
  const calc = (opts) =>
    partialRent({ rent: '2900', from: start, to: '2028-02-10', ...opts }, start, t)
  expect(calc({}).amount).toBe(800)
  expect(calc({ basis: 'thirty' }).amount).toBe(773.33)
  expect(calc({ basis: 'annual' }).amount).toBe(762.74)
  expect(calc({ to: '2028-02-02' }).amount).toBe(0)
  expect(calc({ to: '2028-03-01' }).error).toBeTruthy()
})
it('checks HK local reminders, clears them on applicant change and resets document progress', () => {
  expect(hkTime(Date.parse('2027-01-01T16:05Z'))).toBe('2027-01-02T00:05')
  expect(dueLabel('2027-01-03', '2027-01-02T00:05')).toBe('明日')
  setActivePinia(createPinia())
  const s = useTransfer(),
    r = useRental(),
    stamp = useStamp()
  r.checked.push('租約')
  expect(s.started).toBe(true)
  s.work.verifyAt = '2027-01-02T12:00'
  s.changeApplicant('p2')
  expect(s.work.verifyAt).toBe('')
  stamp.form.signed = '2027-01-01'
  r.stamped = stamp.form.signed
  stamp.form.signed = '2027-02-02'
  expect(r.stamped).toBe('')
  s.reset()
  expect(r.checked).toEqual([])
  expect(s.started).toBe(false)
})
