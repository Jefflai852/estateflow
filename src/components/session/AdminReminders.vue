<script setup>
// 按香港時間整理釐印、辦理跟進及電郵驗證提示。定時更新只在頁面開啟期間運作。
import { computed, onUnmounted, ref } from 'vue'
import { followUps } from '@/core/admin/tracking'
import { services } from '@/modules/services'
import { useTransfer } from '@/stores/transfer'
import { useStamp } from '@/stores/stamp'
import { useRental } from '@/stores/rental'
import { hkTime, dueLabel } from '@/core/admin/tenancy'
import { deadline } from '@/core/stamp/lease'
defineEmits(['open'])
const store = useTransfer(),
  stamp = useStamp(),
  rental = useRental()
const now = ref(hkTime())
function refresh() {
  now.value = hkTime()
}
const timer = setInterval(refresh, 30000)
document.addEventListener('visibilitychange', refresh)
onUnmounted(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', refresh)
})
const alerts = computed(() => {
  const list = []
  const date = deadline(stamp.form.signed)
  if (date && rental.stamped !== stamp.form.signed) list.push({ date, label: '釐印期限' })
  for (const [id, service] of Object.entries(services)) {
    const w = store.sessionFor(id).work
    for (const task of followUps(w))
      if (task.date)
        list.push({
          date: task.date,
          label: service.title + ' · ' + task.label,
          id,
          row: 'progress',
        })
    if (w.tracking.stage !== 'cancelled' && w.verifyAt && w.verification !== 'verified')
      list.push({ date: w.verifyAt, label: service.title + ' · 電郵驗證', id })
  }
  return list.sort((a, b) => a.date.localeCompare(b.date))
})
</script>
<template>
  <div v-if="alerts.length" class="notice mt-2 stack" aria-live="polite">
    <button
      class="text-link flex-wrap"
      v-for="item in alerts"
      :key="item.label"
      @click="$emit('open', item.id, item.row)"
    >
      {{ item.label }} · {{ item.date.replace('T', ' ') }} · {{ dueLabel(item.date, now) }}
    </button>
  </div>
</template>
