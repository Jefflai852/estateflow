import { computed, ref } from 'vue'
import { messageText, newDraft, updateAnswer } from '@/core/messaging/reply'

// Each service and bundle owns a separate draft and review decision.
export function createMessageDraft(content, onGenerate) {
  const draft = ref(null)
  const reviewed = ref(false)
  const stale = ref(false)
  const proposed = computed(() => messageText(content.value))
  const canShare = computed(() =>
    Boolean(reviewed.value && !stale.value && proposed.value && draft.value?.text.trim()),
  )

  function invalidate() {
    reviewed.value = false
    if (draft.value) stale.value = true
  }

  function replace(value) {
    draft.value = value
    stale.value = false
    reviewed.value = false
  }

  function generate(overwrite = false) {
    if (!proposed.value || (draft.value?.edited && !overwrite)) return
    replace(newDraft(content.value))
    onGenerate?.()
  }

  function edit(text) {
    draft.value = { text, edited: true }
    reviewed.value = false
  }

  function formatDraft(compact) {
    if (stale.value || !draft.value?.form || Boolean(draft.value.form.compact) === compact) return
    draft.value.form.compact = compact
    draft.value.text = messageText(draft.value.form)
    reviewed.value = false
  }

  function fillAnswer(index, value) {
    if (stale.value || !draft.value?.form) return
    updateAnswer(draft.value, index, value)
    reviewed.value = false
  }

  return {
    fields: { draft, reviewed, stale, proposed, canShare, formatDraft, fillAnswer, generate, edit },
    invalidate,
    reset: () => replace(null),
  }
}
