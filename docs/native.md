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

## 日後試裝 iPhone

目前尚未加入 iOS 平台。若只試自己部 iPhone，可用 Mac、相容的 Xcode、免費 Apple Account 及 USB 連線，不用先上架。只有 Windows 時，可先用 [Safari 主畫面版](mobile.md) 測試介面。正式 iOS 建置仍須 macOS 與 Apple 簽署。

在 Mac 上首次接入平台時，使用與專案相同主版本的 Capacitor，以下適用於現時的 8.x。若程式庫日後已有 ios 目錄和依賴，略過安裝套件及 add 步驟。

```sh
npm ci
npm install @capacitor/ios@8
npm run build:native
npx cap add ios
npx cap sync ios
npx cap open ios
```

1. 在 Xcode Settings → Accounts 登入自己的 Apple Account。連接 iPhone 並按提示信任電腦。依提示啟用「設定 → 私隱與保安 → 開發者模式」，重新開機並確認。
2. 選 App target → Signing & Capabilities，啟用 Automatically manage signing，Team 選自己的 Personal Team。Bundle Identifier 使用自己的唯一識別碼，避免與其他已登記 App 重複。
3. 選實體 iPhone 作為目的地，按 Run。若手機要求信任開發者，只信任自己的簽署。免費簽署的描述檔有效期一般為 7 日，到期再從 Xcode 建置安裝。
4. 修改 Vue 程式後，重新執行 npm run build:native 和 npx cap sync ios，再按 Run。

### 交給同事試裝

- **TestFlight** 適合多人測試。加入 Apple Developer Program，透過 Xcode Archive 上傳 App Store Connect，邀請測試者使用 TestFlight。每個建置可測試最多 90 日，外部測試可能需要 Beta App Review，無須公開上架。
- **Ad Hoc** 適合已知裝置的小組。付費開發者收集測試機 UDID，登記裝置並以對應分發描述檔簽署 IPA，再透過 Apple Configurator 等方式安裝。單獨將未簽署 IPA 傳到手機無法直接安裝。

參考 [Apple 會籍比較](https://developer.apple.com/support/compare-memberships/)、[TestFlight](https://developer.apple.com/testflight/)、[Ad Hoc 描述檔](https://developer.apple.com/help/account/provisioning-profiles/create-an-ad-hoc-provisioning-profile/) 和 [Capacitor iOS](https://capacitorjs.com/docs/ios)。
