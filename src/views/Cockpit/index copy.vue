<template>
  <div class="cockpit-viewport" v-loading="loading" element-loading-background="rgba(3, 10, 20, 0.75)">
    <div class="screen" :style="stageStyle">
      <header class="header">
        <div class="brand">
          <div class="mark">{{ brandMark }}</div>
          <div>
            小保当
            <small>XIAO BAO DANG</small>
          </div>
        </div>
        <h1 class="title">智能座舱</h1>
        <div class="time">
          <div>{{ displayTime }}</div>
          <div class="shift">当前班次：{{ home.shiftName }}</div>
        </div>
      </header>

      <nav class="tabs">
        <div
          v-for="tab in tabList"
          :key="tab.code"
          class="tab"
          :class="{ active: tab.code === activeTabCode }"
          @click="onTabClick(tab)"
        >
          {{ tab.name }}
        </div>
      </nav>

      <p v-if="home.boardDesc" class="board-desc">{{ home.boardDesc }}</p>

      <section class="main">
        <!-- 左栏：值班 → 计划 → 生产消耗 → 销售 -->
        <div class="col col-left">
          <section class="panel panel-duty">
            <h3>值班情况</h3>
            <div class="panel-body">
              <div class="info-row">
                <span class="icon">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
                  </svg>
                </span>
                值班领导
                <b>{{ home.duty.leader }}</b>
              </div>
              <div class="info-row">
                <span class="icon">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="9" cy="8" r="3" />
                    <circle cx="16" cy="11" r="3" />
                    <path d="M3 20c0-3 3-5 6-5M14 16c3 0 7 2 7 5" />
                  </svg>
                </span>
                值班人员
                <b>{{ dutyStaffText }}</b>
              </div>
              <div class="info-row">
                <span class="icon">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M5 4h4l2 4-3 2a11 11 0 0 0 6 6l2-3 4 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
                  </svg>
                </span>
                值班电话
                <b>{{ home.duty.leaderPhone }}</b>
              </div>
            </div>
          </section>

          <section class="panel panel-plan">
            <h3>计划进度</h3>
            <div class="panel-body progress-list">
              <div class="progress-item">
                <span>计划产量（吨）</span>
                <span class="num green">{{ fmtNum(home.production.planOutput) }}</span>
              </div>
              <div class="progress-item">
                <span>实际产量（吨）</span>
                <span class="num orange">{{ fmtNum(home.production.actualOutput) }}</span>
              </div>
              <div class="progress-item">
                <span>完成率</span>
                <div class="donut" :style="donutStyle(home.production.finishRate)">
                  <span>{{ home.production.finishRate }}%</span>
                </div>
              </div>
            </div>
          </section>

          <section class="panel panel-wash">
            <h3>生产消耗</h3>
            <div class="panel-body wash-detail">
              <p>
                筛选量B <b>{{ fmtNum(home.washStats.screeningB) }}</b> 吨 · 筛选量C
                <b>{{ fmtNum(home.washStats.screeningC) }}</b> 吨 · 入洗率
                <b class="green">{{ home.washStats.washRate }}%</b>
              </p>
              <p>
                入洗量 <b>{{ fmtNum(home.washStats.washing) }}</b> 吨 · 产率：块精煤
                <b>{{ home.washStats.cleanCoalYield }}%</b>，煤泥 <b>{{ home.washStats.slimeYield }}%</b>，矸石
                <b>{{ home.washStats.gangueYield }}%</b>
              </p>
            </div>
          </section>

          <section class="panel panel-sales">
            <h3>销售情况</h3>
            <div class="panel-body">
              <div class="sales sales-row">
                <div v-for="s in home.salesProducts" :key="s.label" class="sale">
                  <div>
                    {{ s.label }}（{{ s.unit || '吨' }}）
                    <br />
                    <strong>{{ s.value }}</strong>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- 中栏：仓储 → 煤质 → 安全 → 能耗 -->
        <div class="col col-center">
          <section class="panel panel-silo">
            <h3>仓储信息</h3>
            <div class="panel-body">
              <div class="silos">
                <div class="silo-box">
                  <h4>原煤仓（4个）</h4>
                  <div class="silo-grid">
                    <div v-for="s in rawSilos" :key="s.code" class="silo">
                      <div class="tank"></div>
                      {{ siloShortName(s) }}
                      <div class="percent" :class="siloPctClass(s.percent)">{{ s.percent }}%</div>
                    </div>
                  </div>
                </div>
                <div class="silo-box">
                  <h4>精煤仓（3个）</h4>
                  <div class="silo-grid three">
                    <div v-for="s in cleanSilos" :key="s.code" class="silo">
                      <div class="tank"></div>
                      {{ siloShortName(s) }}
                      <div class="percent" :class="siloPctClass(s.percent)">{{ s.percent }}%</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="panel panel-quality">
            <h3>煤质信息</h3>
            <div class="panel-body">
              <div class="quality-products">
                <div v-for="q in home.qualityProducts" :key="q.product" class="quality-block">
                  <h4>{{ q.product }}</h4>
                  <div class="quality-metrics">
                    <div><span>水分</span><b>{{ fmtPct(q.moisture) }}</b></div>
                    <div><span>灰分</span><b>{{ fmtPct(q.ash) }}</b></div>
                    <div><span>发热量</span><b>{{ q.heat }}</b></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="panel panel-safety">
            <h3>安全隐患</h3>
            <div class="panel-body">
              <div class="safety safety-compact">
                <div class="safety-card">
                  <span class="red">●</span>
                  今日报警
                  <strong class="red">{{ home.safety.alarmToday }}</strong>
                </div>
                <div class="safety-card">
                  <span class="orange">●</span>
                  未闭环隐患
                  <strong class="orange">{{ home.safety.dangerOpen }}</strong>
                </div>
                <div class="safety-card">
                  <span class="red">●</span>
                  高风险隐患
                  <strong class="red">{{ home.safety.dangerHigh }}</strong>
                </div>
              </div>
            </div>
          </section>

          <section class="panel panel-energy">
            <div class="panel-energy__head">
              <h3>能量消耗</h3>
              <span v-if="energyPeriodLabel" class="energy-period-label">{{ energyPeriodLabel }}</span>
            </div>
            <div class="energy-toolbar">
              <div class="energy-tabs">
                <button
                  v-for="t in energyPeriodTabs"
                  :key="t.value"
                  type="button"
                  class="energy-tab"
                  :class="{ 'energy-tab--active': energySearchType === t.value }"
                  @click="setEnergyPeriod(t.value)"
                >
                  {{ t.label }}
                </button>
              </div>
            </div>
            <div class="panel-body">
              <div class="energy energy-compact">
                <div v-for="e in home.energyToday" :key="e.key" class="energy-card">
                  <span class="eicon" v-html="e.icon"></span>
                  <span class="energy-card__text">
                    {{ e.label }}
                    <b>{{ e.value }}</b>
                    <small>{{ e.unit }}</small>
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- 右栏：皮带流量 -->
        <div class="col col-right">
          <section class="panel panel-belt">
            <h3>皮带流量（t/h）</h3>
            <div class="panel-body belt-panel">
              <div class="flow-list">
                <div v-for="row in home.beltFlows" :key="row.code || row.name" class="flow-row">
                  <span>{{ row.name }}</span>
                  <span class="bar" :style="{ width: `${row.percent}%` }"></span>
                  <b class="green">{{ row.value }}</b>
                </div>
              </div>
            </div>
          </section>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { cockpitBoardEnergy, cockpitBoardHome } from '@/api/cockpit'
import { useCockpitScale } from './hooks/useCockpitScale'

const ACTIVE_HOME = 'production-task'

const ICON_ELEC =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L4 14h7l-1 8 10-14H12l1-6z"></path></svg>'
const ICON_WATER_E =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3c3 5 5 8 5 11a5 5 0 1 1-10 0c0-3 2-6 5-11z"></path></svg>'
const ICON_DRUG =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 2h6v6H9zM7 8h10v14H7z"></path></svg>'
const ICON_MEDIA =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path></svg>'
const ICON_OIL =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3 7h4l-5 11H10L5 9h4z"></path></svg>'

const ENERGY_ICONS = {
  elec: ICON_ELEC,
  water: ICON_WATER_E,
  drug: ICON_DRUG,
  media: ICON_MEDIA,
  oil: ICON_OIL
}

const router = useRouter()
const { stageStyle } = useCockpitScale()
const loading = ref(false)
const tick = ref(Date.now())
const activeTabCode = ref(ACTIVE_HOME)
const energySearchType = ref(2)
const energyPeriodLabel = ref('')
let clockTimer = null

const energyPeriodTabs = [
  { value: 1, label: '班' },
  { value: 2, label: '日' },
  { value: 3, label: '月' },
  { value: 4, label: '年' }
]

const defaultBoards = () => [
  { code: 'production-task', name: '生产任务看板', path: '/cockpit' },
  { code: 'alarm', name: '智能报警看板', path: '/cockpit/board/alarm' },
  { code: 'yield', name: '产量产率看板', path: '/cockpit/board/yield' },
  { code: 'fine-coal', name: '精煤产率分析', path: '/cockpit/board/fine-coal' },
  { code: 'equipment', name: '设备健康诊断', path: '/cockpit/board/equipment' },
  { code: 'energy', name: '能耗分析', path: '/cockpit/board/energy' }
]

const defaultHome = () => ({
  plantName: '小保当选煤厂',
  boardDesc: '全厂生产总体运行情况',
  serverTime: '',
  shiftName: '中班',
  duty: { leader: '—', leaderPhone: '—', staff: [] },
  safety: { alarmToday: 0, dangerOpen: 2, dangerHigh: 2 },
  boards: defaultBoards(),
  production: { planOutput: 5000, actualOutput: 4230, finishRate: 84.6 },
  silos: [
    { code: 'YMC1', name: '1#原煤仓', percent: 85 },
    { code: 'YMC2', name: '2#原煤仓', percent: 72 },
    { code: 'YMC3', name: '3#原煤仓', percent: 61 },
    { code: 'YMC4', name: '4#原煤仓', percent: 45 },
    { code: 'JMC1', name: '1#精煤仓', percent: 76 },
    { code: 'JMC2', name: '2#精煤仓', percent: 88 },
    { code: 'JMC3', name: '3#精煤仓', percent: 65 }
  ],
  energyToday: [
    { key: 'elec', label: '电', value: '—', unit: 'kWh', icon: ICON_ELEC },
    { key: 'water', label: '水', value: '—', unit: 'm³', icon: ICON_WATER_E },
    { key: 'drug', label: '药', value: '—', unit: 'L', icon: ICON_DRUG },
    { key: 'media', label: '介', value: '—', unit: 't', icon: ICON_MEDIA },
    { key: 'oil', label: '油', value: '—', unit: 'L', icon: ICON_OIL }
  ],
  qualityProducts: [
    { product: '混煤', moisture: '—', ash: '—', heat: '—' },
    { product: '原煤', moisture: '—', ash: '—', heat: '—' },
    { product: '末煤', moisture: '—', ash: '—', heat: '—' }
  ],
  washStats: {
    screeningB: 12000,
    screeningC: 9525.9,
    screening: 21525.9,
    washRate: 50.55,
    washing: 10838.16,
    cleanCoalYield: 30,
    slimeYield: 20,
    gangueYield: 40
  },
  salesProducts: [
    { label: '矸石', value: '1,250', unit: '吨' },
    { label: '末煤', value: '980', unit: '吨' },
    { label: '块煤', value: '2,000', unit: '吨' }
  ],
  beltFlows: [
    { code: '2301', name: '2301#皮带', value: 520, percent: 85 },
    { code: '2401', name: '2401#皮带', value: 480, percent: 78 },
    { code: '301', name: '301#皮带', value: 320, percent: 52 },
    { code: '302', name: '302#皮带', value: 280, percent: 46 },
    { code: '304', name: '304#皮带', value: 200, percent: 33 }
  ]
})

const home = reactive(defaultHome())

const brandMark = computed(() => (home.plantName || '小').charAt(0))

const tabList = computed(() => {
  const boards = home.boards?.length ? home.boards : defaultBoards()
  return boards.map((b) => ({
    code: b.code ?? b.Code,
    name: b.name ?? b.Name,
    path: b.path ?? b.Path ?? '/cockpit'
  }))
})

const rawSilos = computed(() => home.silos.filter((s) => String(s.code).toUpperCase().startsWith('YMC')))
const cleanSilos = computed(() => home.silos.filter((s) => String(s.code).toUpperCase().startsWith('JMC')))

const displayTime = computed(() => {
  if (home.serverTime) return home.serverTime
  const d = new Date(tick.value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}  ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
})

const dutyStaffText = computed(() => {
  const list = home.duty.staff || []
  return list.length ? list.join('  ') : '—'
})

function fmtNum(n) {
  if (n == null || n === '') return '—'
  return Number(n).toLocaleString('zh-CN')
}

function fmtPct(v) {
  if (v == null || v === '' || v === '—') return '—'
  return String(v).includes('%') ? v : `${v}%`
}

function donutStyle(percent) {
  const p = Math.min(100, Math.max(0, Number(percent) || 0))
  return { background: `conic-gradient(#26a2ff 0 ${p}%, rgba(255,255,255,.18) ${p}%)` }
}

function siloShortName(s) {
  const m = (s.name || '').match(/(\d+#仓)/)
  return m ? m[1] : s.name
}

/** 与 cockpit_silo_level_threshold 默认阈值一致：95/85/15/5 */
function siloPctClass(percent) {
  const p = Number(percent) || 0
  if (p >= 95 || p <= 5) return 'red'
  if (p >= 85 || p <= 15) return 'orange'
  return ''
}

function pick(obj, ...keys) {
  if (!obj) return undefined
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k]
  }
  return undefined
}

function mapHome(data) {
  if (!data) return
  home.plantName = pick(data, 'plantName', 'PlantName') ?? home.plantName
  home.boardDesc = pick(data, 'boardDesc', 'BoardDesc') ?? home.boardDesc
  home.serverTime = pick(data, 'serverTime', 'ServerTime') ?? ''
  home.shiftName = pick(data, 'shiftName', 'ShiftName') ?? '—'

  const duty = data.duty ?? data.Duty ?? {}
  home.duty.leader = pick(duty, 'leader', 'Leader') ?? '—'
  home.duty.leaderPhone = pick(duty, 'leaderPhone', 'LeaderPhone') ?? '—'
  home.duty.staff = pick(duty, 'staff', 'Staff') ?? []

  const safety = data.safety ?? data.Safety ?? {}
  home.safety.alarmToday = pick(safety, 'alarmToday', 'AlarmToday') ?? 0
  home.safety.dangerOpen = pick(safety, 'dangerOpen', 'DangerOpen') ?? 0
  home.safety.dangerHigh = pick(safety, 'dangerHigh', 'DangerHigh') ?? 0

  if (data.boards ?? data.Boards) {
    const boards = data.boards ?? data.Boards
    home.boards = boards.map((b) => ({
      code: b.code ?? b.Code,
      name: b.name ?? b.Name,
      path: (b.code ?? b.Code) === ACTIVE_HOME ? '/cockpit' : (b.path ?? b.Path)
    }))
  }

  const prod = data.production ?? data.Production
  if (prod) {
    home.production.planOutput = pick(prod, 'planOutput', 'PlanOutput') ?? home.production.planOutput
    home.production.actualOutput = pick(prod, 'actualOutput', 'ActualOutput') ?? home.production.actualOutput
    home.production.finishRate = pick(prod, 'finishRate', 'FinishRate') ?? home.production.finishRate
  }

  const silos = data.silos ?? data.Silos
  if (silos?.length) {
    home.silos = silos.map((s) => ({
      code: s.code ?? s.Code,
      name: s.name ?? s.Name,
      percent: s.percent ?? s.Percent ?? 0
    }))
  }

  const energy = data.energyToday ?? data.EnergyToday
  if (energy?.length) mapEnergyItems(energy)

  const qualityProducts = data.qualityProducts ?? data.QualityProducts
  if (qualityProducts?.length) {
    home.qualityProducts = qualityProducts.map((q) => ({
      product: q.product ?? q.Product,
      moisture: q.moisture ?? q.Moisture ?? '—',
      ash: q.ash ?? q.Ash ?? '—',
      heat: q.heat ?? q.Heat ?? '—'
    }))
  }

  const washStats = data.washStats ?? data.WashStats
  if (washStats) {
    home.washStats.screeningB = pick(washStats, 'screeningB', 'ScreeningB') ?? home.washStats.screeningB
    home.washStats.screeningC = pick(washStats, 'screeningC', 'ScreeningC') ?? home.washStats.screeningC
    home.washStats.screening = pick(washStats, 'screening', 'Screening') ?? home.washStats.screening
    home.washStats.washRate = pick(washStats, 'washRate', 'WashRate') ?? home.washStats.washRate
    home.washStats.washing = pick(washStats, 'washing', 'Washing') ?? home.washStats.washing
    home.washStats.cleanCoalYield =
      pick(washStats, 'cleanCoalYield', 'CleanCoalYield', 'lumpYield', 'LumpYield') ??
      home.washStats.cleanCoalYield
    home.washStats.slimeYield = pick(washStats, 'slimeYield', 'SlimeYield') ?? home.washStats.slimeYield
    home.washStats.gangueYield = pick(washStats, 'gangueYield', 'GangueYield') ?? home.washStats.gangueYield
  }

  const salesProducts = data.salesProducts ?? data.SalesProducts
  if (salesProducts?.length) {
    home.salesProducts = salesProducts.map((p) => ({
      label: p.label ?? p.Label,
      value: p.value ?? p.Value ?? '0',
      unit: p.unit ?? p.Unit ?? '吨'
    }))
  }

  const beltFlows = data.beltFlows ?? data.BeltFlows
  if (beltFlows?.length) {
    home.beltFlows = beltFlows.map((b) => ({
      code: b.code ?? b.Code,
      name: b.name ?? b.Name,
      value: b.value ?? b.Value ?? 0,
      percent: b.percent ?? b.Percent ?? 0
    }))
  }
}

function onTabClick(tab) {
  activeTabCode.value = tab.code
  if (tab.code === ACTIVE_HOME) return
  if (tab.path) router.push(tab.path)
}

function mapEnergyItems(items) {
  home.energyToday = items.map((e) => ({
    key: e.key ?? e.Key,
    label: e.label ?? e.Label,
    value: e.value ?? e.Value ?? '0',
    unit: e.unit ?? e.Unit ?? '',
    icon: ENERGY_ICONS[e.key ?? e.Key] ?? ICON_ELEC
  }))
}

async function loadEnergy() {
  try {
    const res = await cockpitBoardEnergy({
      searchType: energySearchType.value,
      shiftName: energySearchType.value === 1 ? home.shiftName : undefined
    })
    if (res?.code === 200) {
      const data = res.data ?? {}
      energyPeriodLabel.value = data.periodLabel ?? data.PeriodLabel ?? ''
      const items = data.items ?? data.Items
      if (items?.length) mapEnergyItems(items)
    }
  } catch {
    /* 保留首页已加载的能耗占位 */
  }
}

function setEnergyPeriod(type) {
  if (energySearchType.value === type) return
  energySearchType.value = type
  loadEnergy()
}

async function load() {
  loading.value = true
  const timeout = window.setTimeout(() => {
    loading.value = false
  }, 15000)
  try {
    const res = await cockpitBoardHome()
    if (res?.code === 200) {
      mapHome(res.data)
      await loadEnergy()
    } else {
      ElMessage.error(res?.msg || '加载失败')
    }
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    window.clearTimeout(timeout)
    loading.value = false
  }
}

onMounted(() => {
  load()
  clockTimer = window.setInterval(() => {
    tick.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (clockTimer) window.clearInterval(clockTimer)
})
</script>

<style scoped lang="less">
@import './styles/dashboard.less';
</style>
