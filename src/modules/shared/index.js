// 按訊息用途把各機構的開場白配上共用選單標籤。角色代碼及中英文名稱見 parties.json。
export { default as parties } from './parties.json' with { type: 'json' }
import labels from './message-labels.json' with { type: 'json' }

export function messagesFor(intros) {
  return Object.fromEntries(
    Object.entries(intros).map(([key, intro]) => [key, { ...labels[key], intro }]),
  )
}
