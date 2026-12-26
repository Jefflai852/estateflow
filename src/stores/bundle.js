import { reactive, computed, ref } from 'vue'
import { trackingError } from '@/core/admin/tracking'
import { services } from '@/modules/services'
import { createMessageChannel } from './messageChannel'
import { combineContent } from '@/core/messaging/bundle'
import { canRelay } from '@/core/messaging/compose'
import { validDate } from '@/core/rules/evaluate'

export function createBundle(sessions, options) {
  const ids = ref([]),
    documents = ref({})
  const people = ref([])
  const person = ref('')
  const address = ref('')
  let serial = 0
  function inUse(id) {
    return options.some((service) => sessions[service].work.person === id)
  }
  function addPerson(role, alias, records) {
    if (!['p1', 'p2'].includes(role) || !alias || people.value.some((p) => p.alias === alias))
      return
    people.value.push({ id: 'person-' + ++serial, role, alias, records })
  }
  function removePerson(id) {
    if (!inUse(id)) people.value = people.value.filter((p) => p.id !== id)
  }
  function aliasFor(id) {
    return people.value.find((p) => p.id === id)?.alias || '未指定代稱'
  }
  const entries = computed(() =>
    ids.value.map((id) => ({ work: sessions[id].work, result: sessions[id].result })),
  )
  const ready = computed(
    () =>
      entries.value.length > 0 &&
      entries.value.every(
        (e) => e.result.ready && e.work.tracking.stage !== 'cancelled' && !trackingError(e.work),
      ),
  )
  // One customer per conversation, including tenant messages relayed via the landlord.
  const audience = computed(() => {
    if (mode.value === 'handoff') return []
    const role = mode.value === 'relay' ? 'p1' : recipient.value
    const keys = new Set(
      entries.value
        .filter(
          ({ work }) => work.applicant === role || (mode.value === 'request' && role === 'p2'),
        )
        .map(({ work }) => (work.applicant === role ? work.person : '')),
    )
    return Array.from(keys, (id) => ({ id: id || 'default', name: aliasFor(id) }))
  })
  const addressed = computed(() => {
    if (mode.value === 'handoff' || audience.value.length < 2) return entries.value
    if (!person.value) return []
    const role = mode.value === 'relay' ? 'p1' : recipient.value
    return entries.value.filter(
      ({ work }) => ((work.applicant === role && work.person) || 'default') === person.value,
    )
  })
  const channel = createMessageChannel(({ language, mode, recipient, scope }) =>
    combineContent(addressed.value, mode, recipient, scope, language),
  )
  const { language, mode, recipient, scope, fields } = channel
  const tasks = computed(() =>
    entries.value.flatMap(({ work, result }) =>
      result.rows
        .filter((r) => r.required && !r.complete)
        .map((r) => ({ ...r, key: work.service + ':' + r.id, service: work.service })),
    ),
  )
  function toggle(id) {
    if (!options.includes(id)) return
    if (ids.value.includes(id)) ids.value = ids.value.filter((key) => key !== id)
    else
      ids.value = [...ids.value.filter((key) => services[key].utility !== services[id].utility), id]
  }
  function apply(person, date, property = '') {
    if (date && !validDate(date)) return
    for (const id of ids.value) {
      const s = sessions[id]
      if (person && (person !== s.work.applicant || s.work.person)) s.changeApplicant(person)
      if (property.trim()) {
        address.value = property.trim()
        s.receive({ address: address.value })
      }
      if (date && date !== s.work.date) s.changeDate(date)
    }
  }
  channel.invalidateOn([() => entries.value.map((e) => e.work), mode, recipient], () => {
    person.value = ''
    scope.value = []
  })
  channel.invalidateOn(person, () => {
    scope.value = []
  })
  channel.invalidateOn([scope, language])
  function reset() {
    documents.value = {}
    person.value = ''
    address.value = ''
    people.value = []
    ids.value = []
    channel.reset()
  }
  return reactive({
    ids,
    documents,
    people,
    person,
    address,
    audience,
    inUse,
    addPerson,
    removePerson,
    aliasFor,
    entries,
    tasks,
    ready,
    toggle,
    apply,
    language,
    mode,
    recipient,
    scope,
    ...fields,
    relayRows: computed(() =>
      tasks.value.filter(
        (row) => canRelay(row) && addressed.value.some((e) => e.work.service === row.service),
      ),
    ),
    reset,
  })
}
