<script setup>
import { computed, nextTick, ref } from 'vue'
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
} from '@lucide/vue'
import { parties } from '@/modules/hke/transfer'
import { validDate } from '@/core/rules/evaluate'
import { useTransfer } from '@/stores/transfer'
import EmailCheck from '@/components/verification/EmailCheck.vue'

defineEmits(['message', 'people'])
const store = useTransfer()
const icons = {
  account: Building2,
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
  checked: '已核對',
  pending: '未驗證',
  later: '待驗證',
}
const opened = ref('')
const filter = ref('all')
const filtered = computed(() =>
  store.result.rows.filter((row) => filter.value === 'all' || !row.complete),
)
function selectFilter(id) {
  filter.value = id
  opened.value = ''
}
function reset() {
  opened.value = ''
  filter.value = 'all'
}
async function expand(id) {
  filter.value = 'all'
  opened.value = id
  await nextTick()
  const button = document.getElementById('row-' + id)
  button?.focus({ preventScroll: true })
  button?.scrollIntoView({ block: 'start' })
}
function change(row, status) {
  const item = store.work.items[row.id]
  if (row.id === 'contact' && item.status !== status && status !== 'checked')
    store.resetVerification()
  item.status = status
  if (row.id === 'date' && status === 'missing') store.work.date = ''
  if (status === 'checked' && opened.value === row.id) opened.value = ''
}
function quick(row) {
  if (
    row.id === 'verification' ||
    (!row.complete && ['date', 'name', 'billing'].includes(row.id))
  ) {
    expand(row.id)
    return
  }
  change(row, row.complete ? 'received' : 'checked')
}
function updateProvider(row, event) {
  store.work.items[row.id].provider = event.target.value
  if (row.complete) change(row, 'received')
  else if (row.id === 'contact') store.resetVerification()
}
function updateDate(value) {
  store.work.date = value
  store.work.items.date.status = value ? 'received' : 'missing'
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
    <p v-if="!filtered.length" class="p-6 text-center muted">
      {{ store.result.ready ? '清單已核對，可準備交接。' : store.result.next }}
    </p>
    <article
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
          <span class="tile"><component :is="icons[row.id]" :size="19" /></span>
          <span class="row-copy">
            <strong>{{ row.zh }}</strong>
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
        <EmailCheck v-if="row.id === 'verification'" @message="$emit('message', $event)" />
        <template v-else>
          <div class="detail-fields">
            <label
              >資料提供者
              <select :value="row.provider" @change="updateProvider(row, $event)">
                <option v-for="(party, id) in parties" :key="id" :value="id">{{ party.zh }}</option>
              </select>
            </label>
            <label v-if="row.id === 'date'"
              >{{ row.zh }}
              <input
                type="date"
                autocomplete="off"
                :value="store.work.date"
                @input="updateDate($event.target.value)"
              />
            </label>
            <button v-else class="text-link" @click="$emit('people')">
              資料當事人 · {{ parties[row.subject]?.zh || '確認申請人' }}
            </button>
          </div>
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
                (row.id === 'name' && row.status === 'missing')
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
