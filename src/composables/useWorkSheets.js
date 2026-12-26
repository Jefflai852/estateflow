// 用 sheet 名稱查找彈窗內容。props 把資料交給子元件，on 把子元件事件接回首頁操作。
import { computed } from 'vue'
import AppleInstallGuide from '@/components/home/AppleInstallGuide.vue'
import BlockersSheet from '@/components/home/BlockersSheet.vue'
import EndWorkSheet from '@/components/home/EndWorkSheet.vue'
import IntakeSheet from '@/components/home/IntakeSheet.vue'
import LeaseDocsSheet from '@/components/home/LeaseDocsSheet.vue'
import CombinedMessage from '@/components/messaging/CombinedMessage.vue'
import MessagePanel from '@/components/messaging/MessagePanel.vue'
import ResourcesPanel from '@/components/resources/ResourcesPanel.vue'
import UserGuide from '@/components/resources/UserGuide.vue'
import PeopleFields from '@/components/session/PeopleFields.vue'
import RentalPanel from '@/components/session/RentalPanel.vue'
import SigningFees from '@/components/session/SigningFees.vue'
import StampCalculator from '@/components/session/StampCalculator.vue'

// intake 與 scan 共用同一個元件實例：IntakePanel 仍以服務 id 為 key，
// 因此兩者互換只會更新 scan prop，不會重置表單狀態。
const intakeSheet = {
  component: IntakeSheet,
  props: ({ sheet, store, page }) => ({
    scan: sheet.value === 'scan',
    service: store.work.service,
    showService: page.value !== 'work',
  }),
  on: ({ changeTarget }) => ({ 'change-target': changeTarget }),
}

// sheet 名稱 → 元件、props 與事件的資料驅動註冊表。
const workSheets = {
  docs: { component: LeaseDocsSheet },
  scan: intakeSheet,
  rental: { component: RentalPanel },
  intake: intakeSheet,
  fees: { component: SigningFees, on: ({ show }) => ({ stamp: () => show('stamp') }) },
  stamp: { component: StampCalculator },
  combined: { component: CombinedMessage },
  people: { component: PeopleFields, on: ({ close }) => ({ close }) },
  guide: {
    component: UserGuide,
    props: ({ installed, prompt, native }) => ({
      installed: installed.value || native,
      canInstall: !!prompt.value,
    }),
    on: ({ show, install }) => ({ apple: () => show('apple'), install }),
  },
  apple: { component: AppleInstallGuide, props: ({ homeUrl }) => ({ homeUrl }) },
  message: { component: MessagePanel },
  resources: { component: ResourcesPanel },
  end: { component: EndWorkSheet, on: ({ close, end }) => ({ cancel: close, confirm: end }) },
  blockers: {
    component: BlockersSheet,
    props: ({ result }) => ({
      blockers: result.value.blockers,
      remaining: result.value.total - result.value.count,
    }),
    on: ({ jump, closeAndNext }) => ({ jump, next: closeAndNext }),
  },
}

export function useWorkSheets(context) {
  return computed(() => {
    const entry = workSheets[context.sheet.value]
    if (!entry) return null
    return {
      component: entry.component,
      props: entry.props?.(context) ?? {},
      on: entry.on?.(context) ?? {},
    }
  })
}
