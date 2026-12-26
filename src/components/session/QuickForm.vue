<script setup>
// 每列綁定自己的服務，操作時用 work.service 找到對應狀態，避免改到目前開啟的另一張清單。
import { useTransfer } from '@/stores/transfer'
import { services } from '@/modules/services'
import FieldCopies from './FieldCopies.vue'
import MeterInput from './MeterInput.vue'
const store = useTransfer()
function person(work, input) {
  if (
    (work.applicant ||
      work.date ||
      work.reading ||
      Object.values(work.items).some((i) => i.status !== 'missing')) &&
    !window.confirm('更改申請人會重設相關核對資料，繼續？')
  ) {
    input.value = work.person || work.applicant
    return
  }
  store.assign(work.service, input.value)
}
function route(work, input) {
  if (
    (work.path || (work.reading && services[work.service].paths[input.value]?.noMeter)) &&
    !window.confirm('變更情況會重設相關核對、申請電話、進度、預約、賬單及讀數，繼續？')
  ) {
    input.value = work.path
    return
  }
  store.choose(input.value, work.service)
}
</script>
<template>
  <section class="panel stack p-4">
    <h2>快速填寫</h2>
    <p class="muted">
      每行可獨立修改。讀數只供行政交接參考，可全部留空。機構要求的抄錶或相片仍按官方指示處理。
    </p>
    <table>
      <thead>
        <tr>
          <th>服務</th>
          <th>{{ store.movingOut ? '原登記人' : '申請人' }}</th>
          <th>生效日期</th>
          <th>申請情況</th>
          <th>參考讀數</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="{ work } in store.bundle.entries" :key="work.service">
          <tr>
            <th scope="row">{{ services[work.service].label }}</th>
            <td>
              <label
                ><span>{{ store.movingOut ? '原登記人' : '申請人' }}</span>
                <select
                  :value="work.person || work.applicant"
                  @change="person(work, $event.target)"
                >
                  <option value="">未確認</option>
                  <option value="p1">租客</option>
                  <option value="p2">業主</option>
                  <option v-for="p in store.bundle.people" :key="p.id" :value="p.id">
                    {{ p.alias }} · {{ p.role === 'p1' ? '租客' : '業主' }}
                  </option>
                </select></label
              >
            </td>
            <td>
              <label
                ><span>生效日期</span
                ><input
                  type="date"
                  :value="work.date"
                  @change="store.sessionFor(work.service).changeDate($event.target.value)"
              /></label>
            </td>
            <td>
              <label v-if="services[work.service].paths"
                ><span>申請情況</span
                ><select :value="work.path" @change="route(work, $event.target)">
                  <option value="">待確認</option>
                  <option
                    v-for="(path, key) in services[work.service].paths"
                    :key="key"
                    :value="key"
                  >
                    {{ path.label }}
                  </option>
                </select></label
              ><span v-else>一般轉名</span>
            </td>
            <td><MeterInput :service="work.service" /></td>
          </tr>
          <tr>
            <td colspan="5">
              <details>
                <summary>賬單及跟進狀態</summary>
                <FieldCopies :work="work" />
                <div class="fields">
                  <label v-for="(choices, key) in services[work.service].billing" :key="key"
                    >{{ key
                    }}<select
                      :value="work.bill[key] || ''"
                      @change="store.sessionFor(work.service).setBill(key, $event.target.value)"
                    >
                      <option value="">待確認</option>
                      <option v-for="choice in choices" :key="choice">{{ choice }}</option>
                    </select></label
                  >
                  <label
                    v-for="row in store.bundle.tasks.filter(
                      (r) => r.service === work.service && r.id !== 'verification' && !r.reason,
                    )"
                    :key="row.key"
                    >{{ row.zh
                    }}<select
                      :value="row.status"
                      @change="
                        store.sessionFor(work.service).followUp(row.id, $event.target.value, '')
                      "
                    >
                      <option value="missing">未收到</option>
                      <option value="notified">已通知</option>
                      <option value="received">待核對</option>
                    </select></label
                  >
                </div>
                <p class="muted">請進入服務清單完成核對、處理錯誤或記錄補交原因。</p>
              </details>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </section>
</template>
<style scoped>
table {
  table-layout: fixed;
  width: 100%;
  text-align: left;
}
th:first-child {
  width: 9%;
}
th:nth-child(2) {
  width: 15%;
}
td,
th {
  padding: 0.45rem;
  vertical-align: bottom;
}
summary {
  cursor: pointer;
  font-weight: 600;
  padding: 0.5rem 0;
}
details {
  border-bottom: 1px solid var(--line);
}
.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: 0.75rem;
  padding: 0.5rem 0;
}
@media (min-width: 801px) {
  td label > span {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
}
@media (max-width: 800px) {
  thead {
    display: none;
  }
  table,
  tbody,
  tr,
  td,
  th {
    display: block;
  }
  th:first-child {
    width: auto;
  }
  td,
  th {
    padding: 0.35rem 0;
  }
}
</style>
