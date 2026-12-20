# EstateFlow 香港地產行政助手

為香港地產經紀準備公用服務交接。沿用 PRD V1.1 的核對、訊息及私隱規則，支援港燈、中電、水務和住宅煤氣。

[查看更改紀錄及申請情況對照表](CHANGELOG.md)

[手機運行與安裝指南](docs/mobile.md) · Android、iPhone、iPad、WebStorm 同一 Wi-Fi 預覽及 HTTPS 部署

[Android APK 下載及安裝、iPhone 試裝與 TestFlight 說明](docs/native.md)

## 同一物業的四份清單

- 港燈電力賬戶轉名保留電郵驗證及延後安排。
- [中電住宅轉名](https://www.clp.com.hk/zh/residential/open-electricity-account-residential/apply-electricity-name-transfer)支援自行申請及[代理代交](https://www.clp.com.hk/zh/help-support/open-close-electricity-account/agents-move-in.html)。已登記或非活躍用電地址須按中電要求準備物業證明。代理代交後，客戶仍須確認電郵、登入及完成身份驗證。
- [水務署承接帳戶](https://www.wsd.gov.hk/tc/customer-services/manage-account-and-water-bills/taking-up-or-closure-of-accounts/change-of-consumership/index.html)支援個人網上申請、與前戶共同轉名（WWO 1145）、前戶已申請結束而水錶仍在（WWO 1）及無供水或已拆錶（WWO 542）。獨立水錶分間單位、公司和非住宅申請請先查閱官方指引。
- [住宅煤氣開戶](https://www.towngas.com/tc/household/customer-services/open-close-account/)按接駁狀況核對最新錶讀照片或技術員上門安排。申請人直接向煤氣公司提供證明。
- 上方服務選單可切換清單。同一分頁內各服務獨立保留角色、進度及草稿，切換後須重新覆核分享內容。變更供應情況會重設受影響項目。結束工作或重新載入時清空全部服務。處理另一物業前請先結束工作。

## 使用方式

1. 選擇服務，按需要指定申請情況。在「相關人士」選擇申請人，港燈另需確認誰能查閱電郵。每項可另選資料提供者。
2. 點擊清單列展開說明。證明文件收到後仍須核對姓名。港燈延後驗證需要確認控制者及配合安排。
3. 選擇訊息用途及收件人。經業主轉達租客資料須明確選擇範圍。重新產生過時草稿後，先覆核再自行分享。
4. 「準備完成」只代表可以交接。申請由經紀或行政人員向相關機構辦理。
5. 完成後按「結束工作」。動態資料只在記憶體內保留，重新載入或分頁被回收會清空。WhatsApp 及剪貼簿中的內容須另外管理。

## 開發及驗收

使用 Node.js 24.12 或以上。執行 npm ci 後以 npm run dev 啟動。建置時以 Ajv 編譯 JSON Schema 並驗證 src/modules 中所有已登記服務的清單及訊息設定。PWA 只快取靜態資源，有更新時須先完成工作。

```sh
npm ci
npm run test:unit -- --run
npm run build
npx playwright install chromium webkit
CI=1 npm run test:e2e -- --project=chromium --project=android --project=iphone --project=ipad
npm run preview
```

靜態部署使用 dist 目錄及 HTTPS 網站根路徑。GitHub Actions 執行 lint、Vitest、建置及 Chromium、WebKit 模擬裝置驗收。Playwright 攔截 WhatsApp 網址，沒有發送真實訊息。

## 正式發布前

- 參照[港燈遷入指引](https://www.hkelectric.com/zh/customer-services/electricity-account-management/move-in)及[紙本表格](https://www.hkelectric.com/documents/en/CustomerServices/Documents/Application%20for%20Supply%20Transfer%20Form.pdf)。紙本現有賬戶號碼如可提供才填寫，本清單按交接要求仍列作核對項目。
- 仍須核實實際網上申請的條件式欄位、欠缺號碼時的處理方式和電郵驗證步驟。請用虛構資料試用。
- 覆核各收件人訊息及轉達範圍，確認賬單及自動轉賬安排。系統不預設客戶授權。
