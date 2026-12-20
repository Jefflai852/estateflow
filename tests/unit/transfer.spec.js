import { beforeEach, describe, expect, it } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTransfer } from '@/stores/transfer'
import { evaluate } from '@/core/rules/evaluate'
import { compose } from '@/core/messaging/compose'

let store, work
beforeEach(() => {
  setActivePinia(createPinia())
  store = useTransfer()
  work = store.work
})
function complete() {
  for (const [key, opts] of Object.entries(store.config.billing)) store.setBill(key, opts[0])
  work.date = '2027-02-11'
  work.controller = 'p1'
  work.verification = 'verified'
  for (const item of Object.values(work.items)) item.status = 'checked'
}

describe('港燈核對及交接', () => {
  it('AC-01 received proof does not count until the name has been checked', () => {
    work.items.name.status = 'received'
    expect(evaluate(work).count).toBe(0)
    work.items.name.status = 'checked'
    expect(evaluate(work).count).toBe(1)
  })
  it('AC-02 separates outstanding items by provider without leaking contact details', () => {
    work.applicant = 'p1'
    const landlord = compose(work, 'request', 'p2')
    const tenant = compose(work, 'request', 'p1')
    expect(landlord).toContain('賬戶號碼')
    expect(landlord).not.toContain('電郵')
    expect(tenant).toContain('電郵')
    expect(tenant).not.toContain('賬戶號碼')
    work.items.contact.provider = 'p2'
    expect(compose(work, 'request', 'p2')).not.toContain('電郵')
    expect(compose(work, 'relay', 'p2', [])).toBe('')
    const scope = compose(work, 'relay', 'p2', ['contact'])
    expect(scope).toContain('電郵')
    expect(scope).not.toContain('姓名')
    expect(compose(work, 'relay', 'p1', ['contact'])).toBe('')
  })
  it('AC-03 requires the controller AND coordination, still labels verification pending', () => {
    work.applicant = 'p1'
    complete()
    work.verification = 'later'
    expect(evaluate(work).ready).toBe(false)
    work.arranged = true
    expect(evaluate(work).ready).toBe(true)
    expect(compose(work, 'handoff', 'p4')).toContain('待驗證')
    work.controller = ''
    expect(evaluate(work).ready).toBe(false)
    expect(compose(work, 'handoff', 'p4')).toBe('')
  })
  it('AC-04 full progress cannot bypass a blocker, and no blockers cannot replace missing items', () => {
    complete()
    expect(evaluate(work)).toMatchObject({ count: 7, ready: false })
    expect(evaluate(work).next).toContain('申請人')
    work.applicant = 'p1'
    work.items.account.status = 'missing'
    expect(evaluate(work)).toMatchObject({ count: 6, blockers: [], ready: false })
    expect(evaluate(work).next).toContain('賬戶')
    work.items.account.status = 'checked'
    expect(evaluate(work).ready).toBe(true)
    work.date = '2027-02-30'
    expect(evaluate(work).ready).toBe(false)
  })
  it('AC-05 preserves edited text if regeneration is cancelled', () => {
    store.generate()
    store.edit('手動修改')
    store.generate()
    expect(store.draft.text).toBe('手動修改')
    store.generate(true)
    expect(store.draft.text).not.toBe('手動修改')
  })
  it('AC-06 invalidates reviews when date, recipient, checklist or text changes', () => {
    store.generate()
    store.reviewed = true
    expect(store.canShare).toBe(true)
    work.date = '2027-03-01'
    expect(store.stale).toBe(true)
    expect(store.canShare).toBe(false)
    store.generate()
    store.reviewed = true
    store.recipient = 'p1'
    expect(store.stale).toBe(true)
    store.generate()
    store.reviewed = true
    store.edit('新內容')
    expect(store.canShare).toBe(false)
    store.reviewed = true
    work.items.contact.status = 'received'
    expect(store.stale).toBe(true)
    expect(store.canShare).toBe(false)
  })
  it('clears all roles, draft and progress when ending work', () => {
    store.generate()
    complete()
    store.reset()
    expect(store.result.count).toBe(0)
    expect(store.work.controller).toBe('')
    expect(store.draft).toBeNull()
  })
})

it('invalidates deferred verification and old handover after a controller change', () => {
  store.changeApplicant('p1')
  complete()
  work.arranged = true
  work.verification = 'later'
  store.mode = 'handoff'
  store.recipient = 'p4'
  store.generate()
  store.reviewed = true
  expect(store.canShare).toBe(true)
  store.changeController('p2')
  expect(store.result.scheduled).toBe(false)
  expect(store.result.ready).toBe(false)
  expect(store.stale).toBe(true)
  expect(store.canShare).toBe(false)
})

it('an owner can also be applicant and controller, without a tenant relay', () => {
  store.changeApplicant('p2')
  store.changeController('p2')
  expect(store.work.items.name.provider).toBe('p2')
  expect(compose(work, 'request', 'p2')).toContain('姓名')
  expect(compose(work, 'relay', 'p2', ['name'])).toBe('')
  expect(compose(work, 'verification', 'p1')).toBe('')
  expect(compose(work, 'verification', 'p2')).toContain('查收電郵')
})

it('switching the applicant clears the previous date, checks and contact arrangements', () => {
  store.changeApplicant('p1')
  complete()
  store.changeApplicant('p2')
  expect(store.work.date).toBe('')
  expect(store.work.controller).toBe('')
  expect(store.result.count).toBe(1)
  expect(store.result.ready).toBe(false)
})
