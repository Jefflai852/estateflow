import { expect, it } from 'vitest'
import { termDates, rentalImport, hkTime, dueLabel } from '@/core/admin/tenancy'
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
it('imports exact calendar terms without financial fields', () => {
  const form = { start: '2028-02-29', end: '2030-02-28', term: 'fixed' }
  expect(rentalImport(form)).toEqual({ start: form.start, months: '24' })
  expect(rentalImport({ ...form, end: '2030-02-27' }).months).toBe('')
  expect(rentalImport({ ...form, term: 'open' }).months).toBe('')
  expect(rentalImport({ ...form, start: '2028-01-31', end: '2028-02-29' }).months).toBe('1')
})
