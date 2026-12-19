<script setup>
import { useTransfer } from '@/stores/transfer'
const store = useTransfer()
import { ArrowUpRight, FileText, BookOpen, Phone, SquarePen } from '@lucide/vue'
import { official } from '@/modules/hke/transfer'
</script>
<template>
  <div v-if="store.config.paths" class="stack">
    <p v-if="store.work.service === 'water'">
      適用於一般住宅承接帳戶。獨立水錶分間單位、公司或非住宅申請請先參閱水務署指引。如未能聯絡前戶，請直接向水務署查詢。
    </p>
    <p v-else>住宅開戶須備妥身份證明及完整租約或臨時買賣合約副本。由客戶直接向煤氣公司提供文件。</p>
    <p class="notice">
      {{ store.pathInfo?.hint || '請先在清單選擇申請情況，確認適用的辦理途徑。' }}
    </p>
    <a class="jump" :href="store.config.guide" target="_blank" rel="noreferrer"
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
      v-if="store.work.service === 'gas' || ['closed', 'online'].includes(store.work.path)"
      class="jump"
      :href="store.config.apply"
      target="_blank"
      rel="noreferrer"
      ><SquarePen :size="19" />{{
        store.work.service === 'gas' ? '煤氣公司網上客戶中心' : '水務署網上承接帳戶'
      }}<ArrowUpRight class="ml-auto" :size="18"
    /></a>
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
