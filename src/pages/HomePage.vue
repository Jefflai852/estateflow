<script setup>
import { services as allServices } from '@/modules/services'
import AdminWorkbench from '@/components/session/AdminWorkbench.vue'
import ServicePicker from '@/components/session/ServicePicker.vue'
import { useRental, documents } from '@/stores/rental'
import ProgressPanel from '@/components/session/ProgressPanel.vue'
import AdminReminders from '@/components/session/AdminReminders.vue'
import RentalPanel from '@/components/session/RentalPanel.vue'
import IntakePanel from '@/components/session/IntakePanel.vue'
import SigningFees from '@/components/session/SigningFees.vue'
import { computed, nextTick, ref, watch } from 'vue'
import {
  Calculator,
  Share,
  SquarePlus,
  BookOpen,
  LogOut,
  Zap,
  PlugZap,
  Droplets,
  Flame,
  ArrowRight,
  ChevronRight,
  UsersRound,
  MessageSquareText,
  TriangleAlert,
  CircleCheck,
  ExternalLink,
  X,
} from '@lucide/vue'
import { useStamp } from '@/stores/stamp'
import { money } from '@/core/stamp/lease'
import { useTransfer } from '@/stores/transfer'

import { parties } from '@/modules/shared'
import ChecklistPanel from '@/components/checklist/ChecklistPanel.vue'
import MessagePanel from '@/components/messaging/MessagePanel.vue'
import StampCalculator from '@/components/session/StampCalculator.vue'
import OverviewPanel from '@/components/session/OverviewPanel.vue'
import CombinedMessage from '@/components/messaging/CombinedMessage.vue'
import PeopleFields from '@/components/session/PeopleFields.vue'
import ResourcesPanel from '@/components/resources/ResourcesPanel.vue'
import ThemeSwitch from '@/components/common/ThemeSwitch.vue'
import UserGuide from '@/components/resources/UserGuide.vue'
import UpdatePrompt from '@/components/feedback/UpdatePrompt.vue'

import { native, useAndroidBack } from '@/composables/useNative'
import { useInstall } from '@/composables/useInstall'
import { useDialogViewport } from '@/composables/useDialogViewport'

const theme = ref()
const rental = useRental()
const page = ref('home')
const guided = ref(false)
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

const { prompt, installed, install } = useInstall()
const appleMobile =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const homeUrl = window.location.origin + '/'
const copyStatus = ref('')
function showApple() {
  copyStatus.value = ''
  show('apple')
}
async function copyHome() {
  try {
    await navigator.clipboard.writeText(homeUrl)
    copyStatus.value = '已複製，請貼到 Safari 網址列。'
  } catch {
    copyStatus.value = '請長按下方網址，手動複製。'
  }
}
const store = useTransfer()
const stamp = useStamp()
const result = computed(() => store.result)
const icons = { hke: Zap, clp: PlugZap, water: Droplets, gas: Flame }
const situation = ref()
const overview = ref(false)
const tabs = computed(() =>
  Object.fromEntries(
    Object.entries(store.available).filter(([id]) =>
      guided.value ? store.bundle.ids.includes(id) : id !== 'hkeNew',
    ),
  ),
)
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
watch(
  () => store.config.title,
  (title) => {
    document.title = title + ' · EstateFlow'
  },
  { immediate: true },
)
const sheet = ref('')
const dialog = ref()
const tracker = ref()
const panel = ref()
const titles = {
  docs: '租約文件核對',
  scan: '相片辨識',
  rental: '租務行政',
  intake: '資料收集',
  fees: '租務簽約費用',
  get stamp() {
    return stamp.result.error ? '租約釐印費計算機' : '釐印費估算 · ' + money(stamp.result.total)
  },
  combined: '合併訊息',
  people: '相關人士',
  guide: '使用指南',
  apple: '將 EstateFlow 加入主畫面',
  message: 'WhatsApp 訊息',
  get resources() {
    return store.config.company + '官方資源'
  },
  end: '結束工作',
  blockers: '交接前須處理',
}
async function show(name) {
  sheet.value = name
  await nextTick()
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}
function close() {
  dialog.value.close()
  sheet.value = ''
}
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
useDialogViewport(dialog, sheet)
useAndroidBack(sheet, close, back)
</script>

<template>
  <header class="site-header">
    <div class="shell topbar">
      <div class="brand"><img src="/estateflow.svg" alt="" width="36" height="36" />EstateFlow</div>
      <span class="brand-sub">香港地產行政助手</span>
      <ThemeSwitch ref="theme" />
      <button class="plain" @click="show('guide')"><BookOpen :size="18" />使用指南</button>
      <button class="btn secondary end" @click="show('end')"><LogOut :size="17" />結束工作</button>
    </div>
  </header>
  <main class="shell">
    <UpdatePrompt v-if="!native" />
    <button
      v-if="appleMobile && !native && !installed"
      class="btn secondary mt-3 w-full"
      @click="showApple"
    >
      <SquarePlus :size="19" /> 加入 iPhone／iPad 主畫面
    </button>
    <AdminReminders
      @open="
        (id, row) => {
          if (row) return fromDesk(id, row)
          if (id) fromDesk(id)
          show('rental')
        }
      "
    />
    <AdminWorkbench
      v-if="['home', 'progress', 'settings'].includes(page)"
      :page="page"
      @page="navigate"
      @start="start"
      @appearance="theme.cycle()"
      @open="fromDesk"
      @tool="show"
    />
    <template v-else>
      <div class="flex gap-3 items-center justify-between">
        <button class="text-link" @click="navigate('home')">‹ 工作台</button>
        <button class="text-link" @click="navigate('progress')">
          工作進度 <ChevronRight :size="15" />
        </button>
      </div>
      <nav v-if="guided" class="steps" aria-label="辦理步驟">
        <button
          v-for="(label, i) in ['選服務', '填資料', '核對', '交接']"
          :key="label"
          :disabled="i > 0 && !store.bundle.ids.length"
          :aria-current="i === (page === 'picker' ? 0 : overview ? 1 : 2) ? 'step' : undefined"
          @click="step(i)"
        >
          {{ i + 1 }} {{ label }}
        </button>
      </nav>
      <ServicePicker v-if="page === 'picker'" @continue="step(1)" />
      <template v-else>
        <div class="flex flex-wrap gap-1 justify-between items-center mt-3">
          <button v-if="!guided" class="text-link" @click="overview = !overview">
            {{ overview ? '返回清單' : '交接總覽' }}<ChevronRight :size="16" />
          </button>
          <button class="text-link" @click="show('intake')">資料收集</button>
          <template v-if="!guided">
            <button class="text-link" @click="show('rental')">租務行政</button>
            <button class="text-link" @click="show('stamp')">
              <Calculator :size="17" />釐印費
            </button>
            <button class="text-link" @click="show('fees')">簽約費用</button>
            <div class="filters" role="group" aria-label="交接類型">
              <button :aria-pressed="!store.movingOut" @click="changeDirection(false)">入住</button>
              <button :aria-pressed="store.movingOut" @click="changeDirection(true)">遷出</button>
            </div>
          </template>
        </div>
        <OverviewPanel
          :guided="guided"
          :key="String(store.movingOut)"
          v-if="overview"
          @open="openItem"
        />
        <template v-else
          ><nav aria-label="公用服務" class="services">
            <button
              v-for="(service, id) in tabs"
              :key="id"
              :aria-pressed="
                id === store.work.service || (id === 'hke' && store.work.service === 'hkeNew')
              "
              @click="switchService(id)"
            >
              <component :is="icons[service.base || id]" :size="19" />{{ service.label }}
            </button>
          </nav>
          <div
            class="flex justify-between items-center my-2"
            v-if="!guided && ['hke', 'hkeNew'].includes(store.work.service)"
          >
            <span class="muted">{{
              store.work.service === 'hke'
                ? '供電裝置或負荷改動、停電逾四個月？'
                : '供電中或停電不逾四個月，裝置及負荷不變？'
            }}</span>
            <button
              class="text-link shrink-0"
              @click="switchService(store.work.service === 'hke' ? 'hkeNew' : 'hke')"
            >
              {{ store.work.service === 'hke' ? '新開戶' : '一般轉名' }}
            </button>
          </div>
          <section v-if="store.work.service === 'water' && !store.work.path" class="panel p-3 my-2">
            <strong>水務開戶／轉名</strong>
            <p class="muted mb-2">
              先確認單位有沒有供水和水錶。新租客入住已有供水的單位，可按情況辦理承接。
            </p>
            <div class="grid gap-2 sm:grid-cols-2">
              <button
                v-for="(path, id) in store.config.paths"
                :key="id"
                class="btn secondary text-sm"
                @click="choosePath(id)"
              >
                {{ path.label }}
              </button>
            </div>
          </section>
          <div class="workspace">
            <aside class="summary" aria-label="交接概覽">
              <section class="hero">
                <h1>
                  <span class="bolt"
                    ><component
                      :is="icons[store.config.base || store.work.service]"
                      :size="23" /></span
                  >{{ store.config.title }}
                </h1>
                <div class="progress-copy" aria-live="polite">
                  <span>{{ result.ready ? '準備完成' : '核對進度' }}</span>
                  <strong
                    >{{ result.count }} <span>/ {{ result.total }} 項</span></strong
                  >
                </div>
                <progress
                  aria-label="核對進度"
                  :max="result.total"
                  :value="result.count"
                ></progress>
                <button class="next" @click="next">
                  <span>下一步</span>{{ result.next }}<ArrowRight :size="16" />
                </button>
              </section>
              <section v-if="store.config.paths" class="panel situation">
                <label
                  >{{ store.config.question }}
                  <select
                    ref="situation"
                    :value="store.work.path"
                    @change="choosePath($event.target.value, $event.target)"
                  >
                    <option value="">請選擇申請情況</option>
                    <option v-for="(option, id) in store.config.paths" :key="id" :value="id">
                      {{ option.label }}
                    </option>
                  </select>
                </label>
                <p aria-live="polite">
                  {{
                    store.pathInfo?.hint ||
                    store.config.timing ||
                    '選擇後會顯示適用的核對項目。如不確定，請先查閱官方資源。'
                  }}
                </p>
              </section>
              <button class="panel people" @click="show('people')">
                <UsersRound :size="21" class="text-primary" />
                <strong>相關人士</strong>
                <span class="roles"
                  >{{ store.movingOut ? '原登記人' : '申請人'
                  }}<span>{{
                    store.work.person
                      ? store.bundle.aliasFor(store.work.person)
                      : parties[store.work.applicant]?.zh || '未確認'
                  }}</span>
                  <span v-if="store.config.messages.verification" class="controller"
                    >電郵控制者<span>{{
                      parties[store.work.controller]?.zh || '未確認'
                    }}</span></span
                  >
                </span>
                <span class="action ml-auto">設定 <ChevronRight :size="17" /></span>
              </button>
              <ProgressPanel ref="tracker" :key="store.work.service" />
            </aside>
            <ChecklistPanel
              :key="store.work.service + store.work.path"
              ref="panel"
              @message="message"
              @people="show('people')"
            />
          </div>
        </template>
      </template>
    </template>
    <p class="privacy">
      只在本次工作保留資料，重新載入或結束工作即清除。請勿輸入證件、銀行資料或驗證碼。
    </p>
  </main>
  <footer v-if="page === 'work'" class="action-bar">
    <div class="shell">
      <button
        v-if="overview"
        class="btn w-full"
        :disabled="!store.bundle.ids.length"
        @click="combined"
      >
        <MessageSquareText :size="18" />合併訊息
      </button>
      <template v-else
        ><button class="status" v-if="!result.ready" @click="show('blockers')">
          <TriangleAlert :size="18" />
          <span v-if="result.blockers.length" class="reasons">
            <span class="long">{{ result.blockers.map((b) => b.text).join('、') }}</span>
            <span class="short" v-for="b in result.blockers" :key="b.target">{{ b.short }}</span>
          </span>
          <span v-else>尚欠 {{ result.total - result.count }} 項</span>
          <ChevronRight :size="16" />
        </button>
        <span v-else class="status success"
          ><CircleCheck :size="19" />準備完成<span class="long">，可交接給行政人員</span></span
        >
        <button class="btn secondary ml-auto" @click="show('resources')">
          <ExternalLink :size="18" />{{ store.config.label }}資源
        </button>
        <button class="btn message" @click="message()">
          <MessageSquareText :size="19" />{{ result.ready ? '交接訊息' : '產生訊息'
          }}<span v-if="store.stale" aria-label="草稿已過時" class="dot"></span>
        </button>
      </template>
    </div>
  </footer>
  <dialog ref="dialog" @cancel.prevent="close" aria-labelledby="sheet-title">
    <div class="sheet-top">
      <h2 id="sheet-title">{{ titles[sheet] }}</h2>
      <button class="icon-btn" aria-label="關閉" @click="close"><X :size="21" /></button>
    </div>
    <div class="sheet-body">
      <section v-if="sheet === 'apple'" class="stack">
        <p class="notice">請先完成手上的工作。從主畫面啟動會開啟新工作，現有草稿不會轉移。</p>
        <ol class="list-decimal pl-6 space-y-4">
          <li>用 Safari 開啟 EstateFlow。如在其他 App 內瀏覽，可複製下方網址再貼到 Safari。</li>
          <li>
            點工具列的「分享」<Share
              class="inline"
              :size="19"
            />。若只見「⋯」，請先點它，再選「分享」。
          </li>
          <li>
            向下捲動並選「加入主畫面」<SquarePlus
              class="inline"
              :size="19"
            />。找不到時，請到「編輯動作」加入此選項。
          </li>
          <li>如有「以網頁 App 開啟」，請開啟它。點「加入」，再從主畫面點 EstateFlow 圖示。</li>
        </ol>
        <button class="btn" @click="copyHome">複製網站網址</button>
        <p role="status">{{ copyStatus }}</p>
        <p class="select-all break-all muted">{{ homeUrl }}</p>
      </section>
      <section v-if="sheet === 'docs'" class="stack">
        <strong>租約文件準備 · {{ rental.checked.length }} / {{ documents.length }}</strong>
        <progress
          aria-label="租約文件進度"
          class="w-full"
          :value="rental.checked.length"
          :max="documents.length"
        />
        <label v-for="doc in documents" :key="doc" class="check"
          ><input type="checkbox" v-model="rental.checked" :value="doc" />{{ doc }}</label
        >
      </section>
      <RentalPanel v-if="sheet === 'rental'" />
      <template v-if="sheet === 'intake' || sheet === 'scan'">
        <label v-if="page !== 'work'" class="admin-form block mb-3"
          >辦理服務<select :value="store.work.service" @change="changeTarget($event.target)">
            <option v-for="(service, id) in allServices" :key="id" :value="id">
              {{ service.title }}
            </option>
          </select></label
        >
        <IntakePanel :key="store.work.service" :scan="sheet === 'scan'" />
      </template>
      <SigningFees v-if="sheet === 'fees'" @stamp="show('stamp')" />
      <StampCalculator v-if="sheet === 'stamp'" />
      <PeopleFields v-if="sheet === 'people'" @close="close" />
      <ResourcesPanel v-if="sheet === 'resources'" />
      <UserGuide
        v-if="sheet === 'guide'"
        :installed="installed || native"
        :can-install="!!prompt"
        @apple="showApple"
        @install="install"
      />
      <CombinedMessage v-if="sheet === 'combined'" /><MessagePanel v-if="sheet === 'message'" />
      <template v-if="sheet === 'end'">
        <p>
          收集資料、租務行政及提醒、簽約費用、交接文件狀態、釐印費資料、所有服務的核對狀態、相關人士和訊息草稿將全部清除，無法復原。已分享至
          WhatsApp 的內容不受影響。
        </p>
        <div class="actions">
          <button class="btn secondary" @click="close">取消</button
          ><button class="btn danger" @click="end">確認結束工作</button>
        </div>
      </template>
      <template v-if="sheet === 'blockers'">
        <button
          class="jump"
          v-for="blocker in result.blockers"
          :key="blocker.target"
          @click="jump(blocker.target)"
        >
          {{ blocker.text }}<ChevronRight :size="18" />
        </button>
        <p class="muted my-3">
          還有 {{ result.total - result.count }} 項未完成。所有適用項目已核對且沒有阻擋，才可交接。
        </p>
        <button class="btn w-full" @click="closeAndNext">
          處理下一步<ArrowRight :size="18" />
        </button>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.steps {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin: 4px 0 12px;
  background: color-mix(in srgb, var(--teal) 8%, transparent);
  border-radius: 12px;
  padding: 4px;
}
.steps button {
  min-height: 44px;
  border-radius: 9px;
  font-size: 14px;
}
.steps [aria-current] {
  background: #08695f;
  color: white;
  font-weight: 650;
}
</style>
