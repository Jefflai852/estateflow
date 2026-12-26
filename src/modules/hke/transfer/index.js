// 港燈一般轉名的清單、訊息與官方連結由這裏匯出。新供電和終止賬戶的差異見 lifecycle.js。
export { default as checklist } from './checklist.json' with { type: 'json' }
export { default as messages } from './messages.json' with { type: 'json' }

export const official = {
  guide: 'https://www.hkelectric.com/zh/customer-services/electricity-account-management/move-in',
  apply: 'https://aol.hkelectric.com/eform/aol#/eforms/appl?lang=zh-HK',
  form: 'https://www.hkelectric.com/documents/en/CustomerServices/Documents/Application%20for%20Supply%20Transfer%20Form.pdf',
}
