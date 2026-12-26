<script setup>
// 提供 Safari 加入主畫面的步驟。複製的是網站入口，現有工作資料不會隨網址帶走。
import { ref } from 'vue'
import { Share, SquarePlus } from '@lucide/vue'

const props = defineProps({ homeUrl: { type: String, required: true } })

const copyStatus = ref('')
async function copyHome() {
  try {
    await navigator.clipboard.writeText(props.homeUrl)
    copyStatus.value = '已複製，請貼到 Safari 網址列。'
  } catch {
    copyStatus.value = '請長按下方網址，手動複製。'
  }
}
</script>

<template>
  <section class="stack">
    <p class="notice">請先完成手上的工作。從主畫面啟動會開啟新工作，現有草稿不會轉移。</p>
    <ol class="list-decimal pl-6 space-y-4">
      <li>用 Safari 開啟 EstateFlow。如在其他 App 內瀏覽，可複製下方網址再貼到 Safari。</li>
      <li>
        點工具列的「分享」<Share class="inline" :size="19" />。若只見「⋯」，請先點它，再選「分享」。
      </li>
      <li>
        向下捲動並選「加入主畫面」<SquarePlus
          class="inline"
          :size="19"
        />。找不到時，請到「編輯動作」加入此選項。
      </li>
      <li>如有「以網頁 App 開啟」，請開啟它。點「加入」，再從主畫面點 EstateFlow 圖示。</li>
    </ol>
    <button class="btn" @click="copyHome">複製網站網址</button>
    <p role="status">{{ copyStatus }}</p>
    <p class="select-all break-all muted">{{ homeUrl }}</p>
  </section>
</template>
