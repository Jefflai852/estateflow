import { it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
import { compose } from '@/core/messaging/compose'
let store
beforeEach(() => {
  setActivePinia(createPinia())
  store = useTransfer()
})
it('keeps drafts and progress separate until ending all work', () => {
  store.generate()
  store.edit('港燈手稿')
  store.select('water')
  expect(store.draft).toBeNull()
  store.changeApplicant('p1')
  store.choose('joint')
  store.generate()
  expect(store.draft.text).toContain('水錶')
  store.select('gas')
  expect(store.result.count).toBe(0)
  expect(store.work.applicant).toBe('')
  expect(store.started).toBe(true)
  store.select('hke')
  expect(store.draft.text).toBe('港燈手稿')
  store.reset()
  store.select('water')
  expect(store.draft).toBeNull()
  expect(store.started).toBe(false)
})
it.each([
  ['water', 'first', '首次供水及裝錶安排'],
  ['water', 'online', '網上申請資格'],
  ['water', 'joint', 'WWO 1145'],
  ['water', 'closed', 'WWO 1'],
  ['water', 'removed', 'WWO 542'],
  ['gas', 'connected', '煤氣錶'],
  ['gas', 'connect', '上門'],
])('%s %s gates handover and selects the correct task', (service, path, expected) => {
  store.select(service)
  store.changeApplicant('p1')
  for (const [key, opts] of Object.entries(store.config.billing)) store.setBill(key, opts[0])
  store.work.date = '2027-08-01'
  for (const item of Object.values(store.work.items)) item.status = 'checked'
  expect(store.result.ready).toBe(false)
  store.choose(path)
  expect(store.result.ready).toBe(false)
  for (const row of store.result.rows) store.work.items[row.id].status = 'checked'
  expect(store.result.ready).toBe(true)
  const text = compose(store.work, 'handoff', 'p4')
  expect(text).toContain(expected)
  expect(text).not.toMatch(/港燈|電郵驗證/)
  expect(compose(store.work, 'verification', 'p1')).toBe('')
  store.mode = 'handoff'
  store.recipient = 'p4'
  store.generate()
  store.reviewed = true
  expect(store.canShare).toBe(true)
  store.choose('')
  expect(store.canShare).toBe(false)
  expect(store.stale).toBe(true)
})

it('only batch checks ordinary visible items and undo never restores sharing', () => {
  store.changeApplicant('p1')
  store.generate()
  store.reviewed = true
  store.checkMany(['date', 'account', 'contact', 'name', 'billing', 'verification', 'unknown'])
  expect(store.result.count).toBe(2)
  expect(store.canShare).toBe(false)
  store.undo()
  expect(store.result.count).toBe(0)
  expect(store.canShare).toBe(false)
  store.checkMany(['address'])
  store.changeApplicant('p2')
  expect(store.canUndo).toBe(false)
  store.undo()
  expect(store.work.applicant).toBe('p2')
  store.checkMany(['address'])
  store.reset()
  expect(store.canUndo).toBe(false)
})

it('excludes completed and unrelated rows from tenant relay and clears stale consent', () => {
  store.changeApplicant('p1')
  store.mode = 'relay'
  store.scope = ['name', 'contact', 'account']
  store.setStatus('contact', 'checked')
  expect(store.scope).toEqual([])
  expect(compose(store.work, 'relay', 'p2', ['account', 'contact'])).toBe('')
  expect(compose(store.work, 'relay', 'p2', ['name'])).toContain('姓名')
})

it.each([
  ['self', 'agent', '自行'],
  ['agent', 'self', '驗證電郵'],
])('CLP %s gates handover and resets when channel changes', (path, other, expected) => {
  store.select('clp')
  store.changeApplicant('p1')
  store.choose(path)
  expect(store.result.rows.map((r) => r.id)).not.toContain(other)
  for (const [key, opts] of Object.entries(store.config.billing)) store.setBill(key, opts[0])
  store.changeDate('2027-05-01')
  for (const row of store.result.rows) store.setStatus(row.id, 'checked')
  expect(store.result.ready).toBe(true)
  store.mode = 'handoff'
  store.recipient = 'p4'
  store.generate()
  expect(store.draft.text).toContain(expected)
  expect(store.draft.text).not.toMatch(/港燈|電郵驗證已完成/)
  store.reviewed = true
  store.choose(other)
  expect(store.canShare).toBe(false)
  expect(store.result.ready).toBe(false)
  expect(store.work.items[path].status).toBe('missing')
})

it('first supply asks about installation without borrowing prior account or meter details', () => {
  store.select('water')
  store.changeApplicant('p1')
  store.sessionFor('water').changeReading('123')
  store.choose('first')
  expect(store.work.reading).toBe('')
  store.sessionFor('water').receive({ reading: '123' })
  expect(store.work.reading).toBe('')
  expect(store.proposed).toContain('首次開戶')
  expect(store.proposed).not.toMatch(/水錶編號|前戶|WWO 542/)
  store.choose('closed')
  expect(store.proposed).toContain('前戶')
})
