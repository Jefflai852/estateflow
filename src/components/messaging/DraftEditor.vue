<script setup>
// 共用草稿編輯器。切換語言或重建前保護手改內容，覆核後才提供複製或分享。
import ReplyTable from './ReplyTable.vue'
import { ref, watch } from 'vue'
import { native, shareDraft } from '@/composables/useNative'
import { Share2, Copy, MessageCircle, RefreshCw } from '@lucide/vue'
import { parties } from '@/modules/shared'
const { store } = defineProps({ store: { type: Object, required: true } })
const language = defineModel('language', { type: String, required: true })
const reviewed = defineModel('reviewed', { type: Boolean, required: true })
const feedback = ref('')
function switchLanguage(event) {
  if (store.draft?.edited && !window.confirm('切換語言會重新產生追問並清除已填答案，繼續？')) {
    event.target.value = store.language
    return
  }
  language.value = event.target.value
  store.generate(true)
}
function generate() {
  if (store.draft?.edited && !window.confirm('重新產生會取代手動修改的內容。確定繼續？')) return
  store.generate(true)
}
watch(
  () => [store.draft?.text, store.stale, store.recipient],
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
    <label v-if="store.language && store.mode !== 'handoff'"
      >對客訊息語言
      <select :value="store.language" @change="switchLanguage">
        <option value="zh">廣東話（繁體中文）</option>
        <option value="en">English</option>
      </select></label
    >
    <p v-if="store.stale" class="notice" role="alert">
      草稿已過時。請按目前收件人及最新資料重新產生，覆核後才可分享。
    </p>
    <button class="text-link" :disabled="!store.proposed" @click="generate">
      <RefreshCw :size="16" />{{ store.draft ? '重新產生草稿' : '產生草稿' }}
    </button>
    <template v-if="store.draft">
      <div v-if="store.draft.form && !store.stale" class="flex gap-2">
        <button
          v-for="compact in [false, true]"
          :key="String(compact)"
          class="btn flex-1"
          :class="{ secondary: Boolean(store.draft.form.compact) !== compact }"
          :aria-pressed="Boolean(store.draft.form.compact) === compact"
          @click="store.formatDraft(compact)"
        >
          {{ compact ? '簡潔版' : '填寫版' }}
        </button>
      </div>
      <ReplyTable
        v-if="store.draft.form && !store.stale"
        :items="store.draft.form.items"
        @answer="store.fillAnswer"
      />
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
          v-model="reviewed"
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
