import { it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { calculateLease, deadline, lastDay, summary } from '@/core/stamp/lease'
import { useStamp } from '@/stores/stamp'
import { useTransfer } from '@/stores/transfer'

const fixed = {
  term: 'fixed',
  start: '2027-01-01',
  end: '2027-12-31',
  method: 'total',
  amount: '120,000',
  copies: '0',
}
it.each([
  ['2027-01-01', 0.25],
  ['2027-12-31', 0.25],
  ['2028-01-01', 0.5],
  ['2029-12-31', 0.5],
  ['2030-01-01', 1],
])('uses the inclusive end %s for the rate', (end, rate) => {
  expect(calculateLease({ ...fixed, end }).rate).toBe(rate)
})
it('rounds rent to hundreds then duty to dollars and keeps copies separate', () => {
  const form = { ...fixed, amount: '120000.01', copies: '2' }
  const result = calculateLease(form)
  expect(result).toMatchObject({ taxable: 120100, duty: 301, fees: 10, total: 311 })
  expect(summary(form, result)).toContain('HK$311')
  expect(calculateLease(fixed).duty).toBe(300)
  expect(calculateLease({ ...fixed, term: 'open', end: '' }).duty).toBe(300)
})
it('matches the IRD leap-day example inputs with a partial year', () => {
  const form = { ...fixed, start: '2024-02-29', end: '2025-08-02', amount: '329875.12' }
  expect(lastDay(form.start, 1)).toBe('2025-02-28')
  expect(calculateLease(form)).toMatchObject({
    duty: 1158,
    period: { years: 1, days: 155, yearDays: 365 },
  })
  expect(calculateLease({ ...form, method: 'monthly', amount: '16999.32' }).duty).toBe(1020)
  expect(deadline('2024-02-01')).toBe('2024-03-02')
})
it.each([
  { end: '2026-12-31' },
  { start: '2027-02-29' },
  { method: 'monthly' },
  { amount: '0' },
  { amount: '-50' },
  { amount: '1.123' },
  { amount: '12,34' },
  { amount: '1000000000000' },
  { copies: '-1' },
  { copies: '0.5' },
  { signed: '2027-13-01' },
])('rejects invalid inputs %o', (patch) => {
  expect(calculateLease({ ...fixed, ...patch }).error).toBeTruthy()
})
it('guards stale messages and clears work without mixing utility and rent data', () => {
  setActivePinia(createPinia())
  const t = useTransfer(),
    s = useStamp()
  Object.assign(s.form, fixed)
  expect(t.started).toBe(true)
  s.generate()
  s.reviewed = true
  expect(s.canShare).toBe(true)
  s.form.amount = '200000'
  expect(s.stale).toBe(true)
  expect(s.canShare).toBe(false)
  expect(t.proposed).not.toContain('200000')
  s.generate()
  s.reviewed = true
  s.recipient = 'p2'
  expect(s.canShare).toBe(false)
  t.reset()
  expect(s.draft).toBeNull()
  expect(s.form.amount).toBe('')
  expect(t.started).toBe(false)
})
