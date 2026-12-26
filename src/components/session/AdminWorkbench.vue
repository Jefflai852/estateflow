<script setup>
// 首頁、工作進度與設定共用這個工作台。待辦按負責人分組，點選後把服務及項目交回首頁定位。
import { computed } from 'vue'
import {
  HousePlus,
  LogOut,
  ChevronRight,
  CalendarDays,
  Calculator,
  ReceiptText,
  ClipboardCheck,
  ScanLine,
  ClipboardPaste,
  ArrowUpRight,
  LayoutGrid,
  ListChecks,
  Settings,
  ArrowRight,
  CheckCircle2,
} from '@lucide/vue'
import { useTransfer } from '@/stores/transfer'
import { followUps, stages, trackingError } from '@/core/admin/tracking'
import { services } from '@/modules/services'
import { useRental, documents } from '@/stores/rental'
import { parties } from '@/modules/shared'
const props = defineProps({ page: { type: String, required: true } })
const emit = defineEmits(['page', 'start', 'open', 'tool', 'appearance'])
const store = useTransfer(),
  rental = useRental()
const tools = [
  ['rental', '租期計算', '生死約及免租期', CalendarDays],
  ['stamp', '釐印費', '稅款及雙方分攤', Calculator],
  ['fees', '簽約費用', '按金及首期款項', ReceiptText],
  [
    'docs',
    '文件核對',
    computed(() => rental.checked.length + ' / ' + documents.length + ' 項已備妥'),
    ClipboardCheck,
  ],
]
const nav = [
  ['home', '首頁', LayoutGrid],
  ['progress', '工作進度', ListChecks],
  ['settings', '設定', Settings],
]
const entries = computed(() =>
  Object.keys(services)
    .filter((id) => store.sessionFor(id).started || store.included(id))
    .map((id) => ({ id, session: store.sessionFor(id) })),
)
const total = computed(() => entries.value.reduce((n, { session }) => n + session.result.total, 0))
const count = computed(() => entries.value.reduce((n, { session }) => n + session.result.count, 0))
const next = computed(() => entries.value.find((e) => !e.session.result.ready) || entries.value[0])
const pending = computed(() => {
  const groups = new Map()
  for (const { id, session } of entries.value) {
    if (session.work.tracking.stage === 'cancelled') continue
    for (const task of followUps(session.work)) {
      if (!groups.has(task.owner)) groups.set(task.owner, [])
      groups.get(task.owner).push({
        id,
        row: { id: 'progress', zh: [task.label, task.date].filter(Boolean).join(' · ') },
      })
    }
    for (const row of session.result.rows) {
      if (!row.required || row.complete) continue
      const who =
        session.work.person &&
        row.subject === session.work.applicant &&
        row.provider === row.subject
          ? store.personLabel(id)
          : parties[row.provider]?.zh || '待指定'
      if (!groups.has(who)) groups.set(who, [])
      groups.get(who).push({ id, row })
    }
  }
  return [...groups]
})
</script>
<template>
  <div class="desk">
    <nav aria-label="工作台導覽" class="dock">
      <button
        v-for="[key, label, icon] in nav"
        :key="key"
        :aria-current="page === key ? 'page' : undefined"
        @click="emit('page', key)"
      >
        <component :is="icon" :size="20" />{{ label }}
      </button>
    </nav>
    <div v-if="props.page === 'home'" class="board">
      <header class="mast">
        <h1>行政工作台</h1>
        <button v-if="next" @click="emit('open', next.id)">
          繼續{{ services[next.id].label }}核對 · {{ count }} / {{ total }}<ArrowRight :size="16" />
        </button>
        <p v-else>選擇事項開始工作</p>
      </header>
      <section>
        <div class="section-title">
          <h2>公用服務</h2>
          <button class="text-link" @click="emit('open', store.work.service)">
            直接核對<ChevronRight :size="15" />
          </button>
        </div>
        <div class="tiles">
          <button
            v-for="out in [false, true]"
            :key="String(out)"
            class="tile-link primary"
            :class="{ out }"
            @click="emit('start', out)"
          >
            <component :is="out ? LogOut : HousePlus" :size="25" /><ArrowUpRight
              class="corner"
              :size="17"
            />
            <strong>{{ out ? '遷出結戶' : '入住開戶' }}</strong><small>{{
              out ? '結束帳戶及退款' : '水、電、煤氣轉名'
            }}</small>
          </button>
        </div>
      </section>
      <section>
        <div class="section-title"><h2>租務行政</h2></div>
        <div class="tiles">
          <button
            class="tile-link"
            v-for="[key, title, desc, icon] in tools"
            :key="key"
            @click="emit('tool', key)"
          >
            <component :is="icon" :size="21" /><strong>{{ title }}</strong
            ><small>{{ desc.value ?? desc }}</small>
          </button>
        </div>
      </section>
      <section>
        <div class="section-title"><h2>快速工具</h2></div>
        <div class="tiles">
          <button class="tile-link quick-link" @click="emit('tool', 'scan')">
            <ScanLine :size="21" /><strong>相片辨識</strong><small>裁剪及讀取文字</small>
          </button>
          <button class="tile-link quick-link" @click="emit('tool', 'intake')">
            <ClipboardPaste :size="21" /><strong>資料整理</strong><small>填表或貼上回覆</small>
          </button>
        </div>
      </section>
    </div>
    <section v-else-if="page === 'progress'" class="stack pt-5">
      <h1>工作進度</h1>
      <template v-if="total">
        <div class="panel p-4">
          <strong>已核對 {{ count }} / {{ total }} 項</strong>
          <progress class="w-full" :value="count" :max="total" aria-label="所有服務進度" />
          <button
            v-for="{ id, session } in entries"
            class="jump"
            :key="id"
            @click="emit('open', id)"
          >
            <span
              >{{ services[id].title
              }}<small
                >{{
                  trackingError(session.work) || stages(session.work)[session.work.tracking.stage]
                }}
                · {{ session.result.ready ? '已核對' : session.result.next }}</small
              ></span
            >
            <strong class="ml-auto shrink-0"
              >{{ session.result.count }} / {{ session.result.total }}</strong
            ><ChevronRight :size="16" />
          </button>
        </div>
        <section v-for="[who, tasks] in pending" :key="who" class="panel p-4">
          <h2>{{ who }} · {{ tasks.length }} 項待辦</h2>
          <button
            v-for="{ id, row } in tasks"
            :key="id + row.id + row.zh"
            class="jump"
            @click="emit('open', id, row.id)"
          >
            {{ services[id].outbound ? '遷出' : '入住' }} · {{ services[id].label }} · {{ row.zh
            }}<ChevronRight class="ml-auto" :size="16" />
          </button>
        </section>
      </template>
      <p v-else class="muted">尚未選擇公用服務。從首頁選擇入住或遷出即可開始。</p>
      <button v-if="rental.started" class="jump" @click="emit('tool', 'docs')">
        <CheckCircle2 :size="18" />租約文件 · {{ rental.checked.length }} / {{ documents.length }}
      </button>
      <button class="btn secondary" @click="emit('page', 'home')">返回首頁</button>
    </section>
    <section v-else class="stack pt-5">
      <h1>設定</h1>
      <div class="panel p-4 stack">
        <strong>外觀</strong>
        <button class="btn secondary" @click="emit('appearance')">
          切換外觀 · 淺色／深色／跟隨系統
        </button>
        <button class="btn secondary" @click="emit('tool', 'guide')">查看使用指南</button>
        <strong>本次工作資料</strong>
        <p>工作內容只保留於本次使用期間，重新載入或結束工作即清除。已發出的訊息由通訊平台管理。</p>
        <button class="btn danger" @click="emit('tool', 'end')">清除本次工作</button>
        <small>EstateFlow · v1.8.3</small>
      </div>
    </section>
  </div>
</template>
<style scoped>
.desk {
  padding-top: 16px;
}
.dock {
  display: flex;
  position: fixed;
  inset: auto 0 0;
  z-index: 3;
  border-top: 1px solid var(--line);
  background: white;
  padding-bottom: env(safe-area-inset-bottom);
}
.dock button {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 13px;
  min-height: 66px;
  color: var(--muted);
}
.dock [aria-current] {
  color: var(--teal);
  font-weight: 700;
  background: color-mix(in srgb, var(--teal) 7%, transparent);
}
.mast {
  padding: 20px;
  border-radius: 18px;
  background:
    linear-gradient(90deg, #def3ee 32%, #def3eeda 55%, transparent 85%),
    #def3ee url('../../assets/harbour.svg') right bottom / auto 95% no-repeat;
  color: #123e41;
}
.mast p,
.mast button {
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  max-width: 65%;
  text-align: left;
}
.mast button {
  min-height: 44px;
  padding: 6px 12px;
  border-radius: 12px;
  background: #fff;
  color: #065950;
  font-weight: 650;
}
h1 {
  font-size: 23px;
  font-weight: 750;
  letter-spacing: 1px;
}
.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 49px;
  margin-top: 7px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.tile-link {
  position: relative;
  border: 1px solid var(--line);
  background: white;
  display: grid;
  justify-items: start;
  gap: 4px;
  text-align: left;
  min-width: 0;
  padding: 15px;
  border-radius: 15px;
  box-shadow: 0 3px 10px #11364b06;
}
.tile-link svg {
  color: var(--teal);
  margin-bottom: 4px;
}
.tile-link strong {
  font-size: 16px;
}
small {
  display: block;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.45;
}
.primary {
  background: #08695f;
  color: white;
  border: none;
}
.primary.out {
  background: #25475a;
}
.primary svg,
.primary small {
  color: white;
}
.corner {
  position: absolute;
  right: 14px;
  top: 16px;
}
:global([data-theme='dark'] .tile-link:not(.primary)),
:global([data-theme='dark'] .dock) {
  background: #152b34;
}
@media (min-width: 800px) {
  .desk {
    display: grid;
    grid-template-columns: 170px minmax(0, 1fr);
    gap: 28px;
    padding-top: 28px;
  }
  .dock {
    position: sticky;
    top: 20px;
    align-self: start;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 14px;
    overflow: hidden;
  }
  .dock button {
    flex-direction: row;
    justify-content: flex-start;
    padding-left: 20px;
    gap: 12px;
    min-height: 56px;
    font-size: 15px;
  }
  .tile-link:not(.primary) {
    grid-template-columns: 40px 1fr;
    align-items: center;
    padding: 20px;
  }
  .tile-link:not(.primary) svg {
    grid-row: span 2;
  }
  .mast {
    padding: 26px;
  }
}
@media (max-width: 360px) {
  .tile-link {
    padding: 12px;
  }
  .mast {
    background-size: auto 70%;
  }
  .mast p {
    max-width: 60%;
  }
}
</style>
