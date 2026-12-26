// 服務總表。鍵名識別辦理流程，utility 識別水、電或煤氣，paths 則列出同一流程可選的申請途徑。
import { lifecycle } from './lifecycle.js'
import { messagesFor } from './shared/index.js'
import * as electric from './hke/transfer/index.js'
import clp from './clp/checklist.json' with { type: 'json' }
import clpMessages from './clp/messages.json' with { type: 'json' }
import water from './water/checklist.json' with { type: 'json' }
import waterMessages from './water/messages.json' with { type: 'json' }
import gas from './gas/checklist.json' with { type: 'json' }
import gasMessages from './gas/messages.json' with { type: 'json' }

export const services = {
  hke: {
    utility: 'electric',
    label: '港燈',
    title: '港燈電力賬戶轉名',
    company: '港燈',
    billing: {
      賬單語言: ['中文', '英文', '其他已確認安排'],
      電子賬單: ['電郵收取', '另按港燈確認安排'],
      加寄紙本電費單: ['需要', '不需要'],
      電郵內的供電地址: ['顯示', '隱藏', '不適用'],
      自動轉賬意向: ['有意申請，另辦授權', '不需要'],
      按金安排: ['已了解按金及繳付安排', '已確認不適用'],
    },
    checklist: electric.checklist,
    messages: messagesFor(electric.messages),
  },
  clp: {
    utility: 'electric',
    label: '中電',
    title: '中電住宅電力轉名',
    company: '中電',
    billing: { 按金及賬單: ['已確認繳付及收取安排', '已確認不適用'] },
    checklist: clp,
    messages: messagesFor(clpMessages),
    question: '中電轉名辦理方式',
    apply: 'https://www.clp.com.hk/services/zh/move-in-landing',
    applyPaths: ['self', 'agent'],
    applyLabel: '中電網上申請',
    guide:
      'https://www.clp.com.hk/zh/residential/open-electricity-account-residential/apply-electricity-name-transfer',
    description:
      '適用於已有電錶的個人住宅轉名。中電建議客戶自行申請。新裝電錶、重新接駁或更改負荷請先向中電查詢。',
    paths: {
      self: {
        label: '客戶自行申請',
        hint: '客戶自行用網站或 App 登入中電 One，完成身份驗證及申請。毋須安裝 App。',
      },
      agent: {
        label: '地產代理代交',
        hint: '獲同意後以代理自己的中電 One 代交。客戶要查收驗證電郵並登入完成申請。一次性電郵不能重發，如確實未收到須重新申請。',
        guide:
          'https://www.clp.com.hk/zh/help-support/open-close-electricity-account/agents-move-in',
      },
      paper: {
        label: '紙本申請 · 郵寄或交回服務中心',
        hint: '按住宅表格星號填寫，簽署後按第 2 頁指示交回。手提電話必填。',
        form: 'https://www.clp.com.hk/content/dam/clphk/documents/customer-service-site/download-forms-site/zh-electricity-supply-application-form-residential.pdf',
      },
      centre: {
        label: '電話或親臨客戶服務中心',
        hint: '致電 2678 2678 或到客戶服務中心提出申請，按中電要求核實身份及補交證明。',
      },
    },
  },
  water: {
    utility: 'water',
    description:
      '一般住宅開戶先分清新住戶承接、首次供水或重新接駁。獨立水錶分間單位、公司或非住宅申請請先參閱水務署指引。如未能聯絡前戶，請直接向水務署查詢。',
    applyLabel: '水務署網上承接帳戶',
    applyPaths: ['online', 'closed'],
    label: '水務',
    title: '水務署承接帳戶（開戶／轉名）',
    company: '水務署',
    billing: {
      接收帳單方式: ['電郵', '其他已確認安排'],
      帳單語言: ['中文', '英文'],
      保證書及按金: ['已確認適用安排', '已確認不適用'],
    },
    checklist: water,
    messages: messagesFor(waterMessages),
    question: '水務開戶或轉名方式',
    guide:
      'https://www.wsd.gov.hk/tc/customer-services/manage-account-and-water-bills/taking-up-or-closure-of-accounts/change-of-consumership/index.html',
    apply: 'https://www.esd.wsd.gov.hk/esd/aws/takeUp/init.do?pageFlag=1&USER_LANG=LANG_TC',
    paths: {
      online: {
        label: '新住戶開戶 · 已供水，個人網上申請',
        hint: '網上承接限個人名義申請住宅用水或沖廁用水，請先確認資格。',
      },
      joint: {
        label: '與前戶共同轉名',
        hint: '雙方核對水錶及生效日期，共同填寫 WWO 1145。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/content_1665/wwo1145.pdf',
      },
      closed: {
        label: '開戶 · 前戶已申請結束，水錶尚在',
        hint: '可用 WWO 1。已有食水供應的個人住宅或沖廁用戶亦可網上申請。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/content_1285/WWO1%20C%20Rev%20202509.pdf',
      },
      first: {
        noMeter: true,
        label: '首次開戶 · 未曾供水或裝錶',
        hint: '請先向管理處或發展商確認是否已裝錶及供水，再向水務署確認首次申請途徑、文件及費用。已供水請改選承接。',
      },
      removed: {
        label: '重新接駁 · 曾供水，現已停水或拆錶',
        hint: '使用 WWO 542 申請供水，向水務署確認接駁及費用。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/share/pdf/wwo542c.pdf',
      },
    },
  },
  gas: {
    utility: 'gas',
    description:
      '住宅開戶須備妥身份證明及完整租約或臨時買賣合約副本。由客戶直接向煤氣公司提供文件。',
    applyLabel: '煤氣公司網上客戶中心',
    label: '煤氣',
    title: '住宅煤氣開戶',
    company: '煤氣公司',
    billing: { 住宅按金: ['已確認繳付安排', '已確認不適用'] },
    checklist: gas,
    messages: messagesFor(gasMessages),
    question: '煤氣接駁狀況',
    guide: 'https://www.towngas.com/tc/household/customer-services/open-close-account/',
    apply: 'https://eservice.towngas.com/zh-HK/Home/Index',
    paths: {
      connected: {
        label: '已接駁煤氣',
        hint: '交接可留空錶讀數。有照片請按要求上載最新煤氣錶度數照片，沒有照片請查看可用的上門安排。',
      },
      connect: { label: '尚未接駁煤氣', hint: '先確認能否接駁煤氣，按需要預約技術員上門。' },
    },
  },
}
// 先建立四個基本服務，再讓衍生流程沿用供應商名稱、類別及相關設定。
Object.assign(services, lifecycle(services))
