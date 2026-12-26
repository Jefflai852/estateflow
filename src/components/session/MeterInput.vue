<script setup>
// 選填讀數以字串保留前置零。輸入期間可暫留未完成的小數，交接時才採用格式完整的數值。
import { useTransfer } from '@/stores/transfer'
import { services } from '@/modules/services'
const props = defineProps({ service: { type: String, required: true } })
const session = useTransfer().sessionFor(props.service)
const label = { electric: '電錶', water: '水錶', gas: '煤氣錶' }[services[props.service].utility]
function update(input) {
  if (/^\d{0,10}(?:\.\d{0,4})?$/.test(input.value)) session.changeReading(input.value)
  else input.value = session.work.reading
}
</script>
<template>
  <span class="muted" v-if="services[service].paths?.[session.work.path]?.noMeter"
    >未裝錶，毋須提供讀數。</span
  >
  <label v-else
    >{{ label }}讀數（選填）<input
      class="field-input"
      type="text"
      inputmode="decimal"
      placeholder="可留空"
      autocomplete="off"
      :value="session.work.reading"
      @input="update($event.target)"
    />
    <span class="notice" v-if="session.work.reading && !/^\d+(\.\d+)?$/.test(session.work.reading)"
      >數字格式未完整，不會加入交接訊息。</span
    ></label
  >
  <label
    v-if="
      service === 'water' &&
      session.work.reading &&
      !services.water.paths[session.work.path]?.noMeter
    "
  >
    讀錶日期（選填）<input
      type="date"
      :value="session.work.records.readOn || ''"
      @change="session.receive({ readOn: $event.target.value })"
    />
  </label>
</template>
