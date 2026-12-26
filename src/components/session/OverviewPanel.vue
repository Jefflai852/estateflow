<script setup>
// 交接總覽把共用資料、個別服務和待辦放在一起。批量套用前先檢查是否會覆蓋已填內容。
import HandoverDocuments from './HandoverDocuments.vue'
import { computed, ref } from 'vue'
import ProfileEditor from './ProfileEditor.vue'
import QuickForm from './QuickForm.vue'
import { ChevronRight } from '@lucide/vue'
import { useTransfer } from '@/stores/transfer'
import { services } from '@/modules/services'
import { parties } from '@/modules/shared'
import { validDate } from '@/core/rules/evaluate'
defineProps({ guided: Boolean })
const emit = defineEmits(['open'])
const store = useTransfer()
const b = store.bundle
const property = ref('')
const applicant = ref(''),
  date = ref(''),
  feedback = ref('')
const sum = (key) => b.entries.reduce((count, e) => count + e.result[key], 0)
const groups = computed(() => {
  const map = new Map()
  for (const row of b.tasks) {
    const name = parties[row.provider]?.zh || '待指定'
    if (!map.has(name)) map.set(name, [])
    map.get(name).push(row)
  }
  return Array.from(map)
})
function apply() {
  if (
    b.entries.some(
      ({ work }) =>
        (applicant.value &&
          (applicant.value !== work.applicant || work.person) &&
          (work.applicant ||
            work.date ||
            work.reading ||
            Object.values(work.items).some((i) => i.status !== 'missing'))) ||
        (property.value.trim() &&
          work.records.address &&
          work.records.address !== property.value.trim()) ||
        (date.value && work.date && work.date !== date.value),
    ) &&
    !window.confirm('套用會覆蓋已有設定。更改申請人會清除相關核對資料。繼續？')
  )
    return
  b.apply(applicant.value, date.value, property.value)
  property.value = ''
  applicant.value = ''
  date.value = ''
  feedback.value = '已套用，請進入各服務逐項核對。'
}
</script>
<template>
  <div class="overview stack">
    <section class="panel stack">
      <div class="flex justify-between items-center">
        <h1>{{ store.movingOut ? '遷出' : '入住' }}交接總覽</h1>
        <strong>{{ sum('count') }} / {{ sum('total') }} 項</strong>
      </div>
      <progress aria-label="整體進度" :max="sum('total') || 1" :value="sum('count')"></progress>
      <p class="muted">
        {{ store.movingOut ? '只使用原登記人的資料。' : '只使用新住戶的資料。'
        }}{{
          guided
            ? '如需更改服務，請返回「選服務」。'
            : '勾選同一物業的服務，電力只選一項。取消勾選會保留本次工作進度。'
        }}
      </p>
      <div class="cards">
        <div
          class="service"
          v-show="!guided || b.ids.includes(id)"
          v-for="(s, id) in store.available"
          :key="id"
        >
          <label class="check"
            ><input
              type="checkbox"
              :disabled="guided"
              :checked="b.ids.includes(id)"
              @change="b.toggle(id)"
            />{{ s.title }}</label
          >
          <template v-if="b.ids.includes(id)">
            <template
              v-for="{ work, result } in b.entries.filter((e) => e.work.service === id)"
              :key="work.service"
            >
              <p>
                {{
                  work.person
                    ? b.aliasFor(work.person)
                    : parties[work.applicant]?.zh || '申請人未定'
                }}
                · {{ work.date || '日期未定' }}
              </p>
              <p class="muted">{{ result.ready ? '準備完成' : result.next }}</p>
              <button class="text-link" @click="emit('open', id)">
                進入核對（{{ result.count }}/{{ result.total }}）<ChevronRight :size="16" />
              </button>
            </template>
          </template>
        </div>
      </div>
    </section>
    <template v-if="b.ids.length">
      <section class="panel stack admin-form">
        <h2>共用資料</h2>
        <label
          >共用物業地址<input
            v-model="property"
            maxlength="200"
            autocomplete="off"
            :placeholder="b.address || '填一次，套用至所選服務'"
        /></label>
        <p v-if="b.address" class="muted break-all">上次套用 · {{ b.address }}</p>
        <div class="cards">
          <label
            >共用申請人<select v-model="applicant">
              <option value="">保留個別設定</option>
              <option value="p1">租客</option>
              <option value="p2">業主</option>
            </select></label
          >
          <label>共用生效日期<input type="date" v-model="date" /></label>
          <button
            class="btn secondary self-end"
            :disabled="
              (!date && !applicant && !property.trim()) || (Boolean(date) && !validDate(date))
            "
            @click="apply"
          >
            套用至已選服務
          </button>
        </div>
        <p role="status" class="muted">
          {{ feedback || '可在各服務另行修改。更改申請人後須重新核對相關資料。' }}
        </p>
      </section>
      <section class="panel admin-form"><ProfileEditor /></section>
      <QuickForm />
      <section class="panel stack">
        <h2>{{ b.ready ? '全部準備完成，可交接行政人員' : '按提供者跟進' }}</h2>
        <p v-if="!b.ready && !groups.length">請返回各服務處理未完成的設定。</p>
        <div v-for="[name, rows] of groups" :key="name">
          <strong>{{ name }} · {{ rows.length }} 項</strong>
          <button
            class="jump"
            v-for="row in rows"
            :key="row.key"
            @click="emit('open', row.service, row.id)"
          >
            {{ services[row.service].label }} · {{ row.zh }}
            {{ row.reason || (row.status === 'notified' ? '已通知' : '')
            }}<ChevronRight class="ml-auto" :size="16" />
          </button>
        </div>
      </section>
    </template>
    <HandoverDocuments />
  </div>
</template>
<style scoped>
progress {
  width: 100%;
}
.overview {
  max-width: 960px;
  margin: 1rem auto;
}
.panel,
.service {
  padding: 1rem;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
  gap: 0.75rem;
}
.service {
  border: 1px solid var(--line);
  border-radius: 14px;
  font-size: 0.9rem;
}
.service:has(:checked) {
  border-color: var(--teal);
}
.service p {
  margin: 0.5rem 0;
}
h1 {
  font-size: 1.3rem;
  font-weight: 700;
}
</style>
