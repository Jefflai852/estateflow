<script setup>
import { computed, ref } from 'vue'
import { useTransfer } from '@/stores/transfer'
import {
  fields,
  shared,
  normalize,
  rowErrors,
  parseReplies,
  splitAddress,
} from '@/core/admin/intake'
import { contactGuide } from '@/core/admin/contact'
import FieldCopies from './FieldCopies.vue'
import BillScan from './BillScan.vue'
const store = useTransfer()
const props = defineProps({ scan: Boolean })
const scanOpen = ref(props.scan)
const manual = ref({})
const session = store.sessionFor(store.work.service)
const work = computed(() => session.work)
const water = work.value.service === 'water'
const agent = work.value.service === 'clp' && work.value.path === 'agent'
const hke = work.value.service === 'hke'
const gas = work.value.service === 'gas'
const groups = computed(() => [
  ['申請人', water ? ['title', 'surname', 'given', 'zh'] : [...(hke ? ['title'] : []), 'zh', 'en']],
  ['聯絡資料', ['phone', 'applicationPhone', ...(hke ? ['homePhone'] : []), 'email', 'postal']],
  ...(agent || hke || gas
    ? [['授權代辦時另填', agent ? ['agentEmail', 'agentPhone'] : ['agentPhone']]]
    : []),
  ['物業及生效日', ['address', 'date']],
  [
    '服務資料',
    [
      'account',
      ...(store.pathInfo?.noMeter
        ? []
        : water
          ? [
              'meter',
              'reading',
              ...(manual.value.reading || work.value.reading || manual.value.readOn
                ? ['readOn']
                : []),
            ]
          : ['reading']),
      'billing',
      ...(water ? ['billEmail'] : []),
    ],
  ],
])
const labels = {
  ...fields,
  ...(water
    ? {
        address: '用水樓宇地址',
        date: '承接用水帳戶的生效日期',
        reading: '自行報讀水錶度數',
        billing: '接收帳單方式',
        applicationPhone: '聯絡電話號碼',
      }
    : {}),
  ...(gas || work.value.service === 'gasOut' ? { applicationPhone: '登記人電話號碼' } : {}),
  ...(hke || agent
    ? { applicationPhone: '客戶手提電話', agentPhone: hke ? '授權代表手提電話' : '代理手提電話' }
    : {}),
}
const choices = computed(() => {
  const keys = new Set([
    ...groups.value.flatMap(([, items]) => items),
    ...(water && !store.pathInfo?.noMeter ? ['readOn'] : []),
    'en',
    'note',
    'time',
    'visitPreference',
    'block',
    'estate',
    'floor',
    'unit',
  ])
  return Object.fromEntries([...keys].map((key) => [key, labels[key]]))
})
function previewManual() {
  for (const [key, value] of Object.entries(manual.value)) if (value.trim()) add(key, value.trim())
  manual.value = {}
}

let pasted = ''
const source = ref('single'),
  input = ref(''),
  rows = ref([]),
  status = ref(''),
  targets = ref([])
const draft = computed(() =>
  source.value === 'single' ? store : source.value === 'bundle' ? store.bundle : null,
)
const items = computed(() => draft.value?.draft?.form?.items || [])
const hasManual = computed(() => Object.values(manual.value).some((v) => v.trim()))
const selected = computed(() => rows.value.filter((r) => r.selected))
const errors = computed(() => {
  const issues = rowErrors(rows.value, work.value)
  for (const row of selected.value)
    if (!Object.hasOwn(choices.value, row.key))
      issues.set(row, '此欄不適用於目前服務，請改配對或取消勾選。')
  return issues
})
const eligible = computed(() =>
  Object.entries(store.available).filter(
    ([id]) =>
      id !== work.value.service &&
      work.value.applicant &&
      store.sessionFor(id).work.applicant === work.value.applicant &&
      store.sessionFor(id).work.person === work.value.person &&
      store.available[id].utility !== store.config.utility,
  ),
)
function add(key = 'zh', value = '') {
  const row = { key, value, selected: true }
  rows.value.push(row)
  status.value = '已加入預覽，請核實後套用。'
}
function changeSource(event) {
  const next = event.target.value
  if (
    rows.value.length &&
    !window.confirm(
      '更換對照表會清除預覽、手動修改及相片辨識結果。已貼上的原文會放回輸入框。繼續？',
    )
  ) {
    event.target.value = source.value
    return
  }
  input.value = [pasted, input.value].filter(Boolean).join('\n')
  pasted = ''
  source.value = next
  rows.value = []
  targets.value = []
  status.value = ''
}
function preview() {
  pasted = [pasted, input.value].filter(Boolean).join('\n')
  rows.value.push(...parseReplies(input.value, items.value, work.value.service))
  input.value = ''
  status.value = '請逐行確認配對，取消勾選可略過。'
}
function reset() {
  pasted = ''
  rows.value = []
  targets.value = []
  input.value = ''
  status.value = ''
}
function apply() {
  if (hasManual.value || errors.value.size || input.value.trim()) return
  const values = {}
  for (const row of selected.value) {
    const v = normalize(row.key, row.value)
    if (row.key === 'note') {
      values.note = [values.note, row.question ? row.question + '：' + v : v]
        .filter(Boolean)
        .join('；')
    } else values[row.key] = v
  }
  const common = Object.fromEntries(Object.entries(values).filter(([key]) => shared.includes(key)))
  if (
    targets.value.some(
      (id) =>
        rowErrors(
          Object.entries(common).map(([key, value]) => ({ key, value, selected: true })),
          store.sessionFor(id).work,
        ).size,
    )
  ) {
    status.value = '共用資料與另一服務的聯絡人資料衝突，請分開核對。'
    return
  }
  if (targets.value.length && !Object.keys(common).length) {
    status.value = '請選擇可共用的欄位。'
    return
  }
  if (
    !window.confirm(
      '套用至' +
        [store.config.label, ...targets.value.map((id) => store.available[id].label)].join('、') +
        '？同名欄位會被取代，變更項目須重新核對。',
    )
  )
    return
  session.receive(values)
  for (const [id] of eligible.value)
    if (targets.value.includes(id)) store.sessionFor(id).receive(common)
  reset()
  status.value = '已套用，請返回清單核對。'
}
</script>
<template>
  <section class="stack admin-form">
    <p class="notice">
      {{ store.config.title }} ·
      只存於本次工作。請先取得同意，勿貼證件、銀行資料或驗證碼。日期及錶讀數可出現在交接草稿，其餘收集欄位不會自動分享。
    </p>
    <BillScan v-if="scan" @add="add" />
    <FieldCopies :work="work" editable @edit="add" />
    <template v-if="!scan">
      <details class="panel p-3">
        <summary class="text-link">直接填寫資料表</summary>
        <p class="muted mt-2">
          只填已知資料。日常電話可保留 +86 或其他區號，申請電話分開記錄，不會跨服務共用。
        </p>
        <p class="notice mt-2">{{ contactGuide(work) }}</p>
        <p v-if="water" class="muted mt-2">
          英文姓、名按證件分開填，保留原來字形。收取電子帳單仍須核對郵遞地址。
        </p>
        <fieldset
          v-for="[title, keys] in groups"
          :key="title"
          class="grid gap-3 sm:grid-cols-2 my-3"
        >
          <legend class="font-bold mb-2">{{ title }}</legend>
          <template v-for="key in keys" :key="key">
            <label v-if="key !== 'reading' || !store.pathInfo?.noMeter"
              >{{ labels[key] }}{{ key === 'reading' ? '（選填）' : '' }}
              <input
                v-model="manual[key]"
                :type="['date', 'readOn'].includes(key) ? 'date' : 'text'"
                :inputmode="
                  /phone/i.test(key)
                    ? 'tel'
                    : /email/i.test(key)
                      ? 'email'
                      : key === 'reading'
                        ? 'decimal'
                        : 'text'
                "
                :placeholder="work.records[key] || '可稍後補填'"
                maxlength="200"
                autocomplete="off"
                spellcheck="false"
              />
            </label>
          </template>
        </fieldset>
        <button class="btn w-full" :disabled="!hasManual" @click="previewManual">
          加入核對預覽
        </button>
      </details>
      <label
        >編號對照<select :value="source" @change="changeSource">
          <option value="single">本服務追問表</option>
          <option value="bundle">合併追問表</option>
          <option value="none">自行配對</option>
        </select></label
      >
      <p class="muted" v-if="draft?.stale">表格已過時，請重新產生或選「自行配對」。</p>
      <ol v-else-if="items.length" class="list-decimal pl-6">
        <li v-for="item in items" :key="item.question">{{ item.question }}</li>
      </ol>
      <p v-else class="muted">未有對照表，請核實自動建議欄位。</p>
      <p class="muted">日期可填年/月/日或日/月/年，請核對預覽。重複編號須自行選擇。</p>
      <label
        >貼上 WhatsApp 回覆<textarea
          v-model="input"
          rows="4"
          maxlength="6000"
          placeholder="1. 陳大文&#10;2. CHAN TAI MAN&#10;3. 2027年1月15日"
          autocomplete="off"
          spellcheck="false"
        ></textarea>
      </label>
      <div class="flex flex-wrap gap-2">
        <button class="btn secondary" :disabled="!input.trim() || draft?.stale" @click="preview">
          預覽配對
        </button>
        <button class="text-link" @click="add()">手動加一行</button>
      </div>
      <details @toggle="scanOpen = $event.target.open">
        <summary class="text-link">賬單及錶讀數 OCR</summary>
        <BillScan v-if="scanOpen" @add="add" />
      </details>
    </template>
    <template v-if="rows.length">
      <strong>待確認資料 · {{ selected.length }} 項</strong>
      <div v-for="(row, i) in rows" :key="i" class="entry">
        <label class="check"
          ><input type="checkbox" v-model="row.selected" />{{ row.n ? row.n + '. ' : ''
          }}{{ row.question || '套用此項' }}</label
        >
        <p v-if="row.issue" class="warn">{{ row.issue }}</p>
        <select v-model="row.key" :aria-label="'欄位 ' + (i + 1)">
          <option v-for="(label, key) in choices" :key="key" :value="key">{{ label }}</option>
        </select>
        <input
          v-model="row.value"
          :aria-invalid="errors.has(row)"
          :aria-describedby="errors.has(row) ? 'issue-' + i : undefined"
          maxlength="200"
          autocomplete="off"
          spellcheck="false"
          :aria-label="'資料 ' + (i + 1)"
        />
        <p v-if="errors.has(row)" :id="'issue-' + i" class="warn">{{ errors.get(row) }}</p>
        <button
          v-if="row.key === 'address' && splitAddress(row.value)"
          class="text-link"
          @click="Object.entries(splitAddress(row.value)).forEach(([k, v]) => v && add(k, v))"
        >
          拆分屋苑、座、樓、室
        </button>
      </div>
      <template v-if="eligible.length">
        <p>同步至同一申請人的服務（只共用中英文全名、日常電話、聯絡電郵、物業地址及生效日期）</p>
        <label v-for="[id, service] in eligible" :key="id" class="check"
          ><input v-model="targets" type="checkbox" :value="id" />{{ service.label }}</label
        >
      </template>
      <p v-else class="muted">在交接總覽為各服務設定相同申請人後，可共用聯絡資料、地址及日期。</p>
      <p v-if="hasManual" class="notice">請先將直接填寫的內容加入核對預覽。</p>
      <p v-else-if="input.trim()" class="notice">
        仍有未配對的文字，請先按「預覽配對」或清除輸入。
      </p>
      <p v-else-if="errors.size" class="notice" role="alert">
        請先修正 {{ errors.size }} 項資料，或取消勾選。
      </p>
      <button
        class="btn"
        :disabled="hasManual || !selected.length || errors.size > 0 || !!input.trim()"
        @click="apply"
      >
        確認套用
      </button>
      <button class="text-link" @click="reset">清空預覽</button>
    </template>
    <p role="status">{{ status }}</p>
  </section>
</template>
<style scoped>
.entry {
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  border-top: 1px solid var(--line);
  padding-top: 10px;
}
.warn {
  grid-column: 1/-1;
  font-size: 14px;
  border-left: 3px solid #cb8416;
  padding-left: 8px;
}
.entry [aria-invalid='true'] {
  border: 2px solid #cb8416;
}
.entry label,
.entry button {
  grid-column: 1/-1;
}
</style>
