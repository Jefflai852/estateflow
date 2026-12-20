<script setup>
import { onUnmounted } from 'vue'
import { useFees } from '@/stores/fees'
import { useStamp } from '@/stores/stamp'
import { money } from '@/core/stamp/lease'
import { feeSummary } from '@/core/stamp/fees'
import DraftEditor from '@/components/messaging/DraftEditor.vue'
defineEmits(['stamp'])
const fees = useFees(),
  stamp = useStamp()
const fields = {
  deposit: '按金',
  advance: '上期租金',
  paid: '已付訂金',
  tenantFee: '租客佣金',
  ownerFee: '業主佣金',
}
function clear() {
  if (window.confirm('清除簽約費用及相關草稿？')) fees.reset()
}
onUnmounted(() => {
  fees.reviewed = false
})
</script>
<template>
  <div class="stack">
    <p class="muted">按協議填港元金額，沒有請填 0。已付訂金只扣減交給業主的按金及上期。</p>
    <div class="detail-fields">
      <label v-for="(label, key) in fields" :key="key"
        >{{ label
        }}<input
          type="text"
          inputmode="decimal"
          autocomplete="off"
          v-model="fees.form[key]"
          placeholder="HK$"
      /></label>
      <label v-if="!fees.form.linked"
        >釐印費總額<input
          type="text"
          inputmode="decimal"
          v-model="fees.form.duty"
          placeholder="連複本費"
      /></label>
    </div>
    <label class="check"
      ><input type="checkbox" v-model="fees.form.linked" />沿用釐印費計算機合計（{{
        stamp.result.error ? '未完成' : money(stamp.result.total)
      }}）</label
    >
    <button class="text-link" @click="$emit('stamp')">前往釐印費計算機</button>
    <label
      >釐印費分攤<select v-model="fees.form.share">
        <option value="">請選擇</option>
        <option value="equal">雙方平分（單數分由租客承擔）</option>
        <option value="tenant">租客全付</option>
        <option value="owner">業主全付</option>
      </select></label
    >
    <p class="notice whitespace-pre-line" aria-live="polite">
      {{ fees.result.error || feeSummary(fees.result, 'p4') }}
    </p>
    <label
      >費用摘要收件人<select v-model="fees.recipient">
        <option value="p1">租客</option>
        <option value="p2">業主</option>
        <option value="p4">行政人員</option>
      </select></label
    >
    <p class="muted">雙方各自收到本人佣金及釐印費分攤，行政人員可查看完整費用。</p>
    <DraftEditor :store="fees" v-model:reviewed="fees.reviewed" />
    <button class="text-link" @click="clear">清除簽約費用</button>
  </div>
</template>
<style scoped>
input[type='text'] {
  display: block;
  width: 100%;
  min-height: 44px;
  font-size: 16px;
  padding: 9px 12px;
  border: 1px solid #91a6b5;
  border-radius: 9px;
}
</style>
