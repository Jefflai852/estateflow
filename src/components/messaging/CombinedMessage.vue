<script setup>
// 處理跨服務追問。當同一角色有多位申請人時先選定一人，經業主轉達還要選取獲同意的項目。
import { useTransfer } from '@/stores/transfer'
import { services } from '@/modules/services'
import DraftEditor from './DraftEditor.vue'
const b = useTransfer().bundle
function choose(mode) {
  b.mode = mode
  b.recipient = mode === 'handoff' ? 'p4' : 'p2'
}
</script>
<template>
  <div class="stack">
    <label
      >訊息用途<select :value="b.mode" @change="choose($event.target.value)">
        <option value="request">向本人確認</option>
        <option value="relay">經業主轉達租客</option>
        <option value="handoff" :disabled="!b.ready">交接行政人員</option>
      </select></label
    >
    <label v-if="b.mode === 'request'"
      >收件人<select v-model="b.recipient">
        <option value="p1">租客</option>
        <option value="p2">業主</option>
      </select></label
    >
    <label v-if="b.audience.length > 1"
      >本次對應申請人
      <select v-model="b.person">
        <option value="">請選一人，分開追問</option>
        <option v-for="p in b.audience" :value="p.id" :key="p.id">{{ p.name }}</option>
      </select>
    </label>
    <p v-else-if="b.audience.length === 1 && b.audience[0].id !== 'default'" class="notice">
      本次對應申請人 · {{ b.audience[0].name }}
    </p>
    <template v-if="b.mode === 'relay'">
      <p class="notice">只勾選已獲租客同意由業主轉達的項目。</p>
      <label v-for="row in b.relayRows" :key="row.key" class="check"
        ><input v-model="b.scope" type="checkbox" :value="row.key" />{{
          services[row.service].label
        }}
        · {{ row.zh }}</label
      >
    </template>
    <p class="notice" v-if="!b.proposed">
      {{
        b.mode === 'handoff'
          ? '仍有服務未準備完成。'
          : '暫無可分享的項目，請確認申請人、提供者及轉達範圍。'
      }}
    </p>
    <DraftEditor v-model:language="b.language" :store="b" v-model:reviewed="b.reviewed" />
  </div>
</template>
