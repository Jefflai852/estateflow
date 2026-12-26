<script setup>
// 記錄機構回覆及上門時段。客戶首選只供參考，要填妥機構確認的日期和起止時間才算已預約。
import { computed, ref } from 'vue'
import { CalendarClock, ChevronDown } from '@lucide/vue'
import { useTransfer } from '@/stores/transfer'
import { hkTime } from '@/core/admin/tenancy'
import {
  stages,
  visitLabels,
  issues,
  trackingError,
  deadlineFor,
  clpOnline,
  visitRequired,
} from '@/core/admin/tracking'
const store = useTransfer()
const w = computed(() => store.work)
const t = computed(() => w.value.tracking)
const panel = ref()
const opened = ref(false)
function expand() {
  panel.value.open = true
  panel.value.scrollIntoView({ block: 'start' })
}
defineExpose({ expand })
function change(key, input) {
  const value = input.value
  if (
    key === 'stage' &&
    (value === 'cancelled' || value === 'draft') &&
    t.value.stage !== 'cancelled' &&
    !window.confirm('將清除這項服務的進度、參考編號、異常及預約紀錄。繼續？')
  ) {
    input.value = t.value.stage
    return
  }
  store.sessionFor(w.value.service).track(key, value)
}
</script>
<template>
  <details ref="panel" class="panel tracker admin-form" @toggle="opened = $event.target.open">
    <summary class="flex items-center gap-2">
      <CalendarClock :size="19" class="shrink-0 text-primary" />
      <span class="grow"
        >辦理進度及上門預約<small
          >{{ trackingError(w) ? '資料待核實' : stages(w)[t.stage] }} ·
          {{
            issues[t.issue] ||
            visitLabels[t.visit] ||
            (visitRequired(w) ? '待查詢上門安排' : '手動記錄')
          }}</small
        ></span
      >
      <ChevronDown :size="18" />
    </summary>
    <div v-if="opened" class="stack mt-3">
      <p class="muted">只記錄本次工作進度，不會向機構提交或預約。請按實際回覆更新。</p>
      <div class="detail-fields">
        <label
          >辦理階段<select :value="t.stage" @change="change('stage', $event.target)">
            <option v-for="(label, key) in stages(w)" :key="key" :value="key">{{ label }}</option>
          </select></label
        >
        <template v-if="!['draft', 'cancelled'].includes(t.stage)">
          <label
            >實際提交日期<input type="date" :max="hkTime().slice(0, 10)" v-model="t.submitted"
          /></label>
          <label
            >申請參考編號（僅本機）<input
              v-model.trim="t.reference"
              maxlength="60"
              autocomplete="off"
          /></label>
          <label v-if="t.stage === 'effective'"
            >機構確認生效日期<input type="date" v-model="t.effective"
          /></label>
        </template>
      </div>
      <p v-if="t.stage === 'client'" class="notice">
        有參考編號仍須跟進。客戶要按驗證電郵指示登入中電 One 並完成申請，中電才會處理。
      </p>
      <template v-if="t.stage !== 'cancelled'">
        <div class="detail-fields">
          <label
            >異常處理<select v-model="t.issue">
              <option value="">沒有待處理異常</option>
              <option v-for="(label, key) in issues" :key="key" :value="key">{{ label }}</option>
            </select></label
          >
          <label
            >跟進人<select v-model="t.owner">
              <option v-for="who in ['行政人員', '經紀', '租客', '業主']" :key="who">
                {{ who }}
              </option>
            </select></label
          >
          <label>下次跟進日期<input type="date" v-model="t.followOn" /></label>
        </div>
        <p v-if="w.service === 'clp' && w.path === 'agent' && t.issue === 'email'" class="notice">
          先核對電郵地址及垃圾郵件。中電一次性驗證電郵無法重發，確實收不到須重新申請。
        </p>
        <p v-if="clpOnline(w) && t.issue === 'documents'" class="notice">
          提交後 7 天內未交齊，申請可能被終止。{{
            deadlineFor(w) ? '補交提醒日 ' + deadlineFor(w) : '請先記錄提交階段及日期。'
          }}
          以中電通知為準。
        </p>
        <p v-if="w.records.visitPreference" class="notice break-all">
          客戶回覆（未預約） · {{ w.records.visitPreference }}
        </p>
        <label
          >上門安排<select :value="t.visit" @change="change('visit', $event.target)">
            <option value="">未確定</option>
            <option v-for="(label, key) in visitLabels" :key="key" :value="key">{{ label }}</option>
          </select></label
        >
        <p v-if="visitRequired(w) || t.visit === 'pending' || t.visit === 'full'" class="muted">
          實際空位要到正式申請時才知道。先收集可入屋時間，如已滿請重新查詢，再記錄機構確認的時段。
        </p>
        <div v-if="['pending', 'full', 'booked'].includes(t.visit)" class="detail-fields">
          <template v-if="t.visit === 'booked'">
            <label>已確認上門日期<input type="date" v-model="t.visitDay" /></label>
            <label>開始時間<input type="time" v-model="t.start" /></label>
            <label>結束時間<input type="time" v-model="t.end" /></label>
          </template>
          <template v-else>
            <label>首選時間（未預約）<input type="datetime-local" v-model="t.first" /></label>
            <label>後備時間（未預約）<input type="datetime-local" v-model="t.backup" /></label>
          </template>
          <label
            >開門安排<select v-model="t.access">
              <option value="">待確認</option>
              <option
                v-for="who in ['租客', '業主', '經紀', '管理處', '其他已安排人士']"
                :key="who"
              >
                {{ who }}
              </option>
            </select></label
          >
        </div>
      </template>
      <p v-if="trackingError(w)" role="alert" class="notice">{{ trackingError(w) }}</p>
      <p v-else-if="t.stage === 'cancelled'" class="notice">
        已停止此申請的跟進提醒。如需重辦，請將階段改為「準備資料」。
      </p>
    </div>
  </details>
</template>
<style scoped>
.tracker {
  padding: 14px 18px;
  margin: 0 0 12px;
  scroll-margin-top: 70px;
}
summary {
  cursor: pointer;
  font-weight: 650;
  list-style: none;
}
small {
  display: block;
  color: var(--muted);
  font-weight: 400;
}
details[open] summary svg:last-child {
  transform: rotate(180deg);
}
input,
select {
  width: 100%;
  min-width: 0;
}
.detail-fields {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
}
</style>
