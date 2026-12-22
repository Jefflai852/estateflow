<script setup>
import { rentalImport } from '@/core/admin/tenancy'
import { computed } from 'vue'
import { useRental, documents } from '@/stores/rental'
import { useStamp } from '@/stores/stamp'
import { useTransfer } from '@/stores/transfer'
import { deadline } from '@/core/stamp/lease'
const rental = useRental(),
  stamp = useStamp(),
  store = useTransfer()
const f = computed(() => rental.form),
  t = computed(() => rental.term),
  r = computed(() => rental.rent)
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
    next.rent ? '月租 HK$ ' + next.rent : '未有可用月租，月租會留空。',
    '會清空計租起迄日。請核對原有死約、通知期及免租設定。是否帶入？',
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
    <div v-else class="notice stack">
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
    <strong>不足月租金</strong>
    <label>月租（港元）<input inputmode="decimal" v-model.trim="f.rent" /></label>
    <div class="pair">
      <label>計租由<input type="date" v-model="f.from" /></label
      ><label>計租至<input type="date" v-model="f.to" /></label>
    </div>
    <label
      >日租基準<select v-model="f.basis">
        <option value="actual">月租 ÷ 當月日數</option>
        <option value="thirty">月租 ÷ 30</option>
        <option value="annual">月租 × 12 ÷ 365</option>
      </select></label
    >
    <p class="muted">
      首尾兩日計入，扣除起租免租日。按所選公式計算，最後四捨五入至仙，跨月逐月計。
    </p>
    <p v-if="!f.from && !f.to" class="muted">選擇計租起迄日後顯示金額。</p>
    <p v-else-if="r.error">{{ r.error }}</p>
    <p v-else class="notice">
      應付租金 HK$ {{ r.amount.toFixed(2) }} · {{ f.rent }} × {{ r.factor }} ÷ {{ r.divisor }} ×
      {{ r.count }} 天
    </p>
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
    <strong>租約文件準備 · {{ rental.checked.length }} / {{ documents.length }}</strong>
    <label v-for="doc in documents" :key="doc" class="check"
      ><input type="checkbox" v-model="rental.checked" :value="doc" />{{ doc }}</label
    >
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
@media (max-width: 420px) {
  .pair:has(input[type='date']) {
    grid-template-columns: 1fr;
  }
}
</style>
