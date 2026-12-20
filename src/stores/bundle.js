import { reactive, computed, watch, ref } from 'vue'
import { services } from '@/modules/services'
import { combine } from '@/core/messaging/bundle'
import { canRelay } from '@/core/messaging/compose'
import { validDate } from '@/core/rules/evaluate'

export function createBundle(sessions, options) {
  const ids = ref([]),
    documents = ref({})
  const mode = ref('request'),
    recipient = ref('p2'),
    scope = ref([])
  const draft = ref(null),
    stale = ref(false),
    reviewed = ref(false)
  const entries = computed(() =>
    ids.value.map((id) => ({ work: sessions[id].work, result: sessions[id].result })),
  )
  const ready = computed(
    () => entries.value.length > 0 && entries.value.every((e) => e.result.ready),
  )
  const proposed = computed(() => combine(entries.value, mode.value, recipient.value, scope.value))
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
  function apply(person, date) {
    if (date && !validDate(date)) return
    for (const id of ids.value) {
      const s = sessions[id]
      if (person) s.changeApplicant(person)
      if (date && date !== s.work.date) s.changeDate(date)
    }
  }
  function invalidate() {
    reviewed.value = false
    if (draft.value) stale.value = true
  }
  watch(
    [() => entries.value.map((e) => e.work), mode, recipient],
    () => {
      scope.value = []
      invalidate()
    },
    { deep: true, flush: 'sync' },
  )
  watch(scope, invalidate, { deep: true, flush: 'sync' })
  function generate(overwrite = false) {
    if (!proposed.value || (draft.value?.edited && !overwrite)) return
    draft.value = { text: proposed.value, edited: false }
    reviewed.value = false
    stale.value = false
  }
  function edit(text) {
    draft.value = { text, edited: true }
    reviewed.value = false
  }
  function reset() {
    documents.value = {}
    ids.value = []
    mode.value = 'request'
    recipient.value = 'p2'
    scope.value = []
    draft.value = null
    reviewed.value = false
    stale.value = false
  }
  return reactive({
    ids,
    documents,
    entries,
    tasks,
    ready,
    toggle,
    apply,
    mode,
    recipient,
    scope,
    draft,
    reviewed,
    stale,
    proposed,
    relayRows: computed(() => tasks.value.filter(canRelay)),
    canShare: computed(() =>
      Boolean(reviewed.value && !stale.value && proposed.value && draft.value?.text.trim()),
    ),
    generate,
    edit,
    reset,
  })
}
