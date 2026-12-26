// 多個工具共用一個原生 dialog。先更新 sheet 並等待 Vue 渲染，再開啟彈窗及捲回頂部。
import { nextTick, ref } from 'vue'
import { money } from '@/core/stamp/lease'
import { useStamp } from '@/stores/stamp'
import { useDialogViewport } from '@/composables/useDialogViewport'

export function useWorkDialogs(store) {
  const stamp = useStamp()
  const sheet = ref('')
  const dialog = ref()
  const titles = {
    docs: '租約文件核對',
    scan: '相片辨識',
    rental: '租務行政',
    intake: '資料收集',
    fees: '租務簽約費用',
    get stamp() {
      return stamp.result.error ? '租約釐印費計算機' : '釐印費估算 · ' + money(stamp.result.total)
    },
    combined: '合併訊息',
    people: '相關人士',
    guide: '使用指南',
    apple: '將 EstateFlow 加入主畫面',
    message: 'WhatsApp 訊息',
    get resources() {
      return store.config.company + '官方資源'
    },
    end: '結束工作',
    blockers: '交接前須處理',
  }
  async function show(name) {
    sheet.value = name
    await nextTick()
    dialog.value.showModal()
    dialog.value.scrollTop = 0
  }
  function close() {
    dialog.value.close()
    sheet.value = ''
  }
  useDialogViewport(dialog, sheet)
  return { sheet, dialog, titles, show, close }
}
