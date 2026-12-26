// 集中處理工作步驟、服務切換、返回及開啟訊息。guided 區分引導流程與直接核對，overview 控制總覽與單項清單。
import { computed, nextTick, ref } from 'vue'

export function useWorkNavigation({ store, show, close }) {
  const page = ref('home')
  const guided = ref(false)
  const overview = ref(false)
  const situation = ref()
  const tracker = ref()
  const panel = ref()
  const result = computed(() => store.result)
  const tabs = computed(() =>
    Object.fromEntries(
      Object.entries(store.available).filter(([id]) =>
        guided.value ? store.bundle.ids.includes(id) : id !== 'hkeNew',
      ),
    ),
  )
  function navigate(name) {
    page.value = name
    window.scrollTo(0, 0)
  }
  function start(out) {
    store.direction(out)
    guided.value = true
    navigate('picker')
  }
  function step(i) {
    const b = store.bundle
    if (i === 0) return navigate('picker')
    if (!b.ids.length) return
    if (i === 3) return combined()
    const id = i === 2 ? b.entries.find((e) => !e.result.ready)?.work.service : b.ids[0]
    switchService(id || b.ids[0])
    overview.value = i === 1
  }
  function back() {
    if (page.value === 'home') return false
    if (page.value === 'work' && guided.value && !overview.value) step(1)
    else navigate('home')
    return true
  }
  function changeTarget(input) {
    if (window.confirm('切換服務將清除未套用的內容和相片，已套用資料會保留。繼續？'))
      store.select(input.value)
    else input.value = store.work.service
  }
  function fromDesk(id, row) {
    guided.value = false
    openItem(id, row)
  }
  function changeDirection(out) {
    guided.value = false
    store.direction(out)
    overview.value = true
  }
  function combined() {
    const b = store.bundle
    b.reviewed = false
    if (!b.draft || (b.ready && b.stale && !b.draft.edited)) {
      if (b.ready) {
        b.mode = 'handoff'
        b.recipient = 'p4'
      } else if (b.mode === 'request' && !b.proposed) b.recipient = 'p1'
      b.generate()
    }
    show('combined')
  }
  // 等待服務切換完成才展開目標，否則元件參照可能仍指向上一張清單。
  async function openItem(id, row) {
    switchService(id)
    if (row) {
      await nextTick()
      if (row === 'progress') tracker.value.expand()
      else panel.value.expand(row)
    }
  }
  function choosePath(id, input) {
    const work = store.work
    if (
      ((work.path &&
        (work.tracking.stage !== 'draft' ||
          work.tracking.issue ||
          work.tracking.followOn ||
          work.tracking.visit ||
          work.reading ||
          Object.keys(work.records).length ||
          Object.keys(work.bill).length)) ||
        (store.config.paths[id]?.noMeter && work.reading)) &&
      !window.confirm('轉換辦理方式會重設相關核對、申請電話、進度、預約、讀數及賬單。繼續？')
    ) {
      if (input) input.value = work.path
      return
    }
    store.choose(id)
  }
  function switchService(id) {
    page.value = 'work'
    overview.value = false
    window.scrollTo(0, 0)
    if (id === store.work.service) return
    store.select(id)
    panel.value?.reset()
  }
  // 返回首頁可以繼續工作。只有確認結束才經這條路徑清空各服務、費用及租務資料。
  function end() {
    close()
    panel.value?.reset()
    overview.value = false
    store.reset()
    guided.value = false
    navigate('home')
    window.scrollTo(0, 0)
  }
  function jump(target) {
    close()
    if (target === 'path') situation.value.focus()
    else if (target === 'people') show('people')
    else panel.value.expand(target)
  }
  function closeAndNext() {
    close()
    next()
  }
  function next() {
    if (store.config.paths && !store.pathInfo) return situation.value.focus()
    if (!store.work.applicant) return show('people')
    if (result.value.ready) return message()
    panel.value.expand(result.value.rows.find((row) => row.required && !row.complete).id)
  }
  function message(mode) {
    if (mode) {
      store.mode = mode
      store.recipient = store.work.controller || store.work.applicant || 'p1'
    } else if (result.value.ready && (!store.draft || store.stale)) {
      store.mode = 'handoff'
      store.recipient = 'p4'
    }
    if (store.mode === 'verification' && store.work.controller)
      store.recipient = store.work.controller
    if (!store.draft && store.mode === 'request' && !store.proposed) {
      store.recipient = store.recipient === 'p2' ? 'p1' : 'p2'
    }
    if (!store.draft && store.proposed) store.generate()
    show('message')
  }
  return {
    page,
    guided,
    overview,
    situation,
    tracker,
    panel,
    result,
    tabs,
    navigate,
    start,
    step,
    back,
    changeTarget,
    fromDesk,
    changeDirection,
    combined,
    openItem,
    choosePath,
    switchService,
    next,
    message,
    end,
    jump,
    closeAndNext,
  }
}
