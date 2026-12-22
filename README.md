# EstateFlow 香港地產行政助手

為香港地產經紀準備公用服務交接。沿用 PRD V1.1 的核對、訊息及私隱規則，支援港燈、中電、水務和住宅煤氣。

[查看更改紀錄及申請情況對照表](CHANGELOG.md)

[手機運行與安裝指南](docs/mobile.md) · Android、iPhone、iPad、WebStorm 同一 Wi-Fi 預覽及 HTTPS 部署

[Android APK 下載及安裝、iPhone 試裝與 TestFlight 說明](docs/native.md)

## v1.5 資料收集

選擇服務後開啟「資料收集」，選擇本服務或合併追問表，貼上逐行編號回覆。重複、未編號或對照不符的行預設略過。逐行核對配對或調整欄位，常見「屋苑第3座12樓A室」格式可拆分。可在同一張賬單逐次裁剪一行姓名、地址或賬戶號碼，亦可選擇錶讀數，請留意小數點及前置零。

確認前可勾選同方向、同申請人的其他類別服務，共用姓名、電話、電郵、地址和日期。服務賬戶和讀數各自獨立。資料只在本次工作記憶體中，未套用的預覽在關閉時清空。只在獲同意後處理，勿貼入證件、銀行資料或驗證碼。

## v1.4.2 回覆表格與相片裁剪

- 單項追問、經業主轉達、合併追問及預約電郵驗證會按收件人及授權範圍生成兩欄回覆表。填寫確認狀態或安排即可同步到草稿，不改動清單或自動傳送。不要填證件、銀行資料或驗證碼。修改後須重新覆核，直接修改文字則轉回純文字模式。
- WhatsApp 會收到「待確認項目｜回覆」編號文字。收件人可以複製訊息填寫空位，或按題號回答。回覆不會自動匯入。行政交接及費用摘要沿用原有格式。
- 選相後拖動框內移位、拉角點調整大小，也可旋轉 90° 或用滑桿微調。按「辨識框內姓名」才會將預覽中的裁剪圖送入本機 OCR。系統會嘗試校斜和清理邊線，結果仍需逐字核實。文字增強預設開啟，若筆畫變淡可關閉再辨識。原相只在本次工具使用期間留在記憶體，收起或清除後不影響裝置上的原檔。

## v1.4 租務簽約與交接

- **簽約費用**　輸入實際按金、上期租金、已付訂金及雙方各自佣金。釐印費可自行輸入或連結本次釐印費計算機，按協議選平分、租客或業主全付。平分時如有單數分，餘下一分計入租客。訂金只扣減應交業主款項。各方草稿只列本人佣金及分攤，行政人員摘要列出雙方。重新計算或切換收件人須重新產生及覆核。
- **交接文件**　在交接總覽下方記錄入住或遷出文件狀態。按「預覽交接摘要」核實內容，再選「列印交接摘要」。預覽及列印只含當前方向的文件、已選服務、進度及欠項，物業及簽名欄可手填。瀏覽器使用系統列印，Android 使用 PrintManager。可按裝置支援選擇儲存 PDF。已輸出的文件須自行保管。
- **本機姓名辨識**　在姓名項目展開 OCR 工具，取得同意後選擇英文或中文（繁簡混合，不自動轉換字形），輸入待核對姓名，再選相片（JPEG、PNG 或 WebP，最多 15 MB），裁剪至只含一行清晰印刷姓名。避免選用完整證件。有不同候選時可逐字選擇，字數不同時可選整個姓名，亦可人手修正。比較忽略英文大小寫、重複空白及漢字間空格，保留標點、拼法及次序。請人工對照原件，辨識結果不會自動完成核對。拼寫不同時可按「人工確認不符，標記待補交」，只寫入「姓名不符」的原因，並清空兩個姓名。收起工具亦會清空姓名及結果，原始圖片仍由裝置管理。
- **離線資源**　Vite 從 npm 依賴複製 Tesseract.js、WebAssembly 核心及英語、繁體及簡體中文模型到 public/ocr。首次開啟網頁須連網完成約 11 MB 的靜態資源快取。Android 包內置同一份資源。圖片及辨識結果不會上傳或加入草稿。

## v1.3 租約釐印費

按主頁「釐印費」，輸入開始及終止日期，或按 1、2、3 年快捷鍵填入最後一天。簽立日獨立選填，用來顯示簽立後第 30 天。切換租金計算方式會清空金額，避免誤把月租用作全期租金。

| 租期 | 計稅租金 | 稅率 |
| --- | --- | --- |
| 非固定 | 年租或平均年租 | 0.25% |
| 固定，不超過 1 年 | 全期應付租金總額 | 0.25% |
| 超過 1 年至 3 年 | 年租或平均年租 | 0.5% |
| 超過 3 年 | 年租或平均年租 | 1% |

- 固定租約只有超過一年、全期月租固定且無免租期，才可用月租乘 12。其他固定租約輸入全期應付總額，不包括按金。長於一年的總額按整年及餘日佔該租約年度日數的比例攤分，平均年租四捨五入至小數後四位。
- 計稅租金向上調至百元，乘稅率後向上取整至元。複本及對應本每份另計 5 元，預設零份。平分金額只供雙方參考。
- 例子：兩年固定月租 15,000 元，沒有免租期，年租 180,000 元，稅款 900 元。另加一份複本合共 905 元，如平分每方 452.50 元。
- 計算可離線使用。草稿獨立於公用服務訊息，改資料或收件人須重新產生及覆核。結束工作會一併清空。App 不代交申請，未計頂手費、建造費等其他代價或逾期罰款。特殊租約請向印花稅署查詢。

參考 [稅務局租約計算機](https://www.ird.gov.hk/chi/ese/sd_comp/csdta.htm)（2026 年 6 月 19 日修訂）、[政府一站通收費表](https://www.gov.hk/tc/residents/taxes/stamp/stamp_duty_rates.htm)及[加蓋印花期限](https://www.gov.hk/tc/residents/taxes/stamp/time_limit_for_stamping.htm)。

## v1.2 快速填寫

1. 按「入住」或「遷出」，勾選本次物業需要的服務。港燈轉名、港燈新供電與中電三選一，也可以只辦水務或煤氣。單項工作仍可直接使用原有清單。
2. 統一設定共用申請人和日期，或在「快速填寫」逐行調整。桌面用表格，手機直排。展開「賬單及跟進狀態」可填多個選項，回到各服務完成核對。
3. 水、電、煤氣錶讀數均可留空。可填 0 或小數，數值只加入行政交接草稿。讀數及煤氣錶相片的核對不計入必填進度。申請所需相片、文件及抄錶安排仍按機構指示辦理。
4. 用「合併訊息」向本人追問或經業主轉達已獲同意的租客事項。日期與聯絡要求相同時會合併。全部已選服務準備完成才可交接行政人員。
5. 入住、遷出各自保留進度與草稿。更改申請人會重設相關資料。結束工作會同時清空兩邊。請勿輸入真實姓名、賬戶、證件或銀行資料。

## 新供電及遷出

| 服務 | 辦理提示 |
| --- | --- |
| [港燈新供電](https://www.hkelectric.com/zh/customer-services/electricity-account-management/move-in) | 停電超過四個月，或裝置及負荷有改動，確認新供電及驗線安排。 |
| [港燈終止](https://www.hkelectric.com/zh/customer-services/electricity-account-management/move-out) | 由登記客戶申請，或核實新客戶轉名生效。室內錶須安排入屋。 |
| [中電終止](https://www.clp.com.hk/zh/residential/close-electricity-account-residential/apply-account-closure) | 至少提前 3 個工作天，核實中電 One 或其他途徑的退款方式。 |
| [水務署結戶](https://www.wsd.gov.hk/tc/customer-services/manage-account-and-water-bills/closure-of-accounts/closure-of-accounts-and-refund-of-water-deposit/index.html) | 用水權終止前 30 日內申請，分開處理個別結戶和共同轉名。 |
| [煤氣終止](https://www.towngas.com/tc/household/customer-services/open-close-account/) | 至少提前 2 個工作天預約抄錶截氣，另確認拆爐要求。 |

以上為交接提示，日期由使用者核實。App 不計算公眾假期、不代交申請。請按官方最新指引確認資格、繳費、最後賬單及退款安排。

## 入住清單

- 港燈電力賬戶轉名保留電郵驗證及延後安排。
- [中電住宅轉名](https://www.clp.com.hk/zh/residential/open-electricity-account-residential/apply-electricity-name-transfer)支援自行申請及[代理代交](https://www.clp.com.hk/zh/help-support/open-close-electricity-account/agents-move-in.html)。已登記或非活躍用電地址須按中電要求準備物業證明。代理代交後，客戶仍須確認電郵、登入及完成身份驗證。
- [水務署承接帳戶](https://www.wsd.gov.hk/tc/customer-services/manage-account-and-water-bills/taking-up-or-closure-of-accounts/change-of-consumership/index.html)支援個人網上申請、與前戶共同轉名（WWO 1145）、前戶已申請結束而水錶仍在（WWO 1）及無供水或已拆錶（WWO 542）。獨立水錶分間單位、公司和非住宅申請請先查閱官方指引。
- [住宅煤氣開戶](https://www.towngas.com/tc/household/customer-services/open-close-account/)按接駁狀況核對最新錶讀照片或技術員上門安排。申請人直接向煤氣公司提供證明。
- 上方服務選單可切換清單。同一分頁內各服務獨立保留角色、進度及草稿，切換後須重新覆核分享內容。變更供應情況會重設受影響項目。結束工作或重新載入時清空全部服務。處理另一物業前請先結束工作。

## 使用方式

1. 選擇服務，按需要指定申請情況。在「相關人士」選擇申請人，港燈另需確認誰能查閱電郵。每項可另選資料提供者。
2. 點擊清單列展開說明。證明文件收到後仍須核對姓名。港燈延後驗證需要確認控制者及配合安排。
3. 選擇訊息用途及收件人。經業主轉達租客資料須明確選擇範圍。重新產生過時草稿後，先覆核再自行分享。
4. 「準備完成」只代表可以交接。申請由合資格人士向相關機構辦理。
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
