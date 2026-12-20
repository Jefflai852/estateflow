<script setup>
defineProps({ installed: Boolean, canInstall: Boolean })
defineEmits(['install', 'apple'])
</script>

<template>
  <div class="stack">
    <p>
      先選入住或遷出，分別核對新住戶及原登記人。港燈新供電請選「新開戶」。在「交接總覽」勾選服務，套用共用資料後逐份核對。「快速填寫」可改日期、申請情況和賬單安排。水、電、煤氣錶讀數均可留空，填寫後只加入行政交接草稿。在項目內記錄已通知或補交原因。合併訊息按收件人分開，全部準備完成後才可交接行政人員。
      每宗物業可分別處理港燈、中電、水務及煤氣。切換服務保留各自的進度及草稿，結束工作會清空所有清單。
    </p>
    <p>
      按「釐印費」輸入租期及租金，選填簽立日可查看簽立後第 30
      天。租期超過一年且全期月租固定、沒有免租期，才可選用月租。複本及對應本每份另計 5
      元。按「產生草稿」可獨立分享估算。
    </p>
    <section v-if="!installed" class="stack rounded-xl bg-teal-50 p-4">
      <h3 class="font-semibold">加入主畫面</h3>
      <button class="btn secondary" @click="$emit('apple')">iPhone／iPad 安裝教學</button>
      <p>
        請用手機瀏覽器開啟 EstateFlow 的 HTTPS
        網址，首次保持連網。安裝後可從主畫面啟動。離線可核對清單，傳送訊息及辦理申請需要網絡。
      </p>
      <p>
        <strong>iPhone／iPad</strong>　用 Safari 開啟，點「分享」→「加入主畫面」。如有「以網頁 App
        開啟」，請開啟後點「加入」。
      </p>
      <p>
        <strong>Android</strong>　用 Chrome 開啟，點右上角 ⋮ →「加到主畫面」或「安裝應用程式」。
      </p>
      <p class="muted">請先完成手上的工作。從主畫面開啟會開始新工作，現有草稿不會轉移。</p>
      <button v-if="canInstall" class="btn" @click="$emit('install')">安裝 EstateFlow</button>
    </section>
    <ol class="list-decimal pl-5 space-y-3">
      <li>
        中電、水務及煤氣請先選擇申請情況。在「相關人士」指定申請人。請按實況更改各項的提供者。
      </li>
      <li>
        按項目展開細節。已收齊且核對無誤的一般項目可直接按右邊方格。證明文件收到後，仍要逐字核對姓名。請勿記錄證件、銀行或其他敏感資料。
      </li>
      <li>
        按「產生訊息」選擇用途及收件人。經業主轉達租客資料前，請先取得同意及逐項選擇範圍。確認草稿後再到
        WhatsApp 選擇對話。
      </li>
      <li>
        按頂部外觀按鈕切換跟隨系統、淺色及深色。搜尋項目或提供者，按「批量核對」逐項選取一般項目。搜尋旁的回轉箭嘴可撤銷最近一次核對操作。
      </li>
      <li>中電建議客戶自行申請。若經代理代交，客戶仍須確認電郵、登入中電 One 並完成身份驗證。</li>
      <li>港燈電郵驗證如需延後，須先確認控制者和配合安排。交接時會保留「待驗證」提示。</li>
      <li>「準備完成」只代表可以交接。請按指引由合資格人士另行到相應官方網站辦理申請。</li>
    </ol>
    <p class="notice">
      此頁不會儲存紀錄。切換應用程式時請保留本頁。重新載入、瀏覽器回收分頁或結束工作後，資料和草稿會清空。
    </p>
  </div>
</template>
