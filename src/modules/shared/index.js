export { default as parties } from './parties.json' with { type: 'json' }
import labels from './message-labels.json' with { type: 'json' }

export function messagesFor(intros) {
  return Object.fromEntries(
    Object.entries(intros).map(([key, intro]) => [key, { ...labels[key], intro }]),
  )
}
