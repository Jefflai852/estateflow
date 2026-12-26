// 跨服務的操作入口。畫面讀取目前服務的資料，總覽則透過 sessionFor(id) 直接操作指定服務。
import { newTracking } from '@/core/admin/tracking'
import { useRental } from './rental'
import { useFees } from './fees'
import { computed, reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { services } from '@/modules/services'
import { useStamp } from './stamp'
import { createBundle } from './bundle'
import { createSession } from './session'

export const useTransfer = defineStore('transfer', () => {
  const stamp = useStamp(),
    fees = useFees()
  const rental = useRental()
  watch(
    () => stamp.form.signed,
    () => {
      rental.stamped = ''
    },
    { flush: 'sync' },
  )
  const selected = ref('hke')
  // 預先為每項服務建立獨立狀態，切換分頁只更改 selected，返回時仍能接續核對。
  const sessions = reactive(
    Object.fromEntries(Object.keys(services).map((id) => [id, createSession(id)])),
  )
  function options(out) {
    return Object.keys(services).filter((id) => Boolean(services[id].outbound) === out)
  }
  // 入住與遷出分開保存人員、文件和合併草稿，避免將新租客的資料用於原登記人結戶。
  const inbound = createBundle(sessions, options(false))
  const outbound = createBundle(sessions, options(true))
  const movingOut = computed(() => Boolean(services[selected.value].outbound))
  const available = computed(() =>
    Object.fromEntries(options(movingOut.value).map((id) => [id, services[id]])),
  )
  const bundle = computed(() => (movingOut.value ? outbound : inbound))
  function direction(out) {
    if (out === movingOut.value) return
    select((out ? outbound : inbound).ids[0] || (out ? 'hkeOut' : 'hke'))
  }
  const active = computed(() => sessions[selected.value])
  const config = computed(() => services[selected.value])
  const pathInfo = computed(() => config.value.paths?.[active.value.work.path])
  function select(id) {
    if (!Object.hasOwn(services, id) || id === selected.value) return
    active.value.reviewed = false
    bundle.value.reviewed = false
    selected.value = id
  }
  // 快速表格可傳入另一項服務的鍵，所以要從 sessions[service] 取資料，不能假設是目前分頁。
  function choose(id, service = selected.value) {
    const session = sessions[service]
    if (session.work.path === id || (id && !Object.hasOwn(services[service].paths, id))) return
    if (session.work.path) {
      const w = session.work
      w.tracking = newTracking()
      // Keep the property and applicant across routes. Discard route-specific contacts.
      for (const field of [
        'agentEmail',
        'agentPhone',
        'applicationPhone',
        'readOn',
        'time',
        'visitPreference',
        'note',
        'billing',
        'billEmail',
      ])
        delete w.records[field]
      session.setStatus('contact', 'missing')
      session.work.reading = ''
      session.work.bill = {}
      session.setStatus('billing', 'missing')
    }
    if (services[service].paths?.[id]?.noMeter) {
      session.work.reading = ''
      delete session.work.records.meter
      delete session.work.records.readOn
    }
    if (service === 'clp' && session.work.path === '' && id === 'agent') {
      delete session.work.records.applicationPhone
      session.setStatus('contact', 'missing')
    }
    session.work.path = id
    session.scope = []
    for (const row of services[service].checklist) {
      if (row.path || row.id === 'account' || (row.id === 'reading' && !session.work.reading)) {
        session.work.items[row.id].status = 'missing'
        session.work.items[row.id].reason = ''
      }
    }
  }
  // key 可以是一般角色 p1、p2，也可以是指定人士的代號。只有後者附帶可複製的個人資料。
  function assign(service, key) {
    const person = bundle.value.people.find((p) => p.id === key)
    const session = sessions[service]
    if (
      !session ||
      !Object.hasOwn(available.value, service) ||
      (!person && !['', 'p1', 'p2'].includes(key))
    )
      return
    if (person) {
      session.changeApplicant(person.role, person.id)
      session.receive(person.records)
    } else session.changeApplicant(key)
  }
  function reset() {
    for (const session of Object.values(sessions)) session.reset()
    rental.reset()
    stamp.reset()
    fees.reset()
    inbound.reset()
    outbound.reset()
    if (movingOut.value || selected.value === 'hkeNew') selected.value = 'hke'
  }
  // 雙向代理讓 v-model 每次讀寫都指向當前服務，避免切換後仍修改上一個服務。
  function field(key) {
    return computed({
      get: () => active.value[key],
      set: (value) => {
        active.value[key] = value
      },
    })
  }
  // Every active-session action has the same forwarding shape.
  const actions = Object.fromEntries(
    [
      'followUp',
      'setBill',
      'undo',
      'checkMany',
      'arrange',
      'verify',
      'setStatus',
      'changeProvider',
      'changeDate',
      'changeApplicant',
      'changeController',
      'resetVerification',
      'formatDraft',
      'fillAnswer',
      'generate',
      'edit',
    ].map((name) => [name, (...args) => active.value[name](...args)]),
  )
  return {
    config,
    assign,
    pathInfo,
    select,
    choose,
    reset,
    bundle,
    movingOut,
    direction,
    available,
    personLabel: (id) =>
      (services[id].outbound ? outbound : inbound).aliasFor(sessions[id].work.person),
    included: (id) => inbound.ids.includes(id) || outbound.ids.includes(id),
    sessionFor: (id) => sessions[id],
    ...actions,
    // 更新提示會讀取這個旗標。即使未展開清單，單獨填過租務或費用工具也需要保護。
    started: computed(
      () =>
        Object.keys(inbound.documents).length > 0 ||
        Object.keys(outbound.documents).length > 0 ||
        rental.started ||
        fees.started ||
        stamp.started ||
        Boolean(
          inbound.people.length ||
          outbound.people.length ||
          inbound.address ||
          outbound.address ||
          inbound.ids.length ||
          inbound.draft ||
          outbound.ids.length ||
          outbound.draft,
        ) ||
        Object.values(sessions).some((s) => s.started),
    ),
    work: computed(() => active.value.work),
    result: computed(() => active.value.result),
    draft: computed(() => active.value.draft),
    stale: computed(() => active.value.stale),
    proposed: computed(() => active.value.proposed),
    canShare: computed(() => active.value.canShare),
    language: field('language'),
    mode: field('mode'),
    recipient: field('recipient'),
    scope: field('scope'),
    reviewed: field('reviewed'),
    canUndo: computed(() => active.value.canUndo),
  }
})
