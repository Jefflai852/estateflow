# EstateFlow 程式碼閱讀指南

第一次開啟專案，建議先追一次「港燈轉名」，了解一個按鈕怎樣影響清單及訊息，再按需要查其他模組。以下連結可在 GitHub 直接開啟，程式中的 `@/` 代表 [src/](../src)。

## 先看三個檔案

1. [HomePage.vue](../src/pages/HomePage.vue) 決定畫面放甚麼。搜尋「相關人士」可找到按鈕和它開啟的 `people` 彈窗。
2. [transfer.js](../src/stores/transfer.js) 決定正在處理哪一項服務。畫面上的 `store.work` 指向當前服務。快速填寫有多列，必須用 `store.sessionFor(id)` 指定目標。
3. [session.js](../src/stores/session.js) 管理一項服務的資料。搜尋 `changeApplicant` 看換人後清除甚麼，搜尋 `receive` 看資料如何進入待核對狀態。

網頁由 [main.js](../src/main.js) 啟動，掛上 Pinia 和 Vue Router。[路由表](../src/router/index.js) 只有首頁，所以切換「工作進度」時網址不變。追查按鈕跳轉可直接看 [useWorkNavigation.js](../src/composables/useWorkNavigation.js)。

## 跟一次港燈轉名

假設租客申請，業主獲安排查收電郵。兩個人各自的角色見 [parties.json](../src/modules/shared/parties.json)。

| 畫面操作 | 程式如何處理 | 到哪裏看 |
| --- | --- | --- |
| 開啟港燈一般轉名 | 服務鍵是 `hke`。清單定義必填項及預設資料提供者 | [服務總表](../src/modules/services.js) · [港燈清單](../src/modules/hke/transfer/checklist.json) |
| 選申請人和電郵控制者 | `applicant = p1` 表示租客申請，`controller = p2` 表示業主查收。先選申請人，換人可能重設驗證安排 | [PeopleFields](../src/components/session/PeopleFields.vue) · [changeController](../src/stores/session.js) |
| 展開電郵驗證 | 按「預約驗證訊息」發出 `message` 事件，清單把事件傳回首頁 | [EmailCheck](../src/components/verification/EmailCheck.vue) · [ChecklistPanel](../src/components/checklist/ChecklistPanel.vue) |
| 檢查草稿 | 導航選擇 `verification` 用途及收件人。一般欠項追問會略過驗證時段。已有舊草稿時要留意過時提示 | [message()](../src/composables/useWorkNavigation.js) · [composeContent()](../src/core/messaging/compose.js) |
| 覆核及分享 | `canShare` 要求已覆核、未過時、仍有可生成內容及非空草稿。開啟 WhatsApp 後仍須人手選對話 | [草稿狀態](../src/stores/messageDraft.js) · [編輯器](../src/components/messaging/DraftEditor.vue) |
| 核對交接 | 安排延後驗證要有控制者及配合確認。清單完成後，訊息生成還會檢查取消狀態及進度錯誤 | [清單計算](../src/core/rules/evaluate.js) · [進度檢查](../src/core/admin/tracking.js) |

**在 WebStorm 實際追一次**　按兩次 Shift 搜尋 `EmailCheck.vue`，再用 Ctrl+Shift+F 搜尋 `function message(mode)`。在設定收件人的一行加斷點，使用 JavaScript 偵錯模式開啟本機網頁。按預約按鈕時比較 `store.work.applicant`、`store.work.controller` 和 `store.recipient`，就能看出申請人與本次收件人如何分開。

## 按修改目的找檔案

| 想修改或排查 | 入口 | 需要留意 |
| --- | --- | --- |
| 首頁卡片、工作進度、設定 | [AdminWorkbench](../src/components/session/AdminWorkbench.vue) | 彈窗名稱、元件及事件在 [useWorkSheets](../src/composables/useWorkSheets.js) 配對 |
| 水務開戶、中電、煤氣 | [水務](../src/modules/water/checklist.json) · [中電](../src/modules/clp/checklist.json) · [煤氣](../src/modules/gas/checklist.json) | 途徑設於服務總表。新供電和遷出另看 [lifecycle](../src/modules/lifecycle.js) |
| 中英文問法 | [questions](../src/core/messaging/questions.js) · [reply](../src/core/messaging/reply.js) | 問題的 field 供回覆配對。各機構 messages.json 提供開場白 |
| 填表、貼回 WhatsApp 答案 | [IntakePanel](../src/components/session/IntakePanel.vue) · [欄位分組](../src/core/admin/intake-layout.js) · [配對及驗證](../src/core/admin/intake.js) | 海外日常電話與申請電話要分開，規則見 [contact](../src/core/admin/contact.js) |
| 同一單位有多名租客 | [QuickForm](../src/components/session/QuickForm.vue) · [服務組合](../src/stores/bundle.js) | 角色同為 p1 仍可能是不同人，需比對 person。合併問題見 [訊息組合](../src/core/messaging/bundle.js) |
| 姓名或賬單辨識 | [NameCheck](../src/components/checklist/NameCheck.vue) · [BillScan](../src/components/session/BillScan.vue) | 共用 [裁剪介面](../src/components/checklist/NameCrop.vue)，再看 [校斜](../src/core/ocr/line.js) 和 [繁簡候選](../src/core/ocr/candidates.js) |
| 租期、釐印費、簽約費用 | [租期](../src/core/admin/tenancy.js) · [釐印費](../src/core/stamp/lease.js) · [結算](../src/core/stamp/fees.js) | 租期按曆月推算，稅款計算有獨立取整規則，結算以港仙計算 |
| 上門、提醒、交接列印 | [ProgressPanel](../src/components/session/ProgressPanel.vue) · [AdminReminders](../src/components/session/AdminReminders.vue) · [HandoverSummary](../src/components/session/HandoverSummary.vue) | 首選時段和機構確認分開記錄。提醒只在本次工作運作 |
| 手機畫面、更新及 Android | [樣式入口](../src/assets/main.css) · [更新提示](../src/components/feedback/UpdatePrompt.vue) · [原生操作](../src/composables/useNative.js) | [Vite 設定](../vite.config.js) 分開網頁與原生輸出，安裝見 [手機指南](mobile.md) |

## 修改後怎樣驗證

在專案根目錄使用 Node.js 24.12 或以上。首次安裝執行 `npm ci`。以下指令可在 WebStorm Terminal 執行。

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發時使用虛構個案逐步操作 |
| `npm run test:unit -- --run tests/unit/transfer.spec.js` | 單獨檢查轉名、驗證及草稿規則 |
| `npm run test:unit -- --run` | 跑全部單元測試，涵蓋資料分隔、租務、OCR 等 |
| `npm run build` | 產生網頁版並執行 [服務設定檢查](../scripts/validate-module.js) |
| `npm run build:native` | 產生給 Capacitor 的網頁資源，APK 打包步驟見 [原生安裝指南](native.md) |

更改流程時可先讀 [桌面轉名測試](../e2e/transfer.spec.js) 及 [手機操作測試](../e2e/mobile.spec.js)。測試個案同時示範按鈕順序、預期收件人及何時應禁止分享。勿將真實客戶資料放進測試或 Git 紀錄。
