<script setup>
// 依目前服務及辦理途徑顯示官方資源。網址及適用情況由 modules 內的機構設定提供。
import { useTransfer } from '@/stores/transfer'
const store = useTransfer()
import { ArrowUpRight, FileText, BookOpen, Phone, SquarePen } from '@lucide/vue'
import { official } from '@/modules/hke/transfer'
</script>
<template>
  <div v-if="store.config.paths" class="stack">
    <p>{{ store.config.description }}</p>
    <a
      v-if="store.config.extra"
      class="jump"
      :href="store.config.extra"
      target="_blank"
      rel="noreferrer"
      >按金退款指引<ArrowUpRight class="ml-auto" :size="18"
    /></a>
    <a
      v-if="store.pathInfo?.guide"
      class="jump"
      :href="store.pathInfo.guide"
      target="_blank"
      rel="noreferrer"
      ><BookOpen :size="19" />地產代理代交指引<ArrowUpRight class="ml-auto" :size="18"
    /></a>
    <p class="notice">
      {{ store.pathInfo?.hint || '請先在清單選擇申請情況，確認適用的辦理途徑。' }}
    </p>
    <a
      v-if="store.pathInfo?.noMeter"
      class="jump"
      href="https://www.wsd.gov.hk/"
      target="_blank"
      rel="noreferrer"
      >水務署首頁（查詢首次供水）<ArrowUpRight class="ml-auto" :size="18"
    /></a>
    <a v-else class="jump" :href="store.config.guide" target="_blank" rel="noreferrer"
      ><BookOpen :size="19" />{{ store.config.company }}申請指引<ArrowUpRight
        class="ml-auto"
        :size="18"
    /></a>
    <a
      v-if="store.pathInfo?.form"
      class="jump"
      :href="store.pathInfo.form"
      target="_blank"
      rel="noreferrer"
      ><FileText :size="19" />適用申請表格（PDF）<ArrowUpRight class="ml-auto" :size="18"
    /></a>
    <a
      v-if="
        store.config.apply &&
        (!store.config.applyPaths || store.config.applyPaths.includes(store.work.path))
      "
      class="jump"
      :href="store.config.apply"
      target="_blank"
      rel="noreferrer"
      ><SquarePen :size="19" />{{ store.config.applyLabel
      }}<ArrowUpRight class="ml-auto" :size="18"
    /></a>
    <template v-if="store.work.service === 'clp'">
      <a
        class="jump"
        href="https://www.clp.com.hk/services/zh/application-progress-tracking"
        target="_blank"
        rel="noreferrer"
        >中電申請進度追蹤<ArrowUpRight :size="18"
      /></a>
      <a
        class="jump"
        href="https://www.clp.com.hk/zh/help-support/open-close-electricity-account/documents-for-move-in-application"
        target="_blank"
        rel="noreferrer"
        >供電及轉名文件清單<ArrowUpRight :size="18"
      /></a>
      <a class="jump" href="tel:+85226782678"><Phone :size="19" />中電客服 2678 2678</a>
    </template>
    <p class="muted">本清單只協助交接。申請條件、文件及收費以官方最新指引為準。</p>
  </div>
  <div v-else class="stack">
    <p>本清單只協助經紀交接，沒有代辦申請。港燈供電範圍為香港島及南丫島。</p>
    <p>
      一般轉名適用於仍有供電或停電不超過四個月，且電力裝置及負荷沒有改動的物業。其他情況請先查閱港燈指引。
    </p>
    <div>
      <a class="jump" :href="official.guide" target="_blank" rel="noreferrer"
        ><BookOpen :size="19" />遷入新物業指引<ArrowUpRight class="ml-auto" :size="18"
      /></a>
      <a class="jump" :href="official.form" target="_blank" rel="noreferrer"
        ><FileText :size="19" />供電及轉名申請表格（PDF）<ArrowUpRight class="ml-auto" :size="18"
      /></a>
      <a class="jump" :href="official.apply" target="_blank" rel="noreferrer"
        ><SquarePen :size="19" />港燈網上申請<ArrowUpRight class="ml-auto" :size="18"
      /></a>
      <a class="jump" href="tel:+85228873411"><Phone :size="19" />客戶服務熱線 2887 3411</a>
    </div>
    <p class="muted">申請條件、按金、所需資料及驗證程序以港燈最新指示為準。</p>
  </div>
</template>
