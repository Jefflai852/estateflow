import { messagesFor } from './shared/index.js'
import * as electric from './hke/transfer/index.js'
import water from './water/checklist.json' with { type: 'json' }
import waterMessages from './water/messages.json' with { type: 'json' }
import gas from './gas/checklist.json' with { type: 'json' }
import gasMessages from './gas/messages.json' with { type: 'json' }

export const services = {
  hke: {
    label: '港燈',
    title: '港燈電力賬戶轉名',
    company: '港燈',
    checklist: electric.checklist,
    messages: messagesFor(electric.messages),
  },
  water: {
    label: '水務',
    title: '水務署承接帳戶',
    company: '水務署',
    checklist: water,
    messages: messagesFor(waterMessages),
    question: '供水及前戶狀況',
    guide:
      'https://www.wsd.gov.hk/tc/customer-services/manage-account-and-water-bills/taking-up-or-closure-of-accounts/change-of-consumership/index.html',
    apply: 'https://www.esd.wsd.gov.hk/esd/aws/takeUp/init.do?pageFlag=1&USER_LANG=LANG_TC',
    paths: {
      online: {
        label: '已有食水供應，個人網上申請',
        hint: '網上承接限個人名義申請住宅用水或沖廁用水，請先確認資格。',
      },
      joint: {
        label: '與前戶共同轉名',
        hint: '雙方核對水錶及生效日期，共同填寫 WWO 1145。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/content_1665/wwo1145.pdf',
      },
      closed: {
        label: '前戶已申請結束，水錶尚在',
        hint: '可用 WWO 1。已有食水供應的個人住宅或沖廁用戶亦可網上申請。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/content_1285/WWO1%20C%20Rev%20202509.pdf',
      },
      removed: {
        label: '無供水或水錶已拆除',
        hint: '使用 WWO 542 申請供水，向水務署確認接駁及費用。',
        form: 'https://www.wsd.gov.hk/filemanager/tc/share/pdf/wwo542c.pdf',
      },
    },
  },
  gas: {
    label: '煤氣',
    title: '住宅煤氣開戶',
    company: '煤氣公司',
    checklist: gas,
    messages: messagesFor(gasMessages),
    question: '煤氣接駁狀況',
    guide: 'https://www.towngas.com/tc/household/customer-services/open-close-account/',
    apply: 'https://eservice.towngas.com/zh-HK/Home/Index',
    paths: {
      connected: { label: '已接駁煤氣', hint: '申請時附上最新煤氣錶度數照片，作為開戶度數。' },
      connect: { label: '尚未接駁煤氣', hint: '先確認能否接駁煤氣，按需要預約技術員上門。' },
    },
  },
}
