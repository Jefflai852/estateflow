import { beforeEach, it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
let t
beforeEach(() => {
  setActivePinia(createPinia())
  t = useTransfer()
})

it('limits a bundle to one supplier and applies defaults without checking the date', () => {
  const b = t.bundle
  b.toggle('hke')
  b.toggle('water')
  b.toggle('clp')
  expect(b.ids).toEqual(['water', 'clp'])
  b.apply('p1', '2027-02-03')
  t.select('water')
  expect(t.work.date).toBe('2027-02-03')
  expect(t.result.count).toBe(0)
  t.changeDate('2027-02-05')
  t.select('clp')
  expect(t.work.date).toBe('2027-02-03')
  t.select('hke')
  expect(t.work.applicant).toBe('')
  expect(b.ready).toBe(false)
})
it('groups repeat requests, revokes stale consent, and isolates landlord and tenant', () => {
  const b = t.bundle
  b.toggle('water')
  b.toggle('gas')
  b.apply('p1', '')
  expect(b.proposed).not.toContain('聯絡方式')
  b.recipient = 'p1'
  expect(b.proposed.match(/聯絡方式/g)).toHaveLength(1)
  expect(b.proposed).not.toContain('水錶編號')
  b.mode = 'relay'
  b.recipient = 'p2'
  expect(b.proposed).toBe('')
  b.scope = ['water:contact']
  expect(b.proposed).toContain('聯絡方式')
  expect(b.proposed).not.toContain('煤氣')
  b.generate()
  b.reviewed = true
  expect(b.canShare).toBe(true)
  t.select('gas')
  t.changeDate('2027-01-30')
  expect(b.scope).toEqual([])
  expect(b.canShare).toBe(false)
  expect(b.stale).toBe(true)
  b.edit('保留手稿')
  b.generate()
  expect(b.draft.text).toBe('保留手稿')
  t.reset()
  expect(b.draft).toBeNull()
  expect(b.ids).toEqual([])
})
it('blocks unresolved issues and requires billing decisions', () => {
  t.changeApplicant('p1')
  t.followUp('name', 'error', '英文拼寫不同')
  t.recipient = 'p1'
  expect(t.proposed).toContain('英文拼寫不同')
  t.checkMany(['name'])
  expect(t.result.count).toBe(0)
  t.setStatus('billing', 'checked')
  expect(t.result.count).toBe(0)
  for (const [key, options] of Object.entries(t.config.billing)) t.setBill(key, options[0])
  t.setStatus('billing', 'checked')
  expect(t.result.count).toBe(1)
  t.setBill('賬單語言', '')
  expect(t.result.count).toBe(0)
})
