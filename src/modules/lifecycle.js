// 沿用供應商資料，為港燈新供電及各項遷出結戶建立獨立清單。遷出時要核對原登記人。
import { official } from './hke/transfer/index.js'
import { messagesFor } from './shared/index.js'

function task(id, zh, en, hint, request) {
  return { id, zh, en, hint, request, required: true, subject: 'applicant', provider: 'p1' }
}

const definitions = {
  hkeNew: {
    base: 'hke',
    title: '港燈新開戶（新供電）',
    guide: official.guide,
    apply: official.apply,
    applyLabel: '港燈網上申請',
    description:
      '仍有供電或停電不超過四個月，且裝置及負荷不變，可用一般轉名。首次裝錶或情況不明請先致電港燈 2887 3411。',
    question: '新供電原因',
    paths: {
      changed: {
        label: '電力裝置或負荷有改動',
        hint: '向港燈申請新供電，確認改動及負荷要求，供電前須驗線。',
        form: official.form,
      },
      disconnected: {
        label: '停電超過四個月',
        hint: '申請新供電，供電前須安排驗線，向港燈確認復電條件。',
        form: official.form,
      },
    },
    timing: '核實希望供電日期，實際接駁視乎驗線及港燈安排。',
    visit: task(
      'inspection',
      '驗線及入屋安排',
      'Wiring inspection',
      '向港燈確認驗線、工程文件及入屋安排。交接時列明尚待實際驗線。',
      '驗線及入屋安排',
    ),
  },
  hkeOut: {
    base: 'hke',
    title: '港燈終止賬戶',
    guide:
      'https://www.hkelectric.com/zh/customer-services/electricity-account-management/move-out',
    extra:
      'https://www.hkelectric.com/zh/customer-services/electricity-account-management/deposit-refund',
    description:
      '由登記客戶申請。新客戶成功轉名後舊戶會自動終止，須確認生效日，終止前費用由舊戶負責。',
    question: '港燈結戶方式',
    paths: {
      close: { label: '登記客戶申請終止', hint: '核對終止要求。電錶在室內時須預約入屋抄錶。' },
      transfer: { label: '新客戶接手轉名', hint: '確認新戶轉名生效及舊戶終止安排，避免重複申請。' },
    },
    timing: '核對港燈確認的終止或轉名生效日，未確認前繼續跟進。',
  },
  clpOut: {
    base: 'clp',
    title: '中電終止賬戶',
    guide:
      'https://www.clp.com.hk/zh/residential/close-electricity-account-residential/apply-account-closure',
    extra:
      'https://www.clp.com.hk/zh/residential/close-electricity-account-residential/final-bill-deposit-refund',
    description: '請最少提前 3 個工作天申請，備妥供電地址和賬戶號碼，按中電指示安排最後抄錶。',
    question: '中電結戶途徑',
    paths: {
      member: { label: '使用中電 One', hint: '由客戶自行登入，按所提供選項確認退款方式。' },
      guest: { label: '不使用中電 One', hint: '非中電 One 途徑只以支票退款，核實郵寄地址。' },
    },
    timing: '請最少提前 3 個工作天申請，確認最後用電日期。',
  },
  waterOut: {
    base: 'water',
    title: '水務署結束帳戶',
    guide:
      'https://www.wsd.gov.hk/tc/customer-services/manage-account-and-water-bills/closure-of-accounts/closure-of-accounts-and-refund-of-water-deposit/index.html',
    apply: 'https://www.esd.wsd.gov.hk/esd/aws/giveUp/chooseLogin.do?USER_LANG=LANG_TC',
    applyPaths: ['close'],
    applyLabel: '水務署網上結束帳戶',
    description:
      '用水權終止前 30 日內申請。屋邨或獨立水錶分間單位等特殊情況先查閱指引。扣除欠款後的餘額以劃線支票寄往通訊地址。',
    question: '水務結戶方式',
    paths: {
      close: {
        label: '個別結戶',
        hint: '按資格網上申請或填寫 WWO 243C，確認最後水費單及退款地址。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/content_1286/WWO243C%20(Rev%20Jun%202026).pdf',
      },
      joint: {
        label: '與新戶共同轉名',
        hint: '雙方協定轉名日期及填妥 WWO 1145，避免重複結戶。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/content_1665/wwo1145.pdf',
      },
    },
    timing: '在用水權終止前 30 日內提出申請，核實最後用水日。',
  },
  gasOut: {
    base: 'gas',
    title: '煤氣終止賬戶',
    guide: 'https://www.towngas.com/tc/household/customer-services/open-close-account/',
    apply: 'https://eservice.towngas.com/zh-HK/Home/Index',
    applyLabel: '煤氣公司網上客戶中心',
    description:
      '最少提前 2 個工作天預約技術員上門抄錶及截氣。扣除欠款後的餘款不能退給第三者。查詢 2880 6988。',
    question: '煤氣爐具處理',
    paths: {
      keep: { label: '保留爐具', hint: '預約技術員上門抄錶及截氣，確認有人開門。' },
      remove: { label: '要求拆除爐具', hint: '預約上門抄錶及截氣，另確認須拆除的爐具種類及收費。' },
    },
    timing: '最少提前 2 個工作天預約，確認截氣日期及入屋時段。',
  },
}

export function lifecycle(existing) {
  return Object.fromEntries(
    Object.entries(definitions).map(([id, config]) => {
      const outbound = id !== 'hkeNew'
      const { label, company, utility, billing } = existing[config.base]
      const { title, timing, paths } = config
      const checklist = [
        task(
          'account',
          outbound ? '服務地址及原賬戶' : '供電地址及單位',
          'Service address',
          config.description,
          outbound ? '原賬戶及服務地址是否已核實' : '新供電地址是否已核實',
        ),
        task(
          'date',
          outbound ? '結戶生效日期' : '預計供電日期',
          'Effective date',
          timing,
          outbound ? '結戶生效日期' : '預計供電日期',
        ),
        task(
          'name',
          outbound ? '原登記人姓名' : '新申請人姓名',
          'Name',
          outbound
            ? '由原登記人按賬單及身份證明核對，勿使用新住戶資料。'
            : '按證明核對姓名及拼寫。',
          '本人姓名與證明是否相符',
        ),
        task(
          'contact',
          outbound ? '聯絡及遷出後通訊地址' : '聯絡及通訊資料',
          'Contact',
          '由本人向機構提供電話及有效通訊地址，毋須在此輸入。',
          '聯絡方式及通訊地址',
        ),
        ...Object.entries(paths).map(([key, path]) => ({
          ...task(key, path.label, 'Application route', path.hint, path.label + '的安排'),
          path: key,
        })),
        ...(config.visit ? [config.visit] : []),
        ...(outbound
          ? [
              {
                ...task(
                  'reading',
                  '最後錶讀數',
                  'Final meter reading',
                  config.base === 'water'
                    ? '如安全可於申請日自行抄錶，署方可能估算用量。'
                    : '讀數可留空，最終用量按機構抄錶或結算為準。',
                  '最後錶讀數（如有）',
                ),
                required: false,
              },
            ]
          : []),
        task(
          'billing',
          outbound ? '最後賬單及按金退款' : '賬單及按金',
          'Billing and deposit',
          outbound
            ? '確認結算方式、欠款扣除、退款途徑及收件安排。毋須提供銀行資料。'
            : '確認收取方式、語言、自動轉賬及按金。',
          outbound ? '最後賬單及按金退款安排' : '賬單及按金安排',
        ),
      ]
      return [
        id,
        {
          ...config,
          label,
          company,
          utility,
          outbound,
          checklist,
          billing: outbound
            ? {
                最後賬單: ['已確認收取及清繳安排'],
                按金退款: ['已確認退款途徑及收件安排', '已確認無款項可退'],
              }
            : {
                賬單語言: billing.賬單語言,
                收取方式: ['電子賬單', '郵寄賬單', '其他已確認安排'],
                自動轉賬意向: billing.自動轉賬意向,
                按金安排: billing.按金安排,
              },
          messages: messagesFor({
            request: '你好，請確認以下' + title + '事項：',
            relay: '你好，麻煩向租客確認以下' + title + '事項：',
            handoff: title + '資料已核對，請跟進官方程序。',
          }),
        },
      ]
    }),
  )
}
