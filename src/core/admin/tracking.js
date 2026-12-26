// 辦理進度與清單核對分開記錄。由同一組提交日期、異常和預約資料推算待辦及行政交接文字。
import { validDate } from '../rules/evaluate'
import { hkTime } from './tenancy'

export function newTracking() {
  return {
    stage: 'draft',
    submitted: '',
    effective: '',
    reference: '',
    issue: '',
    owner: '行政人員',
    followOn: '',
    visit: '',
    first: '',
    backup: '',
    visitDay: '',
    start: '',
    end: '',
    access: '',
  }
}
export const visitLabels = {
  pending: '申請時查詢時段',
  full: '時段已滿，待改期',
  booked: '機構已確認',
  done: '已完成上門',
  none: '毋須上門',
}
export const issues = {
  documents: '待補交文件',
  contact: '聯絡資料待核實',
  mismatch: '資料不符',
  email: '未收到驗證電郵',
  rejected: '申請被退回',
  unavailable: '未能入屋',
  other: '其他異常',
}
export function stages(work) {
  return {
    draft: '準備資料',
    ...(work.service === 'clp' && work.path === 'agent'
      ? { client: '已代交，待客戶完成驗證', verified: '客戶已完成申請，待中電受理' }
      : { submitted: '已提交，待受理' }),
    review: '待機構批核',
    effective: '已確認生效',
    cancelled: '已取消',
  }
}
export const clpOnline = (work) => work.service === 'clp' && ['self', 'agent'].includes(work.path)
export function visitRequired({ service, path }) {
  return service === 'gasOut' || service === 'hkeNew' || (service === 'gas' && path === 'connect')
}
export function booked(t) {
  return t.visit === 'booked' && validDate(t.visitDay) && t.start && t.end && t.start < t.end
}
// 中電網上補件提醒從實際提交日計算，不能借用客戶希望生效的日期。
export function deadlineFor(work) {
  const t = work.tracking
  if (
    !clpOnline(work) ||
    t.issue !== 'documents' ||
    !['client', 'verified', 'submitted', 'review'].includes(t.stage) ||
    !validDate(t.submitted) ||
    t.submitted > hkTime().slice(0, 10)
  )
    return ''
  const day = new Date(t.submitted)
  day.setUTCDate(day.getUTCDate() + 7)
  return day.toISOString().slice(0, 10)
}
export function trackingError(work, now = hkTime().slice(0, 10)) {
  const t = work.tracking
  if (!t) return ''
  if (!Object.hasOwn(stages(work), t.stage)) return '請按辦理途徑重新選擇進度。'
  if (t.stage === 'cancelled') return ''
  if (t.submitted && (!validDate(t.submitted) || t.submitted > now))
    return '請填寫實際提交日期，不可遲於今日。'
  if (['client', 'verified', 'submitted', 'review'].includes(t.stage) && !t.submitted)
    return '請填寫實際提交日期，不可遲於今日。'
  if (t.visit === 'booked' && !booked(t))
    return '請填寫機構確認的日期及完整時段，結束時間須在開始之後。'
  if (t.stage === 'effective') {
    if (!validDate(t.effective)) return '請填寫機構確認的生效日期。'
    if (t.issue || ['pending', 'full'].includes(t.visit))
      return '仍有異常或上門安排待跟進，請先處理。'
  }
  return ''
}
// 工作台與交接文字共用這份待辦。沒有指定日期的任務仍可顯示在工作進度。
export function followUps(work) {
  const t = work.tracking
  if (!t || t.stage === 'cancelled') return []
  const tasks = []
  const add = (label, date = t.followOn) => tasks.push({ label, date, owner: t.owner })
  const error = trackingError(work)
  if (error) add(error)
  if (t.issue) add(issues[t.issue], deadlineFor(work) || t.followOn)
  if (t.stage === 'client') add('提醒客戶查收中電電郵並完成申請')
  if (['verified', 'submitted', 'review'].includes(t.stage)) add('向機構查詢辦理進度')
  if (t.visit === 'full') add('時段已滿，另選可用時段')
  else if (t.visit === 'pending' || (!t.visit && visitRequired(work) && t.stage !== 'effective'))
    add('確認上門需要及可用時段')
  if (booked(t)) add('安排開門 · ' + t.start + '–' + t.end, t.visitDay)
  if (t.followOn && !tasks.some((task) => task.date === t.followOn)) add('按期跟進')
  return tasks
}
export function progressLines(work) {
  const t = work.tracking
  if (!t) return []
  if (t.stage === 'cancelled') return ['申請已取消，請先核實是否重新申請。']
  const error = trackingError(work)
  const lines = ['辦理進度：' + (error ? '待核實' : stages(work)[t.stage])]
  if (t.stage !== 'draft' && validDate(t.submitted)) lines.push('提交日期：' + t.submitted)
  if (t.stage === 'effective' && !error) lines.push('機構確認生效日期：' + t.effective)
  if (booked(t)) lines.push('已確認上門：' + t.visitDay + ' ' + t.start + '–' + t.end)
  else if (t.visit && t.visit !== 'booked') lines.push('上門安排：' + visitLabels[t.visit])
  if (['pending', 'full'].includes(t.visit)) {
    if (t.first) lines.push('首選（未預約）：' + t.first.replace('T', ' '))
    if (t.backup) lines.push('後備（未預約）：' + t.backup.replace('T', ' '))
  }
  if (t.access && t.visit && t.visit !== 'none') lines.push('開門安排：' + t.access)
  for (const task of followUps(work))
    lines.push([task.owner, task.label, task.date].filter(Boolean).join(' · '))
  return lines
}
