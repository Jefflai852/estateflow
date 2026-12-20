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

function finish(service, path) {
  t.select(service)
  t.changeApplicant('p1')
  t.choose(path)
  t.changeDate('2027-05-12')
  for (const [key, values] of Object.entries(t.config.billing)) t.setBill(key, values[0])
  for (const row of t.result.rows.filter((row) => row.required)) t.setStatus(row.id, 'checked')
}
it.each([
  ['hkeNew', 'changed'],
  ['hkeNew', 'disconnected'],
  ['hkeOut', 'close'],
  ['hkeOut', 'transfer'],
  ['clpOut', 'member'],
  ['clpOut', 'guest'],
  ['waterOut', 'close'],
  ['waterOut', 'joint'],
  ['gasOut', 'keep'],
  ['gasOut', 'remove'],
  ['gas', 'connected'],
])('allows %s / %s handover with no meter entry', (service, path) => {
  finish(service, path)
  expect(t.result.ready).toBe(true)
  t.mode = 'handoff'
  t.recipient = 'p4'
  expect(t.proposed).toContain(t.pathInfo.hint)
  expect(t.proposed).not.toMatch(/參考錶讀數|電郵驗證/)
  expect(t.proposed).toContain(t.config.outbound ? '原登記人' : '申請人')
  t.generate()
  t.reviewed = true
  t.sessionFor(service).changeReading('0')
  expect(t.canShare).toBe(false)
  expect(t.proposed).toContain('參考錶讀數：0')
  t.changeApplicant('p2')
  expect(t.work.reading).toBe('')
  expect(t.result.ready).toBe(false)
})
it('isolates the two parties and blocks a combined handoff until all services are ready', () => {
  const incoming = t.bundle
  incoming.toggle('gas')
  incoming.apply('p2', '2027-10-01')
  t.direction(true)
  const outgoing = t.bundle
  outgoing.toggle('gas')
  outgoing.toggle('waterOut')
  outgoing.toggle('gasOut')
  expect(outgoing.ids).toEqual(['waterOut', 'gasOut'])
  outgoing.mode = 'handoff'
  outgoing.recipient = 'p4'
  finish('waterOut', 'joint')
  t.sessionFor('waterOut').changeReading('0045.2')
  expect(outgoing.proposed).toBe('')
  finish('gasOut', 'keep')
  expect(outgoing.proposed).toContain('0045.2')
  expect(outgoing.proposed).not.toContain('2027-10-01')
  outgoing.generate()
  outgoing.reviewed = true
  t.direction(false)
  expect(outgoing.canShare).toBe(false)
  expect(t.work.date).toBe('2027-10-01')
  expect(t.work.reading).toBe('')
  t.reset()
  expect(outgoing.ids).toEqual([])
  expect(outgoing.draft).toBeNull()
  expect(t.sessionFor('waterOut').work.reading).toBe('')
})
