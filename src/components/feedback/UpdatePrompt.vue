<script setup>
// 更新網頁會清空記憶體內的工作。已有工作時延後重新載入，讓使用者先完成交接。
import { ref } from 'vue'
import { useRegisterSW } from 'virtual:pwa-register/vue'
import { useTransfer } from '@/stores/transfer'

const store = useTransfer()
const activated = ref(false)
const { needRefresh, updateServiceWorker } = useRegisterSW({
  onNeedReload() {
    if (!store.started) window.location.reload()
    else activated.value = true
  },
  onRegisteredSW(_, registration) {
    if (registration)
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && navigator.onLine) registration.update().catch(() => {})
      })
  },
})
const postponed = ref(false)
function update() {
  if (store.started) return
  if (activated.value) window.location.reload()
  else updateServiceWorker(true)
}
</script>
<template>
  <div
    v-if="needRefresh && (!postponed || !store.started)"
    class="notice update mt-3"
    role="status"
  >
    <template v-if="store.started">
      <p>有新版本。請先完成交接並結束工作，再更新以免遺失資料。</p>
      <button @click="postponed = true">稍後更新</button>
    </template>
    <template v-else>
      <p>EstateFlow 有新版本可用。</p>
      <button @click="update">立即更新</button>
    </template>
  </div>
</template>
