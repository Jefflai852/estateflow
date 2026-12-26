<script setup>
// 申請人與電郵控制者可由不同人擔任。例如租客申請，業主協助查收驗證電郵。
import { parties } from '@/modules/shared'
import { useTransfer } from '@/stores/transfer'
const store = useTransfer()
defineEmits(['close'])
function applicant(event) {
  const value = event.target.value
  const changed = store.work.applicant || value !== 'p1'
  if (
    changed &&
    (store.result.count ||
      store.work.controller ||
      store.work.date ||
      store.work.reading ||
      store.result.rows.some((r) => r.status === 'received')) &&
    !window.confirm('更改申請人會重設相關核對資料，需要重新核對。是否繼續？')
  ) {
    event.target.value = store.work.person || store.work.applicant
    return
  }
  store.assign(store.work.service, value)
}
</script>
<template>
  <div class="stack">
    <p>
      同一人可兼任多個角色。如有多名申請人，請在交接總覽新增代稱，再為每項服務選一人。每項資料的提供者可在清單內更改。
    </p>
    <label
      >申請人
      <select :value="store.work.person || store.work.applicant" @change="applicant">
        <option value="">未確認</option>
        <option value="p1">租客</option>
        <option value="p2">業主</option>
        <option v-for="p in store.bundle.people" :key="p.id" :value="p.id">
          {{ p.alias }} · {{ p.role === 'p1' ? '租客' : '業主' }}
        </option>
      </select>
    </label>
    <label v-if="store.config.messages.verification"
      >電郵控制者
      <select :value="store.work.controller" @change="store.changeController($event.target.value)">
        <option value="">未確認</option>
        <option v-for="(party, id) in parties" :key="id" :value="id">{{ party.zh }}</option>
      </select>
    </label>
    <p v-if="store.config.messages.verification" class="muted">
      請確認誰能查閱申請電郵。更改控制者會重設電郵驗證安排。
    </p>
    <button class="btn" @click="$emit('close')">返回清單</button>
  </div>
</template>
