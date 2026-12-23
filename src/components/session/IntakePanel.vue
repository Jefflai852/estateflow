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
import BillScan from './BillScan.vue'
const store = useTransfer()
const props = defineProps({ scan: Boolean })
const scanOpen = ref(props.scan)
const manual = ref({})
const groups = [
  ['申請人', ['zh', 'en', 'phone', 'email']],
  ['物業及生效日', ['address', 'date']],
  ['服務資料', ['account', 'reading', 'billing']],
]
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
const work = store.work
const saved = computed(() =>
  Object.entries({ ...work.records, date: work.date, reading: work.reading }).filter(([, v]) => v),
)
const hasManual = computed(() => Object.values(manual.value).some((v) => v.trim()))
const selected = computed(() => rows.value.filter((r) => r.selected))
const errors = computed(() => {
  const issues = rowErrors(rows.value)
  if (store.pathInfo?.noMeter)
    for (const row of selected.value)
      if (row.key === 'reading') issues.set(row, '首次供水未裝錶，請取消勾選讀數。')
  return issues
})
const eligible = computed(() =>
  Object.entries(store.available).filter(
    ([id]) =>
      id !== work.service &&
      work.applicant &&
      store.sessionFor(id).work.applicant === work.applicant &&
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
  rows.value.push(...parseReplies(input.value, items.value))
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
  store.sessionFor(work.service).receive(values)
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
    <div v-if="saved.length" class="stack">
      <strong>已收集 · 點選可修改或共用</strong>
      <button
        v-for="[key, value] in saved"
        :key="key"
        class="text-link break-all"
        @click="add(key, value)"
      >
        {{ fields[key] }} · {{ value }}
      </button>
    </div>
    <template v-if="!scan">
      <details class="panel p-3">
        <summary class="text-link">直接填寫資料表</summary>
        <fieldset
          v-for="[title, keys] in groups"
          :key="title"
          class="grid gap-3 sm:grid-cols-2 my-3"
        >
          <legend class="font-bold mb-2">{{ title }}</legend>
          <template v-for="key in keys" :key="key">
            <label v-if="key !== 'reading' || !store.pathInfo?.noMeter"
              >{{ fields[key] }}{{ key === 'reading' ? '（選填）' : '' }}
              <input
                v-model="manual[key]"
                :type="key === 'date' ? 'date' : 'text'"
                :inputmode="
                  key === 'phone'
                    ? 'tel'
                    : key === 'email'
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
          <option v-for="(label, key) in fields" :key="key" :value="key">{{ label }}</option>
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
        <p>同步至同一申請人的服務（只共用姓名、電話、電郵、地址及日期）</p>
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
