import { computed, ref, shallowRef, toRaw, watch } from 'vue'
import { newTracking } from '@/core/admin/tracking'
import { services } from '@/modules/services'
import { canBatch } from '@/core/rules/batch'
import { evaluate } from '@/core/rules/evaluate'
import { composeContent } from '@/core/messaging/compose'
import { createMessageChannel } from './messageChannel'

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

export function createSession(service) {
  const work = ref(createWork(service))
  const result = computed(() => evaluate(work.value))
  const started = ref(false)
  const channel = createMessageChannel(
    ({ language, mode, recipient, scope }) =>
      composeContent(work.value, mode, recipient, scope, result.value, language),
    () => {
      started.value = true
    },
  )
  const { language, mode, recipient, scope, fields } = channel

  channel.invalidateOn([work, mode, recipient, scope, language], () => {
    started.value = true
  })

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
    channel.reset()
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
    ...fields,
    reset,
  }
}
