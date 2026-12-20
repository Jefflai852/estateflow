import { computed, ref, watch } from 'vue'
export function estimate(form, initial, compose, dependencies = []) {
  const recipient = ref('p1'),
    draft = ref(null),
    reviewed = ref(false),
    stale = ref(false)
  const proposed = computed(() => compose(recipient.value))
  const started = computed(() =>
    Boolean(draft.value || Object.entries(initial()).some(([k, v]) => form.value[k] !== v)),
  )
  watch(
    [form, recipient, ...dependencies],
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
}
