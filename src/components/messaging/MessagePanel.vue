<script setup>
// 按單項訊息用途限制收件人。例如電郵驗證已選控制者時，只列出能查收電郵的角色。
import { trackingError } from '@/core/admin/tracking'
import { computed } from 'vue'
import DraftEditor from './DraftEditor.vue'

import { canRelay } from '@/core/messaging/compose'
import { parties } from '@/modules/shared'
import { useTransfer } from '@/stores/transfer'

const store = useTransfer()
const relayRows = computed(() => store.result.rows.filter(canRelay))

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
  if (store.work.tracking.stage === 'cancelled') return '申請已取消。如要重辦，請先更新辦理進度。'
  if (store.mode === 'handoff' && trackingError(store.work)) return trackingError(store.work)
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
</script>

<template>
  <div class="stack">
    <p v-if="store.result.ready" class="muted">
      準備完成只代表可以交接，仍須按指引由合資格人士向{{ store.config.company }}遞交申請。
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
      {{ store.config.label }} ·
      <template v-if="store.work.person"
        >申請人 {{ store.bundle.aliasFor(store.work.person) }} · </template
      >收件人為{{ parties[store.recipient]?.zh }}。{{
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
    <DraftEditor
      v-model:language="store.language"
      :store="store"
      v-model:reviewed="store.reviewed"
    />
  </div>
</template>
