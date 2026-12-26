<script setup>
// 只收集取消或確認的決定。實際清空所有服務及租務工具由導航的 end() 呼叫 store.reset()。
const emit = defineEmits(['cancel', 'confirm'])
</script>

<template>
  <p>
    收集資料、租務行政及提醒、簽約費用、交接文件狀態、釐印費資料、所有服務的核對狀態、相關人士和訊息草稿將全部清除，無法復原。已分享至
    WhatsApp 的內容不受影響。
  </p>
  <div class="actions">
    <button class="btn secondary" @click="emit('cancel')">取消</button
    ><button class="btn danger" @click="emit('confirm')">確認結束工作</button>
  </div>
</template>
