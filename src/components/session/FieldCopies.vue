<script setup>
// 展示單項服務已收集的欄位，方便逐項複製。要求修改時把欄位交回上層預覽。
import { computed, ref } from 'vue'
import { Copy } from '@lucide/vue'
import { fields } from '@/core/admin/intake'
const props = defineProps({ work: { type: Object, required: true }, editable: Boolean })
defineEmits(['edit'])
const feedback = ref('')
const entries = computed(() =>
  Object.entries({
    ...props.work.records,
    date: props.work.date,
    reading: props.work.reading,
  }).filter(([, value]) => value),
)
async function copy(key, value) {
  try {
    await navigator.clipboard.writeText(value)
    feedback.value = '已複製' + fields[key]
  } catch {
    feedback.value = '無法使用剪貼簿，請長按資料手動複製。'
  }
}
</script>
<template>
  <div v-if="entries.length" class="stack">
    <strong>{{ editable ? '已收集 · 點選可修改或共用' : '已收集 · 逐項複製' }}</strong>
    <div v-for="[key, value] in entries" :key="key" class="flex gap-2 items-center justify-between">
      <button
        v-if="editable"
        class="text-link break-all text-left select-text"
        @click="$emit('edit', key, value)"
      >
        {{ fields[key] }} · {{ value }}
      </button>
      <span v-else class="break-all select-text">{{ fields[key] }} · {{ value }}</span>
      <button
        class="text-link shrink-0"
        :aria-label="'複製' + fields[key]"
        @click="copy(key, value)"
      >
        <Copy :size="16" />複製
      </button>
    </div>
    <small role="status">{{ feedback }}</small>
  </div>
</template>
