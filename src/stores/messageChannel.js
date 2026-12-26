// 單項和合併訊息共用這個工廠。每次呼叫都建立獨立的語言、用途、收件人、轉達範圍和草稿。
import { computed, ref, watch } from 'vue'
import { createMessageDraft } from './messageDraft'

// Message controls shared by sessions and bundles: one draft whose review is
// invalidated whenever its inputs change. `compose` receives the current control
// values and returns the proposed message text.
export function createMessageChannel(compose, onGenerate) {
  const language = ref('zh')
  const mode = ref('request')
  const recipient = ref('p2')
  const scope = ref([])
  const content = computed(() =>
    compose({
      language: language.value,
      mode: mode.value,
      recipient: recipient.value,
      scope: scope.value,
    }),
  )
  const message = createMessageDraft(content, onGenerate)

  // Run optional side effects first, then invalidate, on any deep sync change.
  function invalidateOn(sources, effect) {
    watch(
      sources,
      () => {
        effect?.()
        message.invalidate()
      },
      { deep: true, flush: 'sync' },
    )
  }

  function reset() {
    language.value = 'zh'
    mode.value = 'request'
    recipient.value = 'p2'
    scope.value = []
    message.reset()
  }

  return { language, mode, recipient, scope, fields: message.fields, invalidateOn, reset }
}
