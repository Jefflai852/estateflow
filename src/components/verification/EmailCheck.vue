<script setup>
import { parties } from '@/modules/hke/transfer'
import { useTransfer } from '@/stores/transfer'
import { MessageCircle } from '@lucide/vue'
const store = useTransfer()
defineEmits(['message'])
function arrange(value) {
  store.work.arranged = value
  if (!value && store.work.verification === 'later') store.work.verification = 'pending'
}
</script>
<template>
  <div class="stack">
    <label
      >電郵控制者
      <select :value="store.work.controller" @change="store.changeController($event.target.value)">
        <option value="">未確認</option>
        <option v-for="(person, id) in parties" :key="id" :value="id">{{ person.zh }}</option>
      </select>
    </label>
    <label class="check"
      ><input
        type="checkbox"
        :checked="store.work.arranged"
        :disabled="!store.work.controller"
        @change="arrange($event.target.checked)"
      />已安排對方配合驗證</label
    >
    <div class="choices" role="group" aria-label="驗證進度">
      <button
        v-for="(label, id) in { pending: '未完成', later: '延後驗證', verified: '已完成驗證' }"
        :key="id"
        :aria-pressed="store.work.verification === id"
        :disabled="id === 'later' && !(store.work.controller && store.work.arranged)"
        @click="store.work.verification = id"
      >
        {{ label }}
      </button>
    </div>
    <p v-if="store.result.scheduled" class="notice">
      待驗證，已安排{{ parties[store.work.controller].zh }}配合。交接時仍需提醒對方。
    </p>
    <button
      v-if="store.work.verification !== 'verified'"
      class="text-link"
      @click="$emit('message', 'verification')"
    >
      <MessageCircle :size="18" />預約驗證訊息
    </button>
  </div>
</template>
