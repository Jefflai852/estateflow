<script setup>
import { ArrowUpRight, FileText, BookOpen, Phone, SquarePen } from '@lucide/vue'
import { official } from '@/modules/hke/transfer'
</script>
<template>
  <div class="stack">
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
