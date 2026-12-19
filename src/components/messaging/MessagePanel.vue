<script setup>
import { computed, ref, watch } from 'vue'
import { native, shareDraft } from '@/composables/useNative'
import { Share2, Copy, MessageCircle, RefreshCw } from '@lucide/vue'
import { canRelay } from '@/core/messaging/compose'
import { parties } from '@/modules/shared'
import { useTransfer } from '@/stores/transfer'

const store = useTransfer()
const relayRows = computed(() => store.result.rows.filter(canRelay))
const feedback = ref('')
const recipients = computed(() => {
  if (store.mode === 'relay') return ['p2']
  if (store.mode === 'handoff') return ['p4']
  if (store.mode === 'verification')
    return store.work.controller ? [store.work.controller] : Object.keys(parties)
  return ['p1', 'p2']
})
function selectMode(mode) {
  store.mode = mode
  store.scope = []
  if (!recipients.value.includes(store.recipient)) store.recipient = recipients.value[0]
}
const reason = computed(() => {
  if (store.mode === 'relay')
    return store.work.applicant !== 'p1'
      ? '只有申請人為租客時，才可經業主轉達。'
      : !relayRows.value.length
        ? '租客沒有待確認事項。'
        : '請先確認此次可交接的範圍。'
  if (store.mode === 'handoff') return '尚未準備完成。' + store.result.next
  if (store.mode === 'verification') return '請核對電郵控制者及驗證狀態。'
  return '此收件人沒有可直接追問的欠項。如要請業主代為聯絡租客，請選擇「經業主轉達」。'
})
function generate() {
  if (store.draft?.edited && !window.confirm('重新產生會取代手動修改的內容。確定繼續？')) return
  store.generate(true)
}
watch(
  () => [store.draft, store.stale, store.recipient],
  () => {
    feedback.value = ''
  },
)
async function share() {
  feedback.value = await shareDraft(store)
}
async function copy() {
  if (!store.canShare) return
  try {
    await navigator.clipboard.writeText(store.draft.text)
    feedback.value = '已複製訊息'
  } catch {
    feedback.value = '無法使用剪貼簿，請在上方選取文字手動複製。'
  }
}
</script>

<template>
  <div class="stack">
    <p v-if="store.result.ready" class="muted">
      準備完成只代表可以交接，仍須由經紀或行政人員向{{ store.config.company }}遞交申請。
    </p>
    <div class="detail-fields">
      <label
        >訊息用途
        <select :value="store.mode" @change="selectMode($event.target.value)">
          <option v-for="(mode, id) in store.config.messages" :key="id" :value="id">
            {{ mode.zh }}
          </option>
        </select>
      </label>
      <label
        >本次收件人
        <select v-model="store.recipient">
          <option v-for="id in recipients" :key="id" :value="id">{{ parties[id].zh }}</option>
        </select>
      </label>
    </div>
    <p class="muted" aria-live="polite">
      {{ store.config.label }} · 收件人為{{ parties[store.recipient]?.zh }}。{{
        store.mode === 'relay' ? '只列出已獲同意的租客待辦事項。' : '請在 WhatsApp 選擇相符的對話。'
      }}
    </p>
    <fieldset class="stack" v-if="store.mode === 'relay' && store.work.applicant === 'p1'">
      <legend class="mb-2">資料當事人為租客，請勾選已獲同意經業主轉達的事項。</legend>
      <label v-for="item in relayRows" :key="item.id" class="check">
        <input type="checkbox" v-model="store.scope" :value="item.id" />{{ item.zh }}
      </label>
    </fieldset>
    <p v-if="!store.proposed" class="notice">{{ reason }}</p>
    <p v-if="store.stale" class="notice" role="alert">
      草稿已過時。請按目前收件人及最新資料重新產生，覆核後才可分享。
    </p>
    <button class="text-link" :disabled="!store.proposed" @click="generate">
      <RefreshCw :size="16" />{{ store.draft ? '重新產生草稿' : '產生草稿' }}
    </button>
    <template v-if="store.draft">
      <label
        >訊息草稿
        <textarea
          rows="6"
          autocomplete="off"
          spellcheck="false"
          :readonly="store.stale"
          :value="store.draft.text"
          @input="store.edit($event.target.value)"
        ></textarea>
      </label>
      <p class="muted">
        毋須加入證件、銀行資料或驗證碼。{{
          native
            ? '請在系統分享選單選擇 WhatsApp，再核對對話及傳送。'
            : '開啟 WhatsApp 後請自行選擇正確對話及傳送。'
        }}
      </p>
      <label class="check"
        ><input
          type="checkbox"
          v-model="store.reviewed"
          :disabled="store.stale || !store.draft.text.trim() || !store.proposed"
        />我已覆核內容及收件人（{{ parties[store.recipient].zh }}）</label
      >
      <div class="flex gap-3">
        <button class="btn secondary flex-1" :disabled="!store.canShare" @click="copy">
          <Copy :size="17" />複製
        </button>
        <button v-if="native" class="btn flex-auto" :disabled="!store.canShare" @click="share">
          <Share2 :size="17" />系統分享
        </button>
        <a
          v-else-if="store.canShare"
          class="btn flex-auto"
          :href="'https://wa.me/?text=' + encodeURIComponent(store.draft.text)"
          rel="noreferrer noopener"
          target="_blank"
          ><MessageCircle :size="18" />開啟 WhatsApp</a
        >
        <button v-else class="btn flex-auto" disabled>
          <MessageCircle :size="18" />開啟 WhatsApp
        </button>
      </div>
      <p v-if="feedback" role="status">{{ feedback }}</p>
    </template>
  </div>
</template>
