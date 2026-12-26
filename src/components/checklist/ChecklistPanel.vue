<script setup>
// 單項核對清單。搜尋、展開和批量選取留在畫面，正式核對結果由服務狀態保存。
import { contactGuide } from '@/core/admin/contact'
import NameCheck from './NameCheck.vue'
import { computed, nextTick, ref, watch } from 'vue'
import {
  Building2,
  FileText,
  Camera,
  Wrench,
  Handshake,
  CalendarDays,
  ContactRound,
  Mail,
  MailCheck,
  MapPin,
  ReceiptText,
  ChevronDown,
  Check,
  ListChecks,
  Search,
  Undo2,
  X,
} from '@lucide/vue'
import { parties } from '@/modules/shared'
import { canBatch } from '@/core/rules/batch'
import { validDate, billingConfirmed } from '@/core/rules/evaluate'
import { useTransfer } from '@/stores/transfer'
import MeterInput from '@/components/session/MeterInput.vue'
import EmailCheck from '@/components/verification/EmailCheck.vue'

defineEmits(['message', 'people'])
const store = useTransfer()
const icons = {
  account: Building2,
  self: FileText,
  agent: Handshake,
  online: FileText,
  lease: FileText,
  connected: Camera,
  connect: Wrench,
  joint: Handshake,
  removed: Wrench,
  closed: FileText,
  date: CalendarDays,
  name: ContactRound,
  contact: Mail,
  verification: MailCheck,
  address: MapPin,
  billing: ReceiptText,
}
const labels = {
  missing: '未收到',
  received: '待核對',
  notified: '已通知',
  error: '資料有誤',
  resubmit: '待補交',
  checked: '已核對',
  pending: '未驗證',
  later: '待驗證',
}
const opened = ref('')
const filter = ref('all')
const query = ref('')
const batching = ref(false)
const selected = ref([])
watch(() => store.work.applicant, stopBatch)
const filtered = computed(() => {
  const term = query.value.trim().toLowerCase()
  return store.result.rows.filter(
    (row) =>
      (filter.value === 'all' || !row.complete) &&
      [row.zh, row.en, parties[row.provider]?.zh].some((value) =>
        value?.toLowerCase().includes(term),
      ),
  )
})
function stopBatch() {
  batching.value = false
  selected.value = []
}
function selectFilter(id) {
  stopBatch()
  filter.value = id
  opened.value = ''
}
function search(text) {
  query.value = text
  selectFilter(filter.value)
}
function reset() {
  query.value = ''
  selectFilter('all')
}
function startBatch() {
  opened.value = ''
  batching.value = true
}
function toggle(id) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((key) => key !== id)
    : [...selected.value, id]
}
function confirmBatch() {
  store.checkMany(selected.value)
  stopBatch()
}
async function expand(id) {
  reset()
  opened.value = id
  await nextTick()
  const button = document.getElementById('row-' + id)
  button?.focus({ preventScroll: true })
  button?.scrollIntoView({ block: 'start' })
}
function change(row, status) {
  store.setStatus(row.id, status)
  if (status === 'checked' && opened.value === row.id) opened.value = ''
}
function quick(row) {
  if (
    row.id === 'verification' ||
    row.reason ||
    (!row.complete && ['date', 'name', 'billing', 'agent', 'self'].includes(row.id))
  ) {
    expand(row.id)
    return
  }
  change(row, row.complete ? 'received' : 'checked')
}
defineExpose({ reset, expand })
</script>
<template>
  <section class="panel checklist">
    <div class="list-head">
      <h2><ListChecks :size="22" />核對清單</h2>
      <div class="filters" role="group" aria-label="篩選清單">
        <button
          v-for="(text, id) in { all: '全部', todo: '待處理' }"
          :key="id"
          :aria-pressed="filter === id"
          @click="selectFilter(id)"
        >
          {{ text }}
        </button>
      </div>
    </div>
    <div class="tools">
      <div class="search">
        <Search :size="17" />
        <input
          type="search"
          aria-label="搜尋清單"
          placeholder="搜尋項目或提供者"
          autocomplete="off"
          :value="query"
          @input="search($event.target.value)"
        />
        <button v-if="query" class="icon-btn" aria-label="清除搜尋" @click="search('')">
          <X :size="16" />
        </button>
      </div>
      <button
        v-if="!batching"
        class="text-link"
        :disabled="!filtered.some(canBatch)"
        @click="startBatch"
      >
        批量核對
      </button>
      <button v-else class="text-link" @click="stopBatch">取消</button>
      <button
        v-if="!batching"
        class="icon-btn"
        aria-label="撤銷上次核對操作"
        title="撤銷上次核對操作"
        :disabled="!store.canUndo"
        @click="store.undo"
      >
        <Undo2 :size="19" />
      </button>
    </div>
    <div v-if="batching" class="batch">
      <p class="muted">只選已收齊並核實的一般項目，其他項目須逐項確認。</p>
      <button class="btn" :disabled="!selected.length" @click="confirmBatch">
        確認核對 {{ selected.length }} 項
      </button>
    </div>
    <p v-if="!filtered.length && query" class="p-6 text-center muted">找不到相符項目</p>
    <p v-else-if="!filtered.length" class="p-6 text-center muted">
      {{ store.result.ready ? '清單已核對，可準備交接。' : store.result.next }}
    </p>
    <template v-if="batching">
      <button
        class="batch-row"
        v-for="row in filtered.filter(canBatch)"
        :key="row.id"
        :aria-label="'選取' + row.zh"
        :aria-pressed="selected.includes(row.id)"
        @click="toggle(row.id)"
      >
        <span
          >{{ row.zh
          }}<small class="provider block"
            >{{ parties[row.provider]?.zh }} · {{ labels[row.status] }}</small
          ></span
        >
        <Check v-if="selected.includes(row.id)" :size="20" />
      </button>
    </template>
    <article
      v-else
      v-for="row in filtered"
      :key="row.id"
      class="item"
      :class="{ expanded: opened === row.id }"
    >
      <div class="row">
        <button
          class="row-main"
          :id="'row-' + row.id"
          :aria-expanded="opened === row.id"
          :aria-controls="opened === row.id ? 'detail-' + row.id : undefined"
          @click="opened = opened === row.id ? '' : row.id"
        >
          <span class="tile"><component :is="icons[row.id] || FileText" :size="19" /></span>
          <span class="row-copy">
            <strong>{{ row.zh }}{{ row.required ? '' : '（選填）' }}</strong>
            <span class="provider"
              >{{ row.id === 'verification' ? '控制者' : '提供者' }} ·
              {{ parties[row.provider]?.zh || '未確認'
              }}<span v-if="row.id === 'date' && store.work.date">
                · {{ store.work.date }}</span
              ></span
            >
          </span>
          <span class="badge" :class="row.status">{{ labels[row.status] }}</span>
          <ChevronDown class="chevron" :size="17" />
        </button>
        <button
          class="quick"
          :aria-label="
            (row.complete ? (row.id === 'verification' ? '更改' : '撤銷核對') : '核對') + row.zh
          "
          @click="quick(row)"
        >
          <span :class="{ done: row.complete }"
            ><Check v-if="row.complete" :size="15" :stroke-width="3"
          /></span>
        </button>
      </div>
      <div v-if="opened === row.id" :id="'detail-' + row.id" class="detail stack">
        <p>{{ row.hint }}</p>
        <p v-if="row.id === 'contact'" class="notice">{{ contactGuide(store.work) }}</p>
        <NameCheck
          @mismatch="store.followUp(row.id, 'resubmit', '姓名不符')"
          v-if="row.id === 'name'"
          :key="store.work.applicant + row.provider"
        />
        <MeterInput
          v-if="row.id === (store.movingOut ? 'reading' : 'account')"
          :service="store.work.service"
        />
        <EmailCheck v-if="row.id === 'verification'" @message="$emit('message', $event)" />
        <template v-else>
          <div class="detail-fields">
            <label
              >資料提供者
              <select
                :value="row.provider"
                @change="store.changeProvider(row, $event.target.value)"
              >
                <option v-for="(party, id) in parties" :key="id" :value="id">{{ party.zh }}</option>
              </select>
            </label>
            <label v-if="row.id === 'date'"
              >{{ row.zh }}
              <input
                type="date"
                autocomplete="off"
                :value="store.work.date"
                @input="store.changeDate($event.target.value)"
              />
            </label>
            <button v-else class="text-link" @click="$emit('people')">
              資料當事人 · {{ parties[row.subject]?.zh || '確認申請人' }}
            </button>
          </div>
          <div v-if="row.id === 'billing'" class="detail-fields">
            <label v-for="(opts, key) in store.config.billing" :key="key"
              >{{ key }}
              <select
                :value="store.work.bill[key] || ''"
                @change="store.setBill(key, $event.target.value)"
              >
                <option value="">待客戶確認</option>
                <option v-for="opt in opts" :key="opt">{{ opt }}</option>
              </select>
            </label>
          </div>
          <div class="detail-fields" v-if="!row.complete">
            <label
              >跟進狀態
              <select
                :value="row.status"
                @change="
                  store.followUp(
                    row.id,
                    $event.target.value,
                    ['error', 'resubmit'].includes($event.target.value)
                      ? row.reason || '資料不完整'
                      : '',
                  )
                "
              >
                <option
                  v-for="id in ['missing', 'notified', 'received', 'error', 'resubmit']"
                  :key="id"
                  :value="id"
                >
                  {{ labels[id] }}
                </option>
              </select>
            </label>
            <label v-if="row.reason"
              >補交原因
              <select
                :value="row.reason"
                @change="store.followUp(row.id, row.status, $event.target.value)"
              >
                <option
                  v-for="reason in [
                    '資料不完整',
                    '姓名不符',
                    '英文拼寫不同',
                    '相片模糊',
                    '文件已過期',
                    '日期有誤',
                    '資料不一致',
                  ]"
                  :key="reason"
                >
                  {{ reason }}
                </option>
              </select>
            </label>
          </div>
          <p v-if="row.reason" class="notice">
            請先追問補交。收到更正資料後按「已收到待核對」，再逐項核實。
          </p>
          <div class="choices" role="group" :aria-label="row.zh + '核對狀態'">
            <button :aria-pressed="row.status === 'missing'" @click="change(row, 'missing')">
              未收到
            </button>
            <button :aria-pressed="row.status === 'received'" @click="change(row, 'received')">
              已收到待核對
            </button>
            <button
              :aria-pressed="row.complete"
              :disabled="
                (row.id === 'date' && !validDate(store.work.date)) ||
                (row.id === 'billing' && !billingConfirmed(store.work)) ||
                Boolean(row.reason) ||
                (row.id === 'name' && !['received', 'checked'].includes(row.status))
              "
              @click="change(row, 'checked')"
            >
              {{ row.id === 'name' ? '姓名相符' : row.id === 'billing' ? '客戶已確認' : '已核對' }}
            </button>
          </div>
        </template>
      </div>
    </article>
  </section>
</template>
