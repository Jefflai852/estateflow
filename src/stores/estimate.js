// 釐印費及簽約費用共用的表單狀態。額外依賴也會觸發草稿失效，例如連動的釐印費改變。
import { computed, ref, watch } from 'vue'
import { createMessageDraft } from './messageDraft'

// 釐印費、簽約費用的草稿是純文字，直接重用訊息草稿的覆核／過時規則。
export function estimate(form, initial, compose, dependencies = []) {
  const recipient = ref('p1')
  const proposed = computed(() => compose(recipient.value))
  const message = createMessageDraft(proposed)
  const started = computed(() =>
    Boolean(
      message.fields.draft.value || Object.entries(initial()).some(([k, v]) => form.value[k] !== v),
    ),
  )
  watch([form, recipient, ...dependencies], message.invalidate, { deep: true, flush: 'sync' })
  function reset() {
    form.value = initial()
    recipient.value = 'p1'
    message.reset()
  }
  return { form, recipient, started, reset, ...message.fields }
}
