# EstateFlow 手機 App 試裝

Android 試裝版與網頁版共用 Vue 程式碼。APK 內置四項服務的清單、規則、圖示和訊息範本，無需開啟電腦或連接開發伺服器。WhatsApp 傳送及公用機構網站仍需網絡。App 使用記憶體處理工作，系統回收程序、重新啟動或結束工作會清空資料。測試時只用虛構資料。

## 小米及其他 Android 手機

1. 登入 GitHub，開啟 [Android APK 建置紀錄](https://github.com/Jefflai852/estateflow/actions/workflows/android.yml)。選擇要試的分支及成功的執行紀錄，確認提交版本。
2. 在摘要的 Artifacts 下載 EstateFlow-Android-test，解壓後會有 EstateFlow-test.apk 和 SHA-256 校驗檔。建置保存 30 日。可在電腦用 PowerShell 的 `Get-FileHash .\EstateFlow-test.apk` 或 macOS 的 `shasum -a 256 EstateFlow-test.apk` 比對執行摘要。
3. 用檔案管理器開啟 APK。如果 HyperOS 提示安裝權限，核對檔案來源後，只為該檔案管理器臨時允許「安裝未知應用程式」，完成後關閉。無須開啟 USB 偵錯、解鎖手機或停用安全掃描。
4. 點「EstateFlow 測試」。建議先開飛行模式，確認清單可切換。在訊息頁按返回應關閉視窗，在主頁返回應退到背景。連網後可用虛構草稿測試系統分享選單，選 WhatsApp 前先覆核內容及收件人，不必真的發送。

這是 debug 試裝包，套件名稱為 `com.estateflow.app.debug`。GitHub 的臨時執行環境每次可能產生不同測試簽署，若更新提示簽章不符，先完成工作並核對來源，再移除舊測試版及安裝新版。正式版需要獨立、長期保管的發行金鑰。勿將金鑰、密碼或簽署檔案提交到程式庫。

## 在電腦自行建置 Android

安裝 Node.js 24.12 或相容新版、Android Studio、Android SDK 36 和 JDK 21。在專案根目錄執行以下命令。

```sh
npm ci
npm run android:open
```

在 Android Studio 選擇測試裝置或模擬器，按 Run。亦可用下列命令建置 APK。Windows PowerShell 請將最後一行換成 `.\gradlew.bat :app:assembleDebug`。

```sh
npm run android:sync
cd android
./gradlew :app:assembleDebug
```

輸出檔案在 `android/app/build/outputs/apk/debug/app-debug.apk`。每次更新網頁程式後須重新執行 android:sync 及建置。網頁版用 npm run build 產出 dist，App 用 npm run build:native 產出 dist-native，App 不會透過 PWA 更新。

## iPhone 及 iPad 試裝

本分支已包含 Xcode 專案及 Swift Package Manager 設定。最低版本為 iOS／iPadOS 16.4，以配合網頁介面的 Tailwind CSS 4。請使用 Mac 和 Xcode 26 或以上，以及 Node.js 24.12 或兼容新版。請先安裝相應 iOS 平台和模擬器。

### 在 Mac 使用模擬器

已在專案根目錄並切換至包含 ios 目錄的版本後執行以下指令。

```sh
npm ci
npm run ios:open
```

這會重新建置 dist-native、同步內置清單和插件並開啟 Xcode。等候 Swift 套件解析完成後選 App scheme，選 iPhone 或 iPad Simulator 再按 Run。毋須開發者會員資格。

亦可登入 GitHub，在 [iOS Simulator](https://github.com/Jefflai852/estateflow/actions/workflows/ios.yml) 成功的執行紀錄下載 EstateFlow-iOS-Simulator。解壓至看到 App.app 後，拖入已啟動的相容 Mac 模擬器。模擬器套件不能直接在實機安裝。Simulator-screen-iPhone 及 Simulator-screen-iPad 包含啟動後的畫面，僅供檢查初始排版。

### 用自己的 Apple Account 在實機試裝

先按以上指令開啟 Xcode 專案。免費個人試裝不需要 App Store 上架。只有 Windows 時可先在 [Safari 主畫面版](mobile.md) 測試網頁介面。

1. 在 Xcode Settings → Accounts 登入自己的 Apple Account。連接 iPhone 並按提示信任電腦。依提示啟用「設定 → 私隱與保安 → 開發者模式」，重新開機並確認。
2. 選 App target → Signing & Capabilities，啟用 Automatically manage signing，Team 選自己的 Personal Team。Bundle Identifier 使用自己的唯一識別碼，避免與其他已登記 App 重複。
3. 選實體 iPhone 作為目的地，按 Run。若手機要求信任開發者，只信任自己的簽署。免費簽署的描述檔有效期一般為 7 日，到期再從 Xcode 建置安裝。
4. 修改 Vue 程式後，執行 `npm run ios:sync`，再按 Run。簽署設定只留在自己的 Mac，請勿提交個人 Team、憑證或密碼。

### 試裝後檢查

- 用飛行模式首次啟動，確認港燈、中電、水務及煤氣清單可切換。
- 用虛構資料產生訊息，未覆核時不可分享。覆核後開啟系統分享再取消，檢查草稿有保留。實機須另裝 WhatsApp 才可選用。
- 切到其他 App，確認多工預覽遮蓋工作內容，返回時可繼續原工作。系統若回收程序，頁面會清空。
- 在 iPad 橫向、直向及鍵盤彈出時測試草稿輸入及分享選單。

### 交給同事試裝

- **TestFlight** 適合多人測試。加入 Apple Developer Program，透過 Xcode Archive 上傳 App Store Connect，邀請測試者使用 TestFlight。每個建置可測試最多 90 日，外部測試可能需要 Beta App Review，無須公開上架。
- **Ad Hoc** 適合已知裝置的小組。付費開發者收集測試機 UDID，登記裝置並以對應分發描述檔簽署 IPA，再透過 Apple Configurator 等方式安裝。單獨將未簽署 IPA 傳到手機無法直接安裝。

參考 [Apple 會籍比較](https://developer.apple.com/support/compare-memberships/)、[TestFlight](https://developer.apple.com/testflight/)、[Ad Hoc 描述檔](https://developer.apple.com/help/account/provisioning-profiles/create-an-ad-hoc-provisioning-profile/) 和 [Capacitor iOS](https://capacitorjs.com/docs/ios)。
