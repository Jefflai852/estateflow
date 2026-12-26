import { beforeEach, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
import { createSession } from '@/stores/session'
import { useTransfer } from '@/stores/transfer'

const messageFields = [
  'draft',
  'reviewed',
  'stale',
  'proposed',
  'canShare',
  'formatDraft',
  'fillAnswer',
  'generate',
  'edit',
]

beforeEach(() => {
  setActivePinia(createPinia())
})

it('keeps the session factory return surface', () => {
  const session = createSession('hke')
  expect(Object.keys(session).sort()).toEqual(
    [
      'work',
      'result',
      'receive',
      'started',
      'track',
      'followUp',
      'setBill',
      'canUndo',
      'undo',
      'checkMany',
      'setStatus',
      'changeProvider',
      'changeDate',
      'arrange',
      'verify',
      'changeReading',
      'changeApplicant',
      'changeController',
      'resetVerification',
      'language',
      'mode',
      'recipient',
      'scope',
      ...messageFields,
      'reset',
    ].sort(),
  )
})

it('session controls start the session, invalidate drafts, and clear work history/scope', () => {
  const session = reactive(createSession('hke'))
  expect(session.started).toBe(false)

  session.generate()
  session.reviewed = true
  expect(session.canShare).toBe(true)
  session.mode = 'relay'
  expect(session.started).toBe(true)
  expect(session.stale).toBe(true)
  expect(session.reviewed).toBe(false)

  session.scope = ['name']
  session.setStatus('name', 'received')
  expect(session.canUndo).toBe(true)
  session.scope = ['name']
  session.work.date = '2027-03-01'
  expect(session.canUndo).toBe(false)
  expect(session.scope).toEqual([])

  session.reset()
  expect(session.draft).toBeNull()
  expect(session.started).toBe(false)
  expect(session.mode).toBe('request')
  expect(session.scope).toEqual([])
})

it('bundle controls invalidate and clear dependent person/scope', () => {
  const store = useTransfer()
  const bundle = store.bundle
  bundle.toggle('hke')
  bundle.generate()
  bundle.reviewed = true
  expect(bundle.canShare).toBe(true)

  bundle.scope = ['hke:name']
  expect(bundle.stale).toBe(true)
  expect(bundle.reviewed).toBe(false)

  bundle.generate(true)
  bundle.reviewed = true
  bundle.language = 'en'
  expect(bundle.stale).toBe(true)
  expect(bundle.reviewed).toBe(false)

  bundle.generate(true)
  bundle.reviewed = true
  bundle.person = 'person-1'
  expect(bundle.scope).toEqual([])
  expect(bundle.stale).toBe(true)
  expect(bundle.reviewed).toBe(false)

  bundle.generate(true)
  bundle.reviewed = true
  bundle.scope = ['hke:name']
  store.sessionFor('hke').work.date = '2027-03-01'
  expect(bundle.person).toBe('')
  expect(bundle.scope).toEqual([])
  expect(bundle.stale).toBe(true)

  bundle.reset()
  expect(bundle.ids).toEqual([])
  expect(bundle.draft).toBeNull()
  expect(bundle.stale).toBe(false)
  expect(bundle.language).toBe('zh')
  expect(bundle.mode).toBe('request')
})
