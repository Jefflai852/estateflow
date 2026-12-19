# 在手機使用 EstateFlow

EstateFlow 是可安裝的網頁應用程式（PWA）。手機毋須安裝 Node.js、WebStorm、APK 或 IPA。請先用虛構資料試用。

## 手機加入主畫面

使用已部署的 EstateFlow HTTPS 網址。GitHub 原始碼頁不能直接安裝。臨時雲端預覽可能要求登入，亦可能在工作區休眠後暫停，長期使用應選固定網址。

1. 首次連網開啟網站，等候清單載入。若在 WhatsApp 內開啟，先選用外部瀏覽器。
2. **iPhone／iPad** 在 Safari 點分享按鈕，滑至「加入主畫面」。如果有「以網頁 App 開啟」，請啟用，再點「加入」。如看不到該選項，在分享選單底部編輯動作。
3. **Android** 在 Chrome 點右上角 ⋮，選「加到主畫面」後選「安裝」，或直接選「安裝應用程式」。網站的「使用指南」如有「安裝 EstateFlow」也可使用。只見「建立捷徑」時可能只會建立瀏覽器捷徑。
4. 在開始工作前，從主畫面開啟圖示。確認可見港燈、中電、水務、煤氣四個選項。連網完成首次載入後，再以飛行模式重開測試。若裝置清除快取，須重新連網載入。

離線時可核對及準備草稿。官方網站、WhatsApp 傳送及更新需要網絡。切換到 WhatsApp 時請保留原頁。資料只存於當前頁面的記憶體，重新載入、系統回收頁面或結束工作均會清空。主畫面和原本的瀏覽器分頁不會同步工作。看到更新提醒請先完成工作並結束，再按「立即更新」。

## 從 WebStorm 試跑到手機

電腦需安裝 Node.js 24.12 或更新的兼容版本。電腦與手機連接同一個可信任的私人 Wi-Fi。先儲存手上的程式修改，再在專案根目錄的 Terminal 執行以下指令。

```sh
git fetch origin
git switch feat/service-workspace
git pull --ff-only origin feat/service-workspace
npm ci
npm run build
npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
```

若已合併到主分支，可把上面兩處分支名改為 main。手機在瀏覽器輸入 Terminal 顯示的 Network 網址，例如 `http://192.168.1.23:4173/`。請換成電腦實際 IP。手機的 localhost 指手機自己。

- 看不到頁面時，檢查 Wi-Fi 有沒有隔離裝置、電腦防火牆是否容許私人網絡連入該連接埠。不要關閉整個防火牆或開放路由器對外連接埠。
- 如需邊改邊看，可改用 `npm run dev -- --host 0.0.0.0`，使用它顯示的 Network 網址。開發及預覽伺服器只供可信任網絡短期測試。完成後按 Ctrl+C 停止。
- 普通 HTTP 區域網只適合檢查排版和清單，手機通常不能註冊離線快取或使用剪貼簿。測試完整安裝請用有效 HTTPS。

## 部署供日常安裝

在靜態網站主機選擇此專案和已驗收的分支，執行 `npm ci` 和 `npm run build`，發布目錄設為 `dist`。使用獨立 HTTPS 網域根路徑，直接發布 dist 內的檔案。現有設定使用根路徑，未設計給 /estateflow/ 子目錄。

確認首頁、/manifest.webmanifest、/sw.js 及圖示各自傳回正確檔案，避免將不存在的腳本改寫為首頁。首頁和 sw.js 應允許重新驗證快取。請用手機重新開啟正式網址再依上述步驟安裝。
