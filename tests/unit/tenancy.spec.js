import { it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { settlement, feeSummary } from '@/core/stamp/fees'
import { useStamp } from '@/stores/stamp'
import { useFees } from '@/stores/fees'
import { useTransfer } from '@/stores/transfer'
import { isName, normalizeName } from '@/core/rules/name'
const input = {
  deposit: '30,000',
  advance: '15000',
  paid: '5000',
  tenantFee: '7500',
  ownerFee: '6000',
  share: 'equal',
  duty: '905.01',
}
it('accounts for every cent and limits each party to their own charges', () => {
  const r = settlement(input)
  expect(r).toMatchObject({
    balance: 4000000,
    tenant: 45251,
    owner: 45250,
    tenantDue: 4795251,
    ownerDue: 645250,
  })
  expect(feeSummary(r, 'p1')).not.toContain('業主佣金')
  expect(feeSummary(r, 'p2')).not.toContain('租客佣金')
  expect(settlement({ ...input, share: 'tenant' }).owner).toBe(0)
  expect(settlement({ ...input, share: 'owner' }).tenant).toBe(0)
})
it.each([
  { paid: '45001' },
  { deposit: '-2' },
  { advance: '1.234' },
  { share: '' },
  { duty: '12,34' },
  { tenantFee: '' },
])('rejects incomplete or inconsistent fees %o', (patch) => {
  expect(settlement({ ...input, ...patch }).error).toBeTruthy()
})
it('invalidates on stamp changes and clears both sets of documents at end', () => {
  setActivePinia(createPinia())
  const t = useTransfer(),
    s = useStamp(),
    fees = useFees()
  t.bundle.documents['已簽租約'] = '已核對'
  expect(t.started).toBe(true)
  t.direction(true)
  expect(t.bundle.documents).toEqual({})
  Object.assign(fees.form, input, { linked: true })
  expect(fees.proposed).toBe('')
  Object.assign(s.form, {
    start: '2027-01-01',
    end: '2028-12-31',
    method: 'monthly',
    amount: '15000',
    copies: '1',
  })
  expect(fees.result.tenantDue).toBe(4795250)
  fees.generate()
  fees.reviewed = true
  expect(fees.canShare).toBe(true)
  s.form.amount = '16000'
  expect(fees.canShare).toBe(false)
  expect(fees.stale).toBe(true)
  t.reset()
  expect(t.started).toBe(false)
  expect(t.bundle.documents).toEqual({})
  expect(fees.draft).toBeNull()
})
it('allows spacing variations but preserves spelling and rejects ID numbers', () => {
  expect(normalizeName(' 陳 大 文 ')).toBe('陳大文')
  expect(normalizeName(' Chan   Tai Man')).toBe('CHAN TAI MAN')
  expect(normalizeName("O'NEIL")).not.toBe('ONEIL')
  expect(isName('ABC1234')).toBe(false)
  expect(isName('A\nB')).toBe(false)
  expect(isName('陳大文')).toBe(true)
})
