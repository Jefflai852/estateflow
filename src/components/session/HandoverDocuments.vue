<script setup>
// 按入住或遷出切換文件清單。Android 使用原生列印插件，網頁使用瀏覽器列印。
import { computed, ref } from 'vue'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { Printer } from '@lucide/vue'
import { useTransfer } from '@/stores/transfer'
import HandoverSummary from './HandoverSummary.vue'
const store = useTransfer()
const docs = computed(() =>
  store.movingOut
    ? [
        '退租或交還確認書',
        '交還鎖匙紀錄',
        '物業狀況及相片紀錄',
        '按金結算紀錄',
        '最後賬單及退款通知',
      ]
    : ['已簽租約', '印花證明書', '按金及上期收據', '交收鎖匙紀錄', '物業狀況及相片紀錄'],
)
const status = ['待跟進', '已收到', '已核對', '待補交', '不適用']
const pending = computed(
  () => docs.value.filter((k) => !['已核對', '不適用'].includes(store.bundle.documents[k])).length,
)
const printError = ref('')
const printer = registerPlugin('HandoverPrint')
async function printReport() {
  printError.value = ''
  try {
    if (Capacitor.getPlatform() === 'android') await printer.print()
    else window.print()
  } catch {
    printError.value = '未能開啟列印服務，請確認裝置支援列印。'
  }
}
</script>
<template>
  <section class="panel stack p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2>交接文件 · {{ pending }} 項待處理</h2>
      <button class="btn secondary" @click="printReport"><Printer :size="17" />列印交接摘要</button>
    </div>
    <p class="muted">
      只記錄文件狀態，不收集檔案。請確認該項毋須辦理才選「不適用」。文件進度獨立於服務申請。
    </p>
    <div class="documents">
      <label v-for="name in docs" :key="name"
        >{{ name
        }}<select
          :value="store.bundle.documents[name] || status[0]"
          @change="store.bundle.documents[name] = $event.target.value"
        >
          <option v-for="v in status" :key="v">{{ v }}</option>
        </select></label
      >
    </div>
    <p class="muted">
      列印包括本次{{
        store.movingOut ? '遷出' : '入住'
      }}的文件、已選服務及欠項，不含費用、相片、姓名或草稿。
    </p>
    <details>
      <summary class="text-link cursor-pointer">預覽交接摘要</summary>
      <div class="panel p-3 mt-2"><HandoverSummary :docs="docs" :pending="pending" /></div>
    </details>
    <p v-if="printError" role="alert">{{ printError }}</p>
  </section>
  <Teleport to="body">
    <HandoverSummary id="handover-report" :docs="docs" :pending="pending" />
  </Teleport>
</template>
<style scoped>
.documents {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
  gap: 0.8rem;
}
</style>
<style>
#handover-report {
  display: none;
}
@media print {
  body:has(#handover-report) > *:not(#handover-report) {
    display: none !important;
  }
  html:has(#handover-report),
  body:has(#handover-report) {
    background: white !important;
    color: black !important;
    padding: 0 !important;
    margin: 0 !important;
  }
  #handover-report {
    display: block;
    font: 11pt/1.6 sans-serif;
  }
}
</style>
