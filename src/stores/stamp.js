import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { calculateLease, summary } from '@/core/stamp/lease'
function initial() {
  return { term: 'fixed', start: '', end: '', method: 'total', amount: '', copies: '0', signed: '' }
}
export const useStamp = defineStore('stamp', () => {
  const form = ref(initial())
  const result = computed(() => calculateLease(form.value))
  const proposed = computed(() => summary(form.value, result.value))
  const recipient = ref('p1'),
    draft = ref(null),
    reviewed = ref(false),
    stale = ref(false)
  const started = computed(() =>
    Boolean(draft.value || Object.entries(initial()).some(([k, v]) => form.value[k] !== v)),
  )
  watch(
    [form, recipient],
    () => {
      reviewed.value = false
      if (draft.value) stale.value = true
    },
    { deep: true, flush: 'sync' },
  )
  function generate(overwrite = false) {
    if (!proposed.value || (!overwrite && draft.value?.edited)) return
    draft.value = { text: proposed.value, edited: false }
    stale.value = false
    reviewed.value = false
  }
  function edit(text) {
    draft.value = { text, edited: true }
    reviewed.value = false
  }
  function reset() {
    form.value = initial()
    recipient.value = 'p1'
    draft.value = null
    stale.value = false
    reviewed.value = false
  }
  const canShare = computed(() =>
    Boolean(proposed.value && draft.value?.text.trim() && reviewed.value && !stale.value),
  )
  return {
    form,
    result,
    proposed,
    started,
    recipient,
    draft,
    reviewed,
    stale,
    generate,
    edit,
    reset,
    canShare,
  }
})
