import { beforeEach, it, expect } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
import { parseReplies, rowErrors, valid } from '@/core/admin/intake'
import { deadlineFor, followUps, progressLines, trackingError } from '@/core/admin/tracking'
import { services } from '@/modules/services'
let store
beforeEach(() => {
  setActivePinia(createPinia())
  store = useTransfer()
})
function setup(service, path) {
  store.select(service)
  store.changeApplicant('p1')
  if (path) store.choose(path)
  store.recipient = 'p1'
  return store.sessionFor(service)
}
function ready() {
  store.changeDate('2026-03-19')
  for (const [key, options] of Object.entries(store.config.billing)) store.setBill(key, options[0])
  for (const row of store.result.rows) store.setStatus(row.id, 'checked')
  if (store.config.messages.verification) store.verify('verified')
  store.mode = 'handoff'
  store.recipient = 'p4'
}
it('generates English customer prompts for every route without untranslated fragments', () => {
  for (const [id, s] of Object.entries(services)) {
    for (const path of Object.keys(s.paths || { standard: 1 })) {
      setup(id, s.paths ? path : undefined)
      store.language = 'en'
      for (const recipient of ['p1', 'p2']) {
        store.changeApplicant(recipient)
        store.recipient = recipient
        expect(store.proposed).toMatch(/Question \| Reply/)
        expect(store.proposed).not.toMatch(/\p{Script=Han}/u)
      }
    }
  }
})
it('suppresses known fields, reopens corrections and keeps private details off the form', () => {
  const session = setup('hke')
  session.receive({ email: 'p@example.test', en: 'SAMPLE CLIENT', postal: 'PRIVATE ROAD' })
  store.language = 'en'
  expect(store.proposed).toContain('contact number')
  expect(store.proposed).not.toMatch(
    /Which email|full name|postal address|PRIVATE|SAMPLE|example.test/,
  )
  store.followUp('contact', 'resubmit', '資料不一致')
  expect(store.proposed).toMatch(/inconsistent information.*Which email/)
  store.generate()
  store.reviewed = true
  store.language = 'zh'
  expect(store.canShare).toBe(false)
  expect(store.proposed).toContain('資料不一致')
})
it('matches a bilingual form or shortened replies and preserves meter and name formatting', () => {
  const session = setup('water', 'online')
  store.language = 'en'
  store.generate()
  const items = store.draft.form.items
  const n = items.findIndex((i) => i.field === 'surname') + 1
  const m = items.findIndex((i) => i.field === 'given') + 1
  const parsed = parseReplies(
    n +
      '. ' +
      items[n - 1].question +
      ' | AU YEUNG\n' +
      m +
      '. ' +
      items[m - 1].question +
      ' — TAI-MAN',
    items,
  )
  expect(parsed.map((x) => [x.key, x.value, x.selected])).toEqual([
    ['surname', 'AU YEUNG', true],
    ['given', 'TAI-MAN', true],
  ])
  expect(parseReplies(n + '. ' + items[n - 1].question, items)[0].selected).toBe(false)
  const rows = parseReplies('1. 水錶編號｜00012345\n2. 自行報讀水錶度數｜0\n3. 讀錶日期｜1/3/2026')
  expect(rows.map((r) => r.key)).toEqual(['meter', 'reading', 'readOn'])
  expect(rowErrors(rows, store.work).size).toBe(0)
  session.receive(Object.fromEntries(rows.map((r) => [r.key, r.value])))
  expect(store.work.records.meter).toBe('00012345')
  expect(store.work.records.readOn).toBe('2026-03-01')
  expect(store.work.date).toBe('')
  session.changeReading('')
  expect(store.work.records.readOn).toBeUndefined()
  expect(rowErrors([rows[2]], store.work).size).toBe(1)
  store.choose('first')
  expect(store.work.records.meter).toBeUndefined()
})
it('treats a paper bill and hiding the service address as independent of electronic bills', () => {
  setup('hke')
  ready()
  store.setBill('電郵內的供電地址', '隱藏')
  expect(store.result.ready).toBe(false)
  store.setStatus('billing', 'checked')
  expect(store.proposed).toContain('電子賬單：電郵收取')
  expect(store.proposed).toContain('加寄紙本電費單：需要')
  expect(store.proposed).toContain('電郵內的供電地址：隱藏')
})
it.each([
  ['gas', 'connected', 'applicationPhone', '+86 13800000000', false],
  ['gas', 'connect', 'agentPhone', '+852 2345-6789', true],
  ['gasOut', 'keep', 'applicationPhone', '+86 13800000000', false],
  ['water', 'online', 'phone', '+86 13800000000', true],
  ['hke', '', 'agentPhone', '23456789', false],
  ['hke', '', 'agentPhone', '+8613800000000', true],
  ['hkeOut', 'close', 'applicationPhone', '23456789', true],
  ['clp', 'agent', 'agentPhone', '23456789', false],
  ['clp', 'agent', 'applicationPhone', '+852 4567 8901', true],
  ['clp', 'agent', 'applicationPhone', '+86 13800000000', false],
])('%s %s validates %s without truncating %s', (service, path, key, value, ok) => {
  setup(service, path)
  const row = { key, value, selected: true }
  expect(rowErrors([row], store.work).size).toBe(ok ? 0 : 1)
  expect(row.value).toBe(value)
  expect(valid('phone', '+8613800000000')).toBe(true)
})
it('keeps agent contacts separate and allows a CLP online step without any mobile number', () => {
  const s = setup('clp', 'agent')
  s.receive({ email: 'client@example.test', applicationPhone: '+852 6123 4567' })
  const rows = [
    { key: 'agentEmail', value: 'CLIENT@example.test', selected: true },
    { key: 'agentPhone', value: '61234567', selected: true },
  ]
  expect(rowErrors(rows, store.work).size).toBe(2)
  store.choose('paper')
  expect(store.proposed).toContain('紙本')
  expect(store.proposed).not.toContain('驗證電郵')
  store.choose('centre')
  expect(store.proposed).not.toContain('中電 One')
  store.choose('agent')
  ready()
  expect(store.result.ready).toBe(true)
})
it('keeps distinct tenants separate in shared property, relay and reply import', () => {
  const b = store.bundle
  b.toggle('water')
  b.toggle('gas')
  b.addPerson('p1', 'A-PRIVATE', { zh: '測試甲', phone: '+8613800000000' })
  b.addPerson('p1', 'B-PRIVATE', { zh: '測試乙' })
  const [a, c] = b.people.map((p) => p.id)
  b.apply('', '', 'Test Street 10')
  store.assign('gas', a)
  store.assign('water', c)
  expect(store.sessionFor('gas').work.records.address).toBe('Test Street 10')
  expect(store.sessionFor('water').work.records.phone).toBeUndefined()
  b.recipient = 'p1'
  expect(b.proposed).toBe('')
  b.person = c
  b.generate()
  expect(b.draft.text).toContain('水務')
  expect(b.draft.text).not.toMatch(/煤氣|測試|PRIVATE|Test Street/)
  expect(parseReplies('1. 確認', b.draft.form.items, 'gas')[0].selected).toBe(false)
  b.person = a
  expect(b.stale).toBe(true)
  expect(b.proposed).not.toContain('水務')
  b.mode = 'relay'
  b.recipient = 'p2'
  b.person = c
  b.scope = ['gas:contact', 'water:contact']
  expect(b.proposed).not.toContain('煤氣')
  store.assign('water', a)
  expect(store.sessionFor('water').work.records.zh).toBe('測試甲')
  expect(b.scope).toEqual([])
  store.reset()
  expect(b.people).toEqual([])
  expect(b.address).toBe('')
})
it('records 7 calendar days from submission, not the requested effective date', () => {
  const s = setup('clp', 'agent')
  ready()
  s.track('stage', 'client')
  expect(store.proposed).toBe('')
  Object.assign(store.work.tracking, {
    submitted: '2024-02-25',
    issue: 'documents',
    reference: 'PRIVATE-REF',
  })
  expect(deadlineFor(store.work)).toBe('2024-03-03')
  expect(store.proposed).toContain('待客戶完成驗證')
  expect(store.proposed).toContain('待補交文件 · 2024-03-03')
  expect(store.proposed).not.toContain('PRIVATE-REF')
  store.generate()
  store.reviewed = true
  store.work.tracking.issue = ''
  s.track('stage', 'review')
  expect(store.canShare).toBe(false)
  expect(deadlineFor(store.work)).toBe('')
  expect(followUps(store.work)).toHaveLength(1)
  store.choose('paper')
  expect(followUps(store.work)).toEqual([])
  expect(store.work.tracking.reference).toBe('')
})
it('does not present a preferred, full or incomplete slot as confirmed', () => {
  const s = setup('gas', 'connect')
  s.track('visit', 'full')
  store.work.tracking.first = '2026-03-20T11:00'
  expect(store.proposed).toContain('時段已滿')
  expect(progressLines(store.work).join(' ')).toContain('未預約')
  s.track('visit', 'booked')
  const t = store.work.tracking
  Object.assign(t, { visitDay: '2026-03-21', start: '14:00', end: '13:00' })
  expect(trackingError(store.work)).toContain('結束時間')
  expect(progressLines(store.work).join(' ')).not.toContain('已確認上門')
  t.end = '16:00'
  expect(trackingError(store.work)).toBe('')
  ready()
  expect(store.proposed).toContain('已確認上門：2026-03-21 14:00–16:00')
  expect(store.proposed).not.toContain('11:00')
  s.track('visit', 'full')
  expect(t.visitDay).toBe('')
  s.track('stage', 'cancelled')
  expect(store.proposed).toBe('')
  expect(followUps(store.work)).toEqual([])
})

it('chases live exceptions after checklist completion without relaying private actions', () => {
  const session = setup('clp', 'agent')
  ready()
  session.track('stage', 'client')
  Object.assign(session.work.tracking, { submitted: '2026-03-19', issue: 'email' })
  store.mode = 'request'
  store.recipient = 'p1'
  store.language = 'en'
  expect(store.proposed).toContain('spam folder')
  store.mode = 'relay'
  store.recipient = 'p2'
  expect(store.proposed).toBe('')
  session.track('stage', 'verified')
  session.work.tracking.issue = ''
  expect(followUps(store.work).map((task) => task.label)).toEqual(['向機構查詢辦理進度'])
  session.track('stage', 'effective')
  expect(trackingError(store.work)).toContain('生效日期')
  session.work.tracking.effective = '2026-03-21'
  expect(followUps(store.work)).toEqual([])
})
