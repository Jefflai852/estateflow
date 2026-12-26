// 填寫版和簡潔版共用同一組問題與答案。轉成 WhatsApp 純文字時才決定分隔符和空白提示。
export function replyForm(intro, items, language = 'zh') {
  if (!items.length) return ''
  return {
    intro,
    language,
    items: items.map((value) => ({
      ...(typeof value === 'string' ? { question: value } : value),
      answer: '',
    })),
  }
}
export function messageText(content) {
  if (typeof content === 'string') return content
  const en = content.language === 'en'
  return [
    content.intro,
    ...(content.compact
      ? ['']
      : en
        ? ['Fill in the blanks or reply by number.', '', 'Question | Reply']
        : ['請複製填寫空位，或按編號回覆。', '', '待確認項目｜回覆']),
    ...content.items.map(({ question, answer }, i) => {
      const value = answer.trim()
      const suffix = content.compact
        ? value
          ? (en ? ' — ' : '：') + value
          : ''
        : (en ? ' | ' : '｜') + (value || (en ? '___' : '＿＿＿'))
      return i + 1 + '. ' + question + suffix
    }),
    '',
    en
      ? 'Submit documents directly to the utility. Please do not send ID numbers, bank details or verification codes.'
      : '證明文件請直接交予相關機構，請勿傳送證件號碼、銀行資料或驗證碼。',
  ].join('\n')
}
// 逐項複製問題，讓使用者填答案時不會改到由規則產生的原始建議。
export function newDraft(content) {
  const text = messageText(content)
  return typeof content === 'string'
    ? { text, edited: false }
    : {
        text,
        edited: false,
        form: { ...content, items: content.items.map((item) => ({ ...item })) },
      }
}
export function updateAnswer(draft, index, value) {
  if (!draft?.form?.items[index]) return
  draft.form.items[index].answer = value
  draft.text = messageText(draft.form)
  draft.edited = true
}
