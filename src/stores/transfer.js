import { useFees } from './fees'
import { computed, reactive, ref, watch, shallowRef, toRaw } from 'vue'
import { defineStore } from 'pinia'
import { services } from '@/modules/services'
import { canBatch } from '@/core/rules/batch'
import { evaluate } from '@/core/rules/evaluate'
import { useStamp } from './stamp'
import { createBundle } from './bundle'
import { messageText, newDraft, updateAnswer } from '@/core/messaging/reply'
import { composeContent } from '@/core/messaging/compose'

function createWork(service) {
  return {
    service,
    path: '',
    applicant: '',
    controller: '',
    arranged: false,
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
  const mode = ref('request')
  const recipient = ref('p2')
  const scope = ref([])
  const draft = ref(null)
  const reviewed = ref(false)
  const stale = ref(false)
  const started = ref(false)
  function fillAnswer(index, value) {
    if (stale.value || !draft.value?.form) return
    updateAnswer(draft.value, index, value)
    reviewed.value = false
  }
  const content = computed(() =>
    composeContent(work.value, mode.value, recipient.value, scope.value, result.value),
  )
  const proposed = computed(() => messageText(content.value))
  const canShare = computed(() =>
    Boolean(draft.value?.text.trim() && proposed.value && !stale.value && reviewed.value),
  )

  watch(
    [work, mode, recipient, scope],
    () => {
      started.value = true
      reviewed.value = false
      if (draft.value) stale.value = true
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

  function changeApplicant(id) {
    const data = work.value
    if (id === data.applicant) return
    const previous = data.applicant
    data.applicant = id
    for (const config of services[service].checklist) {
      if (config.subject !== 'applicant') continue
      const item = data.items[config.id]
      if (item.provider === (previous || config.provider)) item.provider = id || config.provider
      if (previous || id !== config.provider) {
        item.status = 'missing'
        item.reason = ''
      }
    }
    if (previous || id !== 'p1') {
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
  }

  function changeController(id) {
    work.value.controller = id
    resetVerification()
  }

  function generate(overwrite = false) {
    if (!proposed.value || (draft.value?.edited && !overwrite)) return
    draft.value = newDraft(content.value)
    started.value = true
    stale.value = false
    reviewed.value = false
  }

  function edit(text) {
    draft.value = { text, edited: true }
    reviewed.value = false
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

  function reset() {
    work.value = createWork(service)
    mode.value = 'request'
    recipient.value = 'p2'
    scope.value = []
    draft.value = null
    reviewed.value = false
    stale.value = false
    started.value = false
  }
  return {
    work,
    result,
    started,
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
        work.value.reading = value
        if (work.value.items.reading) setStatus('reading', value ? 'received' : 'missing')
      }),
    changeApplicant,
    changeController,
    resetVerification,
    mode,
    recipient,
    scope,
    draft,
    reviewed,
    stale,
    proposed,
    canShare,
    fillAnswer,
    generate,
    edit,
    reset,
  }
}
export const useTransfer = defineStore('transfer', () => {
  const stamp = useStamp(),
    fees = useFees()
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
      session.work.reading = ''
      session.work.bill = {}
      session.setStatus('billing', 'missing')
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
  function reset() {
    for (const session of Object.values(sessions)) session.reset()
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
    pathInfo,
    select,
    choose,
    reset,
    bundle,
    movingOut,
    direction,
    available,
    sessionFor: (id) => sessions[id],
    followUp: (...args) => active.value.followUp(...args),
    setBill: (...args) => active.value.setBill(...args),
    started: computed(
      () =>
        Object.keys(inbound.documents).length > 0 ||
        Object.keys(outbound.documents).length > 0 ||
        fees.started ||
        stamp.started ||
        Boolean(inbound.ids.length || inbound.draft || outbound.ids.length || outbound.draft) ||
        Object.values(sessions).some((s) => s.started),
    ),
    work: computed(() => active.value.work),
    result: computed(() => active.value.result),
    draft: computed(() => active.value.draft),
    stale: computed(() => active.value.stale),
    proposed: computed(() => active.value.proposed),
    canShare: computed(() => active.value.canShare),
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
    fillAnswer: (index, value) => active.value.fillAnswer(index, value),
    generate: (overwrite) => active.value.generate(overwrite),
    edit: (text) => active.value.edit(text),
  }
})
