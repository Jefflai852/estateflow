// Only construct a form after provider, consent and completion filters run.
export function questions(work, row, combined = false) {
  const fields = {
    hke: {
      account: ['現有電力賬戶號碼是否已核實', '供電地址是否已確認'],
      name: ['中文姓名是否與證明相符', '英文姓名拼寫是否與證明相符'],
      contact: ['聯絡電話是否已確認', '辦理轉名的電郵是否可用'],
      address: ['通訊地址是否已確認'],
      billing: ['賬單語文（中文／英文）', '收取方式（電子／郵寄）', '是否需要自動轉賬'],
    },
    water: {
      account:
        work.path === 'first' || work.path === 'removed'
          ? ['供水地址是否已確認']
          : ['供水地址是否已確認', '水錶編號是否已核實（如有）', '前戶處理情況'],
    },
    gas: { account: ['用氣地址是否已確認', '現時是否已接駁煤氣'] },
    clp: { account: ['供電地址是否已確認', '電錶及現時登記狀況'] },
  }
  let prompts = fields[work.service]?.[row.id] ?? [row.request]
  if (row.request === '聯絡方式及通訊地址') prompts = ['聯絡方式是否已確認', '通訊地址是否已確認']
  if (row.id === 'date') {
    const label = combined ? '生效日期' : row.request
    prompts = [label + (work.date ? '（' + work.date + '）' : '')]
  }
  return prompts.map((prompt) => {
    if (row.reason) return prompt + '（' + row.reason + '，請重新確認）'
    return row.status === 'received' ? '請再核實' + prompt : prompt
  })
}

export function replyForm(intro, items) {
  if (!items.length) return ''
  return { intro, items: items.map((question) => ({ question, answer: '' })) }
}
export function messageText(content) {
  if (typeof content === 'string') return content
  return [
    content.intro,
    ...(content.compact ? [''] : ['請複製填寫空位，或按編號回覆。', '', '待確認項目｜回覆']),
    ...content.items.map(({ question, answer }, i) => {
      const value = answer.trim()
      const suffix = content.compact ? (value ? '：' + value : '') : '｜' + (value || '＿＿＿')
      return i + 1 + '. ' + question + suffix
    }),
    '',
    '證明文件請直接交予相關機構，請勿傳送證件號碼、銀行資料或驗證碼。',
  ].join('\n')
}
export function newDraft(content) {
  const text = messageText(content)
  return typeof content === 'string'
    ? { text, edited: false }
    : {
        text,
        edited: false,
        form: { intro: content.intro, items: content.items.map((item) => ({ ...item })) },
      }
}
export function updateAnswer(draft, index, value) {
  if (!draft?.form?.items[index]) return
  draft.form.items[index].answer = value
  draft.text = messageText(draft.form)
  draft.edited = true
}
