<template>
  <div ref="hbRootRef" class="hb-root">
    <div class="hb" v-loading="pageLoading" element-loading-background="rgba(255, 255, 255, 0.82)">
      <div class="hb__bg" aria-hidden="true"></div>

      <div class="hb__layers">
      <!-- 上：待办 + 六宫格 -->
      <div class="hb__layer hb__layer--2">
        <section class="hb-card hb-card--todo">
          <div class="hb-todo">
            <div class="hb-todo__head">
              <div class="hb-todo__brand">
                <span class="hb-todo__title">待办中心</span>
                <span class="hb-todo__total">{{ totalTodoCount }}</span>
              </div>
              <button type="button" class="hb-todo__refresh" :disabled="todoRefreshing" @click="refreshTodos">
                {{ todoRefreshing ? '…' : '刷新' }}
              </button>
            </div>
            <div class="hb-todo__tabs">
              <button
                v-for="tab in todoTabs"
                :key="tab.key"
                type="button"
                class="hb-todo__tab"
                :class="{ 'hb-todo__tab--on': activeTodoKey === tab.key }"
                @click="activeTodoKey = tab.key"
              >
                {{ tab.label }}
                <span v-if="tab.count" class="hb-todo__badge">{{ tab.count > 99 ? '99+' : tab.count }}</span>
              </button>
            </div>
            <div :ref="(el) => setChartRef('todo', el)" class="hb-todo__chart"></div>
            <div class="hb-todo__list">
              <div
                v-for="(row, idx) in previewTodoList"
                :key="idx"
                class="hb-todo__item"
                :class="`hb-todo__item--${activeTodoKey}`"
                @click="goTodo(row)"
              >
                <span class="hb-todo__name">{{ row.title }}</span>
                <span class="hb-todo__state">{{ row.state }}</span>
                <button type="button" class="hb-todo__action" @click.stop="goTodo(row)">处理</button>
              </div>
              <div v-if="!previewTodoList.length" class="hb-todo__empty">暂无待办</div>
            </div>
          </div>
        </section>

        <div class="hb__mods">
          <section class="hb-card">
            <h3 class="hb-card__hd">
              <span class="hb-card__hd-title">生产</span>
              <span class="hb-card__kpi">{{ home.production.finishRate }}%</span>
            </h3>
            <p class="hb-card__sub">计划 {{ formatKpiNum(home.production.planOutput) }}t · 实际 {{ formatKpiNum(home.production.actualOutput) }}t</p>
            <div :ref="(el) => setChartRef('production', el)" class="hb-card__chart"></div>
          </section>
          <section class="hb-card">
            <h3 class="hb-card__hd">
              <span class="hb-card__hd-title">仓储</span>
              <span class="hb-card__kpi">{{ siloAvgPct }}%</span>
            </h3>
            <p class="hb-card__sub">煤仓液位均值</p>
            <div :ref="(el) => setChartRef('silo', el)" class="hb-card__chart"></div>
          </section>
          <section class="hb-card">
            <h3 class="hb-card__hd">
              <span class="hb-card__hd-title">能耗</span>
              <span class="hb-card__kpi">{{ formatKpiNum(energyTotal) }}</span>
            </h3>
            <p class="hb-card__sub">当日消耗合计</p>
            <div :ref="(el) => setChartRef('energy', el)" class="hb-card__chart"></div>
          </section>
          <section class="hb-card">
            <h3 class="hb-card__hd">
              <span class="hb-card__hd-title">煤质</span>
              <span class="hb-card__kpi">{{ qualityAvgAsh }}%</span>
            </h3>
            <p class="hb-card__sub">商品煤灰分均值</p>
            <div :ref="(el) => setChartRef('quality', el)" class="hb-card__chart"></div>
          </section>
          <section class="hb-card">
            <h3 class="hb-card__hd">
              <span class="hb-card__hd-title">设备</span>
              <span class="hb-card__kpi">{{ equipTotal }}台</span>
            </h3>
            <p class="hb-card__sub">运行 {{ equipStats.running }} · 报警 {{ equipStats.alarming }}</p>
            <div :ref="(el) => setChartRef('equip', el)" class="hb-card__chart"></div>
          </section>
          <section class="hb-card">
            <h3 class="hb-card__hd">
              <span class="hb-card__hd-title">安全</span>
              <span class="hb-card__hd-actions">
                <button
                  type="button"
                  class="hb-card__enter"
                  title="进入安全中心"
                  @click="navTo('/Safe/dashboard')"
                >
                  安全中心
                </button>
                <span class="hb-card__kpi">{{ home.safety.dangerOpen }}</span>
              </span>
            </h3>
            <p class="hb-card__sub">未闭环隐患 · 今日报警 {{ home.safety.alarmToday }}</p>
            <div :ref="(el) => setChartRef('safety', el)" class="hb-card__chart"></div>
          </section>
        </div>
      </div>

      <!-- 下：销售 + 生产负荷 + 入洗率趋势 -->
      <div class="hb__layer hb__layer--1">
        <section class="hb-card hb-card--accent-sales">
          <h3 class="hb-card__hd">
            <span class="hb-card__hd-title">商品煤销售</span>
            <span class="hb-card__kpi">{{ formatKpiNum(salesTotal) }}t</span>
          </h3>
          <p class="hb-card__sub">当日各品种销量</p>
          <div :ref="(el) => setChartRef('sales', el)" class="hb-card__chart"></div>
        </section>
        <section class="hb-card hb-card--accent-load">
          <h3 class="hb-card__hd">
            <span class="hb-card__hd-title">生产负荷</span>
            <span class="hb-card__kpi">{{ formatKpiNum(loadTotal) }}t</span>
          </h3>
          <p class="hb-card__sub">近7日入洗量合计</p>
          <div :ref="(el) => setChartRef('topBar', el)" class="hb-card__chart"></div>
        </section>
        <section class="hb-card hb-card--accent-wash">
          <h3 class="hb-card__hd">
            <span class="hb-card__hd-title">入洗率趋势</span>
            <span class="hb-card__kpi">{{ home.washStats.washRate }}%</span>
          </h3>
          <p class="hb-card__sub">当前入洗率</p>
          <div :ref="(el) => setChartRef('topLine', el)" class="hb-card__chart"></div>
        </section>
      </div>

      </div>
  </div>
  </div>
</template>

<script setup>
import * as echarts from 'echarts'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useTodoNavigation } from '@/composables/useTodoNavigation'
import { workplaceDashboard } from '@/api/workplaceDashboard'
import { unwrapApiPayload } from '@/utils/apiEnvelope'
import {
  applyTodosFromPayload,
  createEmptyTodoTables,
  mapTodoRows,
  TODO_TAB_DEFS
} from '@/utils/workplaceTodos'
import {
  buildEnergyPieOption,
  buildEquipPieOption,
  buildGaugeOption,
  buildLoadBarOption,
  buildQualityBarOption,
  buildSafetyBarOption,
  buildSalesBarOption,
  buildSiloOption,
  buildTodoBarOption,
  buildWashRateLineOption,
  formatNum,
  getChartLayout
} from './workplaceChartTheme'

function createEmptyHome() {
  return {
    safety: { alarmToday: 0, dangerOpen: 0, dangerHigh: 0 },
    production: { planOutput: 0, actualOutput: 0, finishRate: 0 },
    washStats: { washRate: 0 },
    silos: [],
    salesProducts: [],
    energyToday: [],
    qualityProducts: []
  }
}

const { push } = useRouter()
const { goTodoRoute, filterTodoRows } = useTodoNavigation()

const hbRootRef = ref(null)

const pageLoading = ref(false)
const todoRefreshing = ref(false)
const activeTodoKey = ref('dispatch')

const todoTables = reactive(createEmptyTodoTables())

const equipStats = reactive({ running: 0, stopped: 0, alarming: 0 })

const home = reactive(createEmptyHome())
const chartDoms = {}
const chartInstances = []
const chartRegistry = []

let lastBarLabels = []
let lastBarData = []
let resizeTimer = null

const todoTabs = computed(() =>
  TODO_TAB_DEFS.map((tab) => ({
    ...tab,
    count: filterTodoRows(mapTodoRows(todoTables, tab.key)).length
  }))
)

const totalTodoCount = computed(() => todoTabs.value.reduce((s, t) => s + (t.count || 0), 0))

const previewTodoList = computed(() =>
  filterTodoRows(mapTodoRows(todoTables, activeTodoKey.value)).slice(0, 5)
)

const activeTodoIndex = computed(() =>
  Math.max(0, todoTabs.value.findIndex((t) => t.key === activeTodoKey.value))
)

const salesTotal = computed(() =>
  home.salesProducts.reduce((s, p) => s + parseNum(p.value), 0)
)

const loadTotal = computed(() => lastBarData.reduce((s, v) => s + (Number(v) || 0), 0))

const energyTotal = computed(() =>
  home.energyToday.reduce((s, e) => s + parseNum(e.value), 0)
)

const siloAvgPct = computed(() => {
  if (!home.silos.length) return 0
  const sum = home.silos.reduce((s, x) => s + (Number(x.percent) || 0), 0)
  return Math.round(sum / home.silos.length)
})

const qualityAvgAsh = computed(() => {
  const nums = home.qualityProducts
    .map((q) => parseNum(q.ash))
    .filter((n) => Number.isFinite(n) && n > 0)
  if (!nums.length) return '—'
  return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)
})

const equipTotal = computed(
  () => equipStats.running + equipStats.stopped + equipStats.alarming
)

function formatKpiNum(v) {
  return formatNum(v)
}

function setChartRef(key, el) {
  if (el) chartDoms[key] = el
  else delete chartDoms[key]
}

function pick(obj, ...keys) {
  if (!obj) return undefined
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k]
  }
  return undefined
}

function parseNum(v) {
  const n = Number(String(v ?? '').replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

function mapHome(data) {
  if (!data) return

  const safety = data.safety ?? data.Safety ?? {}
  home.safety.alarmToday = pick(safety, 'alarmToday', 'AlarmToday') ?? 0
  home.safety.dangerOpen = pick(safety, 'dangerOpen', 'DangerOpen') ?? 0
  home.safety.dangerHigh = pick(safety, 'dangerHigh', 'DangerHigh') ?? 0

  const prod = data.production ?? data.Production
  if (prod) {
    home.production.planOutput = pick(prod, 'planOutput', 'PlanOutput') ?? 0
    home.production.actualOutput = pick(prod, 'actualOutput', 'ActualOutput') ?? 0
    home.production.finishRate = pick(prod, 'finishRate', 'FinishRate') ?? 0
  }

  const silos = data.silos ?? data.Silos
  if (silos?.length) {
    home.silos = silos.map((s) => ({
      code: s.code ?? s.Code,
      name: s.name ?? s.Name,
      percent: s.percent ?? s.Percent ?? 0
    }))
  }

  const wash = data.washStats ?? data.WashStats
  if (wash) {
    home.washStats.washRate = pick(wash, 'washRate', 'WashRate') ?? 0
  }

  const sales = data.salesProducts ?? data.SalesProducts
  if (sales?.length) {
    home.salesProducts = sales.map((p) => ({
      label: p.label ?? p.Label,
      value: p.value ?? p.Value ?? '0'
    }))
  }

  const energy = data.energyToday ?? data.EnergyToday
  if (energy?.length) {
    home.energyToday = energy.map((e) => ({
      label: e.label ?? e.Label,
      value: e.value ?? e.Value ?? 0
    }))
  }

  const quality = data.qualityProducts ?? data.QualityProducts
  if (quality?.length) {
    home.qualityProducts = quality.map((q) => ({
      product: q.product ?? q.Product,
      ash: q.ash ?? q.Ash ?? '—'
    }))
  }
}

function parseApiData(res) {
  if (!res || res.code !== 200) return null
  return unwrapApiPayload(res)
}

function disposeCharts() {
  chartRegistry.length = 0
  while (chartInstances.length) chartInstances.pop()?.dispose()
}

function bindChart(key, dom, buildFn, onEvents) {
  if (!dom) return
  const c = echarts.init(dom, null, { renderer: 'canvas' })
  const apply = (isUpdate = false) => {
    const layout = { ...getChartLayout(dom), isUpdate }
    c.setOption(buildFn(layout), { notMerge: true, lazyUpdate: false })
  }
  apply(false)
  if (onEvents) {
    Object.entries(onEvents).forEach(([evt, fn]) => c.on(evt, fn))
  }
  chartInstances.push(c)
  chartRegistry.push({ key, c, dom, buildFn, apply })
}

function refreshChartLayouts(isUpdate = true) {
  chartRegistry.forEach(({ apply }) => apply(isUpdate))
  chartInstances.forEach((c) => c.resize())
}

function refreshTodoChart() {
  const entry = chartRegistry.find((x) => x.key === 'todo')
  entry?.apply(true)
}

function renderCharts(trend, equip, isUpdate = false) {
  disposeCharts()

  const wr = trend?.washRateTrend || trend?.WashRateTrend || {}
  const trendLabels = wr.labels || wr.Labels || []
  const trendData = wr.data || wr.Data || []
  const out = trend?.outputTrend || trend?.OutputTrend || {}
  const barLabels = out.labels || out.Labels || trendLabels
  const barData = out.data || out.Data || trendData
  lastBarLabels = barLabels
  lastBarData = barData

  if (equip) {
    equipStats.running = equip.running ?? equip.Running ?? 0
    equipStats.stopped = equip.stopped ?? equip.Stopped ?? 0
    equipStats.alarming = equip.alarming ?? equip.Alarmining ?? equip.Alarming ?? 0
    const status = equip.statusStats || equip.StatusStats
    if (status?.length) {
      equipStats.running = status.find((x) => (x.name ?? x.Name) === '运行')?.count ?? equipStats.running
      equipStats.stopped = status.find((x) => (x.name ?? x.Name) === '停机')?.count ?? equipStats.stopped
      equipStats.alarming = status.find((x) => (x.name ?? x.Name) === '报警')?.count ?? equipStats.alarming
    }
  }

  bindChart('topLine', chartDoms.topLine, (layout) =>
    buildWashRateLineOption(trendLabels, trendData, layout)
  )
  bindChart('topBar', chartDoms.topBar, (layout) =>
    buildLoadBarOption(barLabels, barData, layout)
  )

  bindChart(
    'todo',
    chartDoms.todo,
    (layout) => buildTodoBarOption(todoTabs.value, layout, activeTodoIndex.value),
    {
      click: (p) => {
        const tab = todoTabs.value[p.dataIndex]
        if (tab?.key) activeTodoKey.value = tab.key
      }
    }
  )

  bindChart('production', chartDoms.production, (layout) =>
    buildGaugeOption(home.production.finishRate, layout)
  )

  const silos = home.silos.length
    ? home.silos
    : [{ name: '1#原煤仓', percent: 0 }, { name: '2#原煤仓', percent: 0 }, { name: '1#精煤仓', percent: 0 }]
  bindChart('silo', chartDoms.silo, (layout) => buildSiloOption(silos, layout))

  const energyItems = home.energyToday.length ? home.energyToday : []
  bindChart('energy', chartDoms.energy, (layout) => buildEnergyPieOption(energyItems, layout))

  const quality = home.qualityProducts.length
    ? home.qualityProducts
    : [{ product: '混煤', ash: 0 }, { product: '原煤', ash: 0 }, { product: '末煤', ash: 0 }]
  bindChart('quality', chartDoms.quality, (layout) => buildQualityBarOption(quality, layout))

  bindChart('safety', chartDoms.safety, (layout) => buildSafetyBarOption(home.safety, layout))

  const equipData = equipStats.running + equipStats.stopped + equipStats.alarming > 0
    ? [
        { name: '运行', value: equipStats.running },
        { name: '停机', value: equipStats.stopped },
        { name: '报警', value: equipStats.alarming }
      ]
    : [{ name: '—', value: 1 }]
  bindChart('equip', chartDoms.equip, (layout) => buildEquipPieOption(equipData, layout))

  const sales = home.salesProducts.length
    ? home.salesProducts
    : [{ label: '块煤', value: 0 }, { label: '末煤', value: 0 }, { label: '矸石', value: 0 }]
  bindChart('sales', chartDoms.sales, (layout) => buildSalesBarOption(sales, layout))

  if (isUpdate) {
    chartRegistry.forEach(({ apply }) => apply(true))
  }
  chartInstances.forEach((c) => c.resize())
}

watch(activeTodoKey, () => {
  nextTick(() => refreshTodoChart())
})

watch(todoTabs, () => {
  nextTick(() => refreshTodoChart())
}, { deep: true })

async function refreshTodos() {
  todoRefreshing.value = true
  try {
    const res = await workplaceDashboard().catch(() => null)
    const payload = parseApiData(res)
    applyTodosFromPayload(payload?.todos ?? payload?.Todos, todoTables)
    await nextTick()
    renderCharts(lastTrend, lastEquip, true)
  } finally {
    todoRefreshing.value = false
  }
}

let lastTrend = null
let lastEquip = null

async function loadPage() {
  pageLoading.value = true
  try {
    const res = await workplaceDashboard().catch(() => null)
    const payload = parseApiData(res)

    if (payload) {
      mapHome(payload.home ?? payload.Home)
      applyTodosFromPayload(payload.todos ?? payload.Todos, todoTables)
      lastTrend = payload.trend ?? payload.Trend ?? null
      lastEquip = payload.equipment ?? payload.Equipment ?? null
    }

    await nextTick()
    await nextTick()
    renderCharts(lastTrend, lastEquip)
  } finally {
    pageLoading.value = false
    await nextTick()
    syncHbRootHeight()
    chartInstances.forEach((c) => c.resize())
  }
}

let scrollWrapEl = null
let appViewEl = null
let hbResizeObs = null

/** 一屏高度：对齐主内容滚动容器可视高度，避免撑高出现纵向滚动条 */
function syncHbRootHeight() {
  const root = hbRootRef.value
  if (!root) return
  const wrap =
    scrollWrapEl ||
    root.closest('.el-scrollbar__wrap') ||
    root.closest('[class*="content-scrollbar"]')
  if (wrap) scrollWrapEl = wrap
  const h = wrap?.clientHeight ?? 0
  if (h > 0) {
    root.style.height = `${h}px`
    root.style.maxHeight = `${h}px`
  }
}

function lockMainScroll(enable) {
  const root = hbRootRef.value
  const wrap = scrollWrapEl || root?.closest('.el-scrollbar__wrap')
  if (wrap) {
    scrollWrapEl = wrap
    wrap.style.overflowY = enable ? 'hidden' : ''
  }
  const appView = appViewEl || root?.closest('.app-view-content')
  if (appView) {
    appViewEl = appView
    appView.style.overflow = enable ? 'hidden' : ''
    appView.style.minHeight = enable ? '0' : ''
  }
}

function onResize() {
  syncHbRootHeight()
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => refreshChartLayouts(true), 150)
}

function goTodo(row) {
  goTodoRoute(row.route)
}

function navTo(path) {
  push(path.startsWith('/') ? path : `/${path}`)
}

onMounted(() => {
  loadPage()
  nextTick(() => {
    syncHbRootHeight()
    lockMainScroll(true)
    const wrap = scrollWrapEl
    if (wrap && typeof ResizeObserver !== 'undefined') {
      hbResizeObs = new ResizeObserver(() => syncHbRootHeight())
      hbResizeObs.observe(wrap)
    }
  })
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  clearTimeout(resizeTimer)
  hbResizeObs?.disconnect()
  hbResizeObs = null
  lockMainScroll(false)
  scrollWrapEl = null
  appViewEl = null
  disposeCharts()
})
</script>

<style scoped lang="less">
@import './home-board.less';
</style>
