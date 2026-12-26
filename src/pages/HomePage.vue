<script setup>
// 首頁把工作台、核對畫面和彈窗組裝在一起。畫面切換由 useWorkNavigation 處理，業務資料由 useTransfer 提供。
import AdminWorkbench from '@/components/session/AdminWorkbench.vue'
import ServicePicker from '@/components/session/ServicePicker.vue'
import ProgressPanel from '@/components/session/ProgressPanel.vue'
import AdminReminders from '@/components/session/AdminReminders.vue'
import { ref, watch } from 'vue'
import {
  Calculator,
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
  SquarePlus,
} from '@lucide/vue'
import { useTransfer } from '@/stores/transfer'
import { parties } from '@/modules/shared'
import ChecklistPanel from '@/components/checklist/ChecklistPanel.vue'
import OverviewPanel from '@/components/session/OverviewPanel.vue'
import ThemeSwitch from '@/components/common/ThemeSwitch.vue'
import UpdatePrompt from '@/components/feedback/UpdatePrompt.vue'
import { native, useAndroidBack } from '@/composables/useNative'
import { useInstall } from '@/composables/useInstall'
import { useWorkDialogs } from '@/composables/useWorkDialogs'
import { useWorkNavigation } from '@/composables/useWorkNavigation'
import { useWorkSheets } from '@/composables/useWorkSheets'

const theme = ref()
const store = useTransfer()
const { prompt, installed, install } = useInstall()
const appleMobile =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const homeUrl = window.location.origin + '/'
const icons = { hke: Zap, clp: PlugZap, water: Droplets, gas: Flame }
const { sheet, dialog, titles, show, close } = useWorkDialogs(store)
const {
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
} = useWorkNavigation({ store, show, close })
const currentSheet = useWorkSheets({
  sheet,
  store,
  page,
  result,
  installed,
  prompt,
  native,
  install,
  homeUrl,
  show,
  close,
  changeTarget,
  end,
  jump,
  closeAndNext,
})
watch(
  () => store.config.title,
  (title) => {
    document.title = title + ' · EstateFlow'
  },
  { immediate: true },
)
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
      @click="show('apple')"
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
      <component
        :is="currentSheet.component"
        v-if="currentSheet"
        v-bind="currentSheet.props"
        v-on="currentSheet.on"
      />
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
