import { newTracking } from '@/core/admin/tracking'
import { useRental } from './rental'
import { useFees } from './fees'
import { computed, reactive, ref, watch, shallowRef, toRaw } from 'vue'
import { defineStore } from 'pinia'
import { services } from '@/modules/services'
import { canBatch } from '@/core/rules/batch'
import { evaluate } from '@/core/rules/evaluate'
import { useStamp } from './stamp'
import { createBundle } from './bundle'
import { createMessageDraft } from './messageDraft'
import { composeContent } from '@/core/messaging/compose'

function createWork(service) {
  return {
    service,
    records: {},
    tracking: newTracking(),
    path: '',
    applicant: '',
    person: '',
    controller: '',
    arranged: false,
    verifyAt: '',
    verification: 'pending',
    date: '',
    reading: '',
    bill: {},
    items: Object.fromEntries(
      services[service].checklist.map(({ id, provider }) => [id, { provider, status: 'missing' }]),
    ),
  }
}

function createSession(service) {
  const work = ref(createWork(service))
  const result = computed(() => evaluate(work.value))
  const language = ref('zh')
  const mode = ref('request')
  const recipient = ref('p2')
  const scope = ref([])
  const started = ref(false)
  const content = computed(() =>
    composeContent(
      work.value,
      mode.value,
      recipient.value,
      scope.value,
      result.value,
      language.value,
    ),
  )
  const message = createMessageDraft(content, () => {
    started.value = true
  })

  watch(
    [work, mode, recipient, scope, language],
    () => {
      started.value = true
      message.invalidate()
    },
    { deep: true, flush: 'sync' },
  )

  const previousWork = shallowRef(null)
  watch(
    work,
    () => {
      previousWork.value = null
      if (scope.value.length) scope.value = []
    },
    { deep: true, flush: 'sync' },
  )

  function record(change) {
    const snapshot = structuredClone(toRaw(work.value))
    change()
    previousWork.value = snapshot
  }
  function undo() {
    if (previousWork.value) work.value = previousWork.value
  }
  function checkMany(ids) {
    const rows = result.value.rows.filter((row) => ids.includes(row.id) && canBatch(row))
    if (rows.length) record(() => rows.forEach((row) => setStatus(row.id, 'checked')))
  }

  function changeApplicant(id, person = '') {
    const data = work.value
    if (id === data.applicant && data.person === person) return
    const newPerson = person !== data.person
    data.person = person
    const previous = data.applicant
    data.applicant = id
    for (const config of services[service].checklist) {
      if (config.subject !== 'applicant') continue
      const item = data.items[config.id]
      if (item.provider === (previous || config.provider)) item.provider = id || config.provider
      if (previous || newPerson || id !== config.provider) {
        item.status = 'missing'
        item.reason = ''
      }
    }
    if (previous || newPerson || id !== 'p1') {
      const { address, estate, block, floor, unit, meter } = data.records
      data.records = Object.fromEntries(
        Object.entries({ address, estate, block, floor, unit, meter }).filter(([, v]) => v),
      )
      data.tracking = newTracking()
      data.date = ''
      data.reading = ''
      data.bill = {}
      data.controller = ''
      resetVerification()
    }
    scope.value = []
  }

  function resetVerification() {
    work.value.verification = 'pending'
    work.value.arranged = false
    work.value.verifyAt = ''
  }

  function changeController(id) {
    work.value.controller = id
    resetVerification()
  }

  function setStatus(id, status) {
    const item = work.value.items[id]
    if (id === 'contact' && item.status !== status && status !== 'checked') resetVerification()
    if (id === 'date' && status === 'missing') work.value.date = ''
    item.reason = ''
    item.status = status
  }

  function changeProvider(row, provider) {
    work.value.items[row.id].provider = provider
    if (row.complete) setStatus(row.id, 'received')
    else if (row.id === 'contact') resetVerification()
  }

  function changeDate(value) {
    work.value.date = value
    setStatus('date', value ? 'received' : 'missing')
  }

  function receive(values) {
    record(() => {
      const data = work.value
      const groups = {
        zh: 'name',
        en: 'name',
        title: 'name',
        surname: 'name',
        given: 'name',
        phone: 'contact',
        applicationPhone: 'contact',
        homePhone: 'contact',
        agentPhone: 'contact',
        agentEmail: 'contact',
        postal: service === 'hke' ? 'address' : 'contact',
        billEmail: 'billing',
        email: 'contact',
        billing: 'billing',
      }
      if (values.reading && values.reading !== data.reading) delete data.records.readOn
      for (const [key, value] of Object.entries(values)) {
        if (key === 'readOn' && !(values.reading || data.reading)) continue
        if (
          ['readOn', 'meter'].includes(key) &&
          (service !== 'water' || services[service].paths?.[data.path]?.noMeter)
        )
          continue
        if (key === 'date') {
          if (value !== data.date) changeDate(value)
        } else if (key === 'reading') {
          if (services[service].paths?.[data.path]?.noMeter || value === data.reading) continue
          data.reading = value
          if (data.items.reading) setStatus('reading', 'received')
        } else {
          if (data.records[key] === value) continue
          data.records[key] = value
          if (key === 'email' || key === 'time') resetVerification()
          if (key === 'time' || key === 'note' || key === 'visitPreference') continue
          const id = groups[key] || 'account'
          if (data.items[id]) setStatus(id, 'received')
        }
      }
    })
  }

  function reset() {
    work.value = createWork(service)
    language.value = 'zh'
    mode.value = 'request'
    recipient.value = 'p2'
    scope.value = []
    message.reset()
    started.value = false
  }
  return {
    work,
    result,
    receive,
    started,
    track: (key, value) =>
      record(() => {
        const t = work.value.tracking
        if (key === 'stage') {
          if (value === 'draft' || value === 'cancelled')
            work.value.tracking = { ...newTracking(), stage: value }
          else {
            t.stage = value
            if (value !== 'effective') t.effective = ''
            else if (!t.issue) t.followOn = ''
          }
        }
        if (key === 'visit') {
          t.visit = value
          if (value !== 'booked') {
            t.visitDay = ''
            t.start = ''
            t.end = ''
          }
          if (!value || value === 'none') {
            t.first = ''
            t.backup = ''
            t.access = ''
          }
        }
      }),
    followUp: (id, status, reason) =>
      record(() => {
        setStatus(id, status)
        work.value.items[id].reason = reason
      }),
    setBill: (key, value) =>
      record(() => {
        work.value.bill[key] = value
        setStatus('billing', 'received')
      }),
    canUndo: computed(() => Boolean(previousWork.value)),
    undo,
    checkMany,
    setStatus: (id, status) => record(() => setStatus(id, status)),
    changeProvider: (row, provider) => record(() => changeProvider(row, provider)),
    changeDate: (value) => record(() => changeDate(value)),
    arrange: (value) =>
      record(() => {
        work.value.arranged = value
        if (!value && work.value.verification === 'later') work.value.verification = 'pending'
      }),
    verify: (id) =>
      record(() => {
        work.value.verification = id
      }),
    changeReading: (value) =>
      record(() => {
        if (services[service].paths?.[work.value.path]?.noMeter) return
        if (work.value.reading !== value) delete work.value.records.readOn
        work.value.reading = value
        if (work.value.items.reading) setStatus('reading', value ? 'received' : 'missing')
      }),
    changeApplicant,
    changeController,
    resetVerification,
    language,
    mode,
    recipient,
    scope,
    ...message.fields,
    reset,
  }
}
export const useTransfer = defineStore('transfer', () => {
  const stamp = useStamp(),
    fees = useFees()
  const rental = useRental()
  watch(
    () => stamp.form.signed,
    () => {
      rental.stamped = ''
    },
    { flush: 'sync' },
  )
  const selected = ref('hke')
  const sessions = reactive(
    Object.fromEntries(Object.keys(services).map((id) => [id, createSession(id)])),
  )
  function options(out) {
    return Object.keys(services).filter((id) => Boolean(services[id].outbound) === out)
  }
  const inbound = createBundle(sessions, options(false))
  const outbound = createBundle(sessions, options(true))
  const movingOut = computed(() => Boolean(services[selected.value].outbound))
  const available = computed(() =>
    Object.fromEntries(options(movingOut.value).map((id) => [id, services[id]])),
  )
  const bundle = computed(() => (movingOut.value ? outbound : inbound))
  function direction(out) {
    if (out === movingOut.value) return
    select((out ? outbound : inbound).ids[0] || (out ? 'hkeOut' : 'hke'))
  }
  const active = computed(() => sessions[selected.value])
  const config = computed(() => services[selected.value])
  const pathInfo = computed(() => config.value.paths?.[active.value.work.path])
  function select(id) {
    if (!Object.hasOwn(services, id) || id === selected.value) return
    active.value.reviewed = false
    bundle.value.reviewed = false
    selected.value = id
  }
  function choose(id, service = selected.value) {
    const session = sessions[service]
    if (session.work.path === id || (id && !Object.hasOwn(services[service].paths, id))) return
    if (session.work.path) {
      const w = session.work
      w.tracking = newTracking()
      // Keep the property and applicant across routes. Discard route-specific contacts.
      for (const field of [
        'agentEmail',
        'agentPhone',
        'applicationPhone',
        'readOn',
        'time',
        'visitPreference',
        'note',
        'billing',
        'billEmail',
      ])
        delete w.records[field]
      session.setStatus('contact', 'missing')
      session.work.reading = ''
      session.work.bill = {}
      session.setStatus('billing', 'missing')
    }
    if (services[service].paths?.[id]?.noMeter) {
      session.work.reading = ''
      delete session.work.records.meter
      delete session.work.records.readOn
    }
    if (service === 'clp' && session.work.path === '' && id === 'agent') {
      delete session.work.records.applicationPhone
      session.setStatus('contact', 'missing')
    }
    session.work.path = id
    session.scope = []
    for (const row of services[service].checklist) {
      if (row.path || row.id === 'account' || (row.id === 'reading' && !session.work.reading)) {
        session.work.items[row.id].status = 'missing'
        session.work.items[row.id].reason = ''
      }
    }
  }
  function assign(service, key) {
    const person = bundle.value.people.find((p) => p.id === key)
    const session = sessions[service]
    if (
      !session ||
      !Object.hasOwn(available.value, service) ||
      (!person && !['', 'p1', 'p2'].includes(key))
    )
      return
    if (person) {
      session.changeApplicant(person.role, person.id)
      session.receive(person.records)
    } else session.changeApplicant(key)
  }
  function reset() {
    for (const session of Object.values(sessions)) session.reset()
    rental.reset()
    stamp.reset()
    fees.reset()
    inbound.reset()
    outbound.reset()
    if (movingOut.value || selected.value === 'hkeNew') selected.value = 'hke'
  }
  function field(key) {
    return computed({
      get: () => active.value[key],
      set: (value) => {
        active.value[key] = value
      },
    })
  }
  return {
    config,
    assign,
    pathInfo,
    select,
    choose,
    reset,
    bundle,
    movingOut,
    direction,
    available,
    personLabel: (id) =>
      (services[id].outbound ? outbound : inbound).aliasFor(sessions[id].work.person),
    included: (id) => inbound.ids.includes(id) || outbound.ids.includes(id),
    sessionFor: (id) => sessions[id],
    followUp: (...args) => active.value.followUp(...args),
    setBill: (...args) => active.value.setBill(...args),
    started: computed(
      () =>
        Object.keys(inbound.documents).length > 0 ||
        Object.keys(outbound.documents).length > 0 ||
        rental.started ||
        fees.started ||
        stamp.started ||
        Boolean(
          inbound.people.length ||
          outbound.people.length ||
          inbound.address ||
          outbound.address ||
          inbound.ids.length ||
          inbound.draft ||
          outbound.ids.length ||
          outbound.draft,
        ) ||
        Object.values(sessions).some((s) => s.started),
    ),
    work: computed(() => active.value.work),
    result: computed(() => active.value.result),
    draft: computed(() => active.value.draft),
    stale: computed(() => active.value.stale),
    proposed: computed(() => active.value.proposed),
    canShare: computed(() => active.value.canShare),
    language: field('language'),
    mode: field('mode'),
    recipient: field('recipient'),
    scope: field('scope'),
    reviewed: field('reviewed'),
    canUndo: computed(() => active.value.canUndo),
    undo: () => active.value.undo(),
    checkMany: (ids) => active.value.checkMany(ids),
    arrange: (value) => active.value.arrange(value),
    verify: (id) => active.value.verify(id),
    setStatus: (id, status) => active.value.setStatus(id, status),
    changeProvider: (row, provider) => active.value.changeProvider(row, provider),
    changeDate: (value) => active.value.changeDate(value),
    changeApplicant: (id) => active.value.changeApplicant(id),
    changeController: (id) => active.value.changeController(id),
    resetVerification: () => active.value.resetVerification(),
    formatDraft: (compact) => active.value.formatDraft(compact),
    fillAnswer: (index, value) => active.value.fillAnswer(index, value),
    generate: (overwrite) => active.value.generate(overwrite),
    edit: (text) => active.value.edit(text),
  }
})
