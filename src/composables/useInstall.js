// 管理瀏覽器提供的安裝提示和已安裝狀態。iPhone 手動加入主畫面的步驟見 AppleInstallGuide。
import { onMounted, onUnmounted, ref, shallowRef } from 'vue'

export function useInstall() {
  const prompt = shallowRef(null)
  const installed = ref(
    window.matchMedia('(display-mode: standalone)').matches || !!navigator.standalone,
  )

  function available(event) {
    event.preventDefault()
    prompt.value = event
  }
  function complete() {
    installed.value = true
    prompt.value = null
  }
  async function install() {
    const event = prompt.value
    if (!event) return
    prompt.value = null
    try {
      await event.prompt()
    } catch {
      // The browser may withdraw the prompt. Manual instructions remain available.
    }
  }
  onMounted(() => {
    window.addEventListener('beforeinstallprompt', available)
    window.addEventListener('appinstalled', complete)
  })
  onUnmounted(() => {
    window.removeEventListener('beforeinstallprompt', available)
    window.removeEventListener('appinstalled', complete)
  })
  return { prompt, installed, install }
}
