// Android 返回鍵依次關閉彈窗、返回上一層或最小化。系統分享前再檢查草稿是否可分享。
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Share } from '@capacitor/share'
import { onMounted, onUnmounted } from 'vue'

export const native = Capacitor.isNativePlatform()

export function useAndroidBack(sheet, close, goBack) {
  if (Capacitor.getPlatform() !== 'android') return
  let listener
  onMounted(() => {
    listener = App.addListener('backButton', () => {
      if (sheet.value) close()
      else if (!goBack?.()) App.minimizeApp()
    })
  })
  onUnmounted(async () => (await listener)?.remove())
}

export async function shareDraft(store) {
  if (!store.canShare) return ''
  try {
    await Share.share({ text: store.draft.text, dialogTitle: '選擇 WhatsApp 及收件人' })
    return ''
  } catch (error) {
    return error.message === 'Share canceled'
      ? ''
      : '未能開啟分享選單，請複製訊息再到 WhatsApp 貼上。'
  }
}
