<script setup>
// 列印摘要逐項列出文件、進度及尚欠資料。使用角色顯示當事人，避免直接輸出整份客戶記錄。
import { progressLines, trackingError } from '@/core/admin/tracking'
import { useTransfer } from '@/stores/transfer'
import { services } from '@/modules/services'
import { parties } from '@/modules/shared'
defineProps({ docs: { type: Array, required: true }, pending: { type: Number, required: true } })
const store = useTransfer()
</script>
<template>
  <article class="handover-summary">
    <h2 class="report-title">EstateFlow · {{ store.movingOut ? '遷出' : '入住' }}交接摘要</h2>
    <p>物業 __________________________　交接日期 ______________</p>
    <h2>交接文件 · {{ pending }} 項待處理</h2>
    <p v-for="name in docs" :key="name">
      {{ name }}　{{ store.bundle.documents[name] || '待跟進' }}
    </p>
    <p v-if="!store.bundle.entries.length">未選公用服務</p>
    <section v-for="{ work, result } in store.bundle.entries" :key="work.service">
      <h2>{{ services[work.service].title }} · {{ result.count }} / {{ result.total }}</h2>
      <p>
        {{ parties[work.applicant]?.zh || '申請人未定' }}　{{ work.date || '日期未定' }}　{{
          services[work.service].paths?.[work.path]?.label
        }}
      </p>
      <p>
        {{
          work.tracking.stage === 'cancelled'
            ? '已停止跟進'
            : trackingError(work) || (result.ready ? '資料已核對，辦理情況見下方' : result.next)
        }}
      </p>
      <p v-for="line in progressLines(work)" :key="line">{{ line }}</p>
      <p v-if="result.scheduled">電郵待驗證 · 已安排{{ parties[work.controller]?.zh }}配合</p>
      <p v-for="row in result.rows.filter((r) => r.required && !r.complete)" :key="row.id">
        {{ row.zh }}　{{ parties[row.provider]?.zh || '待指定' }}　{{
          row.reason || { received: '待核對', notified: '已通知' }[row.status] || '待跟進'
        }}
      </p>
    </section>
    <p>交接人 ______________　接收人 ______________</p>
  </article>
</template>
<style scoped>
.handover-summary {
  font-size: 14px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.handover-summary section {
  break-inside: avoid;
}
.handover-summary h2 {
  font-size: 1.05em;
  border-bottom: 1px solid var(--line);
  margin: 1em 0 0.35em;
  font-weight: bold;
}
.handover-summary .report-title {
  font-size: 1.25em;
  margin-top: 0;
}
.handover-summary > p:last-child {
  margin-top: 2em;
}
@media print {
  .handover-summary {
    font: 11pt/1.6 sans-serif;
  }
  .handover-summary h2 {
    border-color: #666;
  }
}
</style>
