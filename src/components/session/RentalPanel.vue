<script setup>
// 租期試算可帶入釐印費表單的日期。先讓使用者確認推算的整月數，再更新租務表單。
import { rentalImport } from '@/core/admin/tenancy'
import { computed } from 'vue'
import { useRental } from '@/stores/rental'
import { useStamp } from '@/stores/stamp'
import { useTransfer } from '@/stores/transfer'
import { deadline } from '@/core/stamp/lease'
const rental = useRental(),
  stamp = useStamp(),
  store = useTransfer()
const f = computed(() => rental.form),
  t = computed(() => rental.term)
const labels = {
  months: '總租期（月）',
  fixed: '死約（月）',
  notice: '通知期（月）',
  free: '起租免租（日）',
}
const incoming = computed(() => rentalImport(stamp.form))
function bring() {
  const next = incoming.value
  if (!next) return
  const summary = [
    '起租日 ' + next.start,
    next.months ? '租期 ' + next.months + ' 個月' : '未能對應完整月數，總租期會留空。',
    '請核對原有死約、通知期及免租設定。是否帶入？',
  ]
  if (window.confirm(summary.join('\n'))) Object.assign(f.value, next)
}
</script>
<template>
  <section class="stack admin-form">
    <div class="flex justify-between items-center">
      <strong>租期及解約安排</strong
      ><button class="text-link" v-if="incoming" @click="bring">帶入釐印費資料</button>
    </div>
    <label>起租日<input type="date" v-model="f.start" min="1990-01-01" max="2999-12-31" /></label>
    <div class="pair">
      <label v-for="(label, k) in labels" :key="k"
        >{{ label }}<input inputmode="numeric" maxlength="5" v-model.trim="f[k]"
      /></label>
    </div>
    <label class="check"><input type="checkbox" v-model="f.early" />容許死約期內預先通知</label>
    <p class="muted">
      按起租日的每月對應日計算，當月無對應日就用下月 1
      日作分界。預設死約後才可通知，通知期按整個租約月估算，請以合約條款及送達規定為準。
    </p>
    <p v-if="!f.months" role="status">請確認總租期。非整月租約須按實際終止日期另行核算。</p>
    <p v-else-if="t.error" role="status">{{ t.error }}</p>
    <div v-else class="notice stack timeline">
      <strong>租約到期 {{ t.end }} · {{ t.totalDays }} 天</strong>
      <span v-if="t.lockedUntil">死約至 {{ t.lockedUntil }}</span>
      <span v-if="t.liveFrom">生約由 {{ t.liveFrom }} 起</span>
      <span v-if="t.breakEnd">最早通知 {{ t.noticeStart }} · 最早完租 {{ t.breakEnd }}</span>
      <span v-else-if="!Number(f.fixed) && !Number(f.notice)"
        >無死約及通知期，請按條款確認終止日期。</span
      >
      <span v-else>按以上條件不能提早完租。</span>
      <span v-if="t.freeEnd">免租至 {{ t.freeEnd }}</span>
      <span>{{ t.paidFrom ? '開始計租 ' + t.paidFrom : '全期免租' }}</span>
    </div>
    <strong>行政提醒</strong>
    <p class="muted">
      香港時間，只在今次工作開啟期間於首頁提示。重載、關閉或結束後不會保留或推送。
    </p>
    <label
      >租約簽立日（與釐印費共用）<input
        type="date"
        min="1990-01-01"
        max="2999-12-31"
        v-model="stamp.form.signed"
        @input="rental.stamped = ''"
    /></label>
    <template v-if="deadline(stamp.form.signed)">
      <p>簽立後第 30 天 · {{ deadline(stamp.form.signed) }}</p>
      <label class="check"
        ><input
          type="checkbox"
          :checked="rental.stamped === stamp.form.signed"
          @change="rental.stamped = $event.target.checked ? stamp.form.signed : ''"
        />已處理釐印，停止提示</label
      >
    </template>
    <label v-if="store.config.messages.verification"
      >{{ store.config.label }}電郵驗證時間<input
        type="datetime-local"
        v-model="store.work.verifyAt"
    /></label>
    <p v-else class="muted">請切換至需要電郵驗證的服務設定驗證時間。</p>
  </section>
</template>
<style scoped>
.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.pair label {
  min-width: 0;
}
.timeline span {
  position: relative;
  border-left: 2px solid var(--teal);
  padding: 6px 16px;
  margin-left: 6px;
}
.timeline span::before {
  content: '';
  position: absolute;
  left: -6px;
  top: 13px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--teal);
}
.timeline {
  gap: 0;
}
</style>
