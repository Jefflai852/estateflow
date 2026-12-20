<script setup>
import { computed, onUnmounted } from 'vue'
import { ExternalLink } from '@lucide/vue'
import { useStamp } from '@/stores/stamp'
import { lastDay, leaseBand, money, validLeaseDate } from '@/core/stamp/lease'
import DraftEditor from '@/components/messaging/DraftEditor.vue'
const stamp = useStamp()
const f = computed(() => stamp.form)
const r = computed(() => stamp.result)
const band = computed(() => leaseBand(f.value))
const rentLabel = computed(() =>
  f.value.term === 'open' ? '平均年租' : f.value.method === 'monthly' ? '每月租金' : '全期租金總額',
)
function changeBasis(field, value) {
  if (f.value[field] === value) return
  f.value[field] = value
  f.value.amount = ''
  if (field === 'term') f.value.method = 'total'
}
function clear() {
  if (window.confirm('清除釐印費資料及草稿？公用服務清單會保留。')) stamp.reset()
}
onUnmounted(() => {
  stamp.reviewed = false
})
</script>
<template>
  <div class="stack stamp">
    <div class="flex items-center justify-between gap-2">
      <div class="filters" role="group" aria-label="租期類型">
        <button :aria-pressed="f.term === 'fixed'" @click="changeBasis('term', 'fixed')">
          固定租期
        </button>
        <button :aria-pressed="f.term === 'open'" @click="changeBasis('term', 'open')">
          非固定租期
        </button>
      </div>
      <button class="text-link" :disabled="!stamp.started" @click="clear">清除</button>
    </div>
    <div class="dates">
      <label
        >租期開始日期<input type="date" v-model="f.start" min="1990-01-01" max="2999-12-31"
      /></label>
      <label v-if="f.term === 'fixed'"
        >租期終止日期<input type="date" v-model="f.end" min="1990-01-01" max="2999-12-31"
      /></label>
    </div>
    <template v-if="f.term === 'fixed'">
      <div class="flex gap-2 items-center flex-wrap">
        <span class="muted">填入終止日</span>
        <button
          v-for="n in [1, 2, 3]"
          :key="n"
          class="year"
          :disabled="!validLeaseDate(lastDay(f.start, n))"
          @click="f.end = lastDay(f.start, n)"
        >
          {{ n }} 年
        </button>
      </div>
      <label
        >租金計算方式
        <select :value="f.method" @change="changeBasis('method', $event.target.value)">
          <option value="total">全期租金總額</option>
          <option value="monthly" :disabled="!band || band.rate === 0.25">
            每月租金（租期超過一年）
          </option>
        </select></label
      >
      <p class="muted">
        只有租期超過一年、全期月租固定且沒有免租期才可用月租。其他情況請填全期實付租金，不計按金。
      </p>
    </template>
    <label
      >{{ rentLabel }}（港元）<input
        v-model="f.amount"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        placeholder="最多兩位小數"
    /></label>
    <div class="dates">
      <label
        >複本及對應本份數<input
          type="text"
          inputmode="numeric"
          v-model="f.copies"
          autocomplete="off"
      /></label>
      <label
        >簽立日期（選填）<input type="date" v-model="f.signed" min="1990-01-01" max="2999-12-31"
      /></label>
    </div>
    <p class="muted">正本不計入份數。一般須於簽立後 30 天內加蓋印花。</p>
    <section class="estimate" aria-live="polite">
      <p v-if="r.error">{{ r.error }}</p>
      <template v-else>
        <div class="flex flex-wrap justify-between items-center gap-1">
          <strong>估算合計</strong><strong class="total">{{ money(r.total) }}</strong>
        </div>
        <p>{{ r.label }} · {{ r.basis }} {{ money(r.base) }}</p>
        <p v-if="r.period?.days">
          租期按 {{ r.period.years }} 年另加 {{ r.period.days }} / {{ r.period.yearDays }} 年計。
        </p>
        <p>租金向上調至百元，稅款向上取整至元。</p>
        <dl>
          <div>
            <dt>租金印花稅</dt>
            <dd>{{ money(r.taxable) }} × {{ r.rate }}% = {{ money(r.duty) }}</dd>
          </div>
          <div>
            <dt>複本及對應本</dt>
            <dd>{{ f.copies }} × HK$5 = {{ money(r.fees) }}</dd>
          </div>
          <div>
            <dt>如雙方平分</dt>
            <dd>每方 {{ money(r.total / 2) }}</dd>
          </div>
        </dl>
        <p v-if="r.due">
          簽立後第 30 天為 <strong>{{ r.due }}</strong>
        </p>
      </template>
    </section>
    <p class="muted">
      只供一般有租金的租約參考，未計逾期罰款。涉及頂手費、建造費等其他代價，請向印花稅署查詢。
    </p>
    <div v-if="stamp.proposed || stamp.draft" class="stack">
      <label
        >估算摘要收件人<select v-model="stamp.recipient">
          <option value="p1">租客</option>
          <option value="p2">業主</option>
          <option value="p4">行政人員</option>
        </select></label
      >
      <DraftEditor :store="stamp" v-model:reviewed="stamp.reviewed" />
    </div>
    <a
      class="text-link"
      target="_blank"
      rel="noreferrer"
      href="https://www.ird.gov.hk/chi/ese/sd_comp/csdta.htm"
      >稅務局租約計算機 <ExternalLink :size="16"
    /></a>
    <a
      class="text-link"
      target="_blank"
      rel="noreferrer"
      href="https://www.gov.hk/tc/residents/taxes/stamp/stamp_duty_rates.htm"
      >政府一站通印花稅率 <ExternalLink :size="16"
    /></a>
    <a
      class="text-link"
      target="_blank"
      rel="noreferrer"
      href="https://www.gov.hk/tc/residents/taxes/etax/services/stamping_of_document.htm"
      >申請電子印花 <ExternalLink :size="16"
    /></a>
  </div>
</template>
<style scoped>
.dates {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr));
  gap: 12px;
}
label {
  min-width: 0;
}
input[type='text'],
.year {
  display: block;
  width: 100%;
  border: 1px solid #91a6b5;
  border-radius: 9px;
  min-height: 44px;
  font-size: 16px;
  padding: 8px 10px;
  font-weight: 400;
}
.year {
  width: auto;
  min-width: 48px;
  color: var(--teal);
}
.estimate {
  background: color-mix(in srgb, var(--teal) 8%, transparent);
  padding: 14px;
  border-radius: 14px;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.total {
  font-size: 1.45rem;
  color: var(--teal);
}
dl {
  margin: 0.6rem 0;
  border-top: 1px solid var(--line);
  padding-top: 0.4rem;
}
dl div {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.3rem;
}
dd {
  font-weight: 600;
}
</style>
