import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { checklist } from '@/modules/hke/transfer'
import { evaluate } from '@/core/rules/evaluate'
import { compose } from '@/core/messaging/compose'

function createWork() {
  return {
    applicant: '',
    controller: '',
    arranged: false,
    verification: 'pending',
    date: '',
    items: Object.fromEntries(
      checklist.map(({ id, provider }) => [id, { provider, status: 'missing' }]),
    ),
  }
}

export const useTransfer = defineStore('transfer', () => {
  const work = ref(createWork())
  const result = computed(() => evaluate(work.value))
  const mode = ref('request')
  const recipient = ref('p2')
  const scope = ref([])
  const draft = ref(null)
  const reviewed = ref(false)
  const stale = ref(false)
  const started = ref(false)
  const proposed = computed(() => compose(work.value, mode.value, recipient.value, scope.value))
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

  function changeApplicant(id) {
    const data = work.value
    if (id === data.applicant) return
    const previous = data.applicant
    data.applicant = id
    for (const config of checklist) {
      if (config.subject !== 'applicant') continue
      const item = data.items[config.id]
      if (item.provider === (previous || config.provider)) item.provider = id || config.provider
      if (previous || id !== config.provider) item.status = 'missing'
    }
    if (previous || id !== 'p1') {
      data.date = ''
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
    draft.value = { text: proposed.value, edited: false }
    started.value = true
    stale.value = false
    reviewed.value = false
  }

  function edit(text) {
    draft.value = { text, edited: true }
    reviewed.value = false
  }

  function reset() {
    work.value = createWork()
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
    generate,
    edit,
    reset,
  }
})
