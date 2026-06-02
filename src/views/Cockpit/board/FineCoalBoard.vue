<template>
  <BoardShell title="精煤产率分析" active-code="fine-coal" :loading="loading">
    <div class="fine-board">
      <!-- 顶部 KPI -->
      <div class="fine-kpi-row">
        <div class="fine-kpi fine-kpi--yield">
          <div class="fine-kpi__label">精煤产率</div>
          <div class="fine-kpi__value">{{ fmtPct(s.yieldPct) }}</div>
          <div class="fine-kpi__delta" :class="deltaClass('yield', s.deltaYield)">
            {{ deltaText(s.deltaYield, '%') }} 较昨日
          </div>
        </div>
        <div class="fine-kpi fine-kpi--ash">
          <div class="fine-kpi__label">灰分 (%)</div>
          <div class="fine-kpi__value">{{ fmt(s.ash) }}</div>
          <div class="fine-kpi__delta" :class="deltaClass('ash', s.deltaAsh)">
            {{ deltaText(s.deltaAsh) }} 较昨日
          </div>
        </div>
        <div class="fine-kpi fine-kpi--moisture">
          <div class="fine-kpi__label">水分 (%)</div>
          <div class="fine-kpi__value">{{ fmt(s.moisture) }}</div>
          <div class="fine-kpi__delta" :class="deltaClass('moisture', s.deltaMoisture)">
            {{ deltaText(s.deltaMoisture) }} 较昨日
          </div>
        </div>
        <div class="fine-kpi fine-kpi--heat">
          <div class="fine-kpi__label">发热量 (kcal/kg)</div>
          <div class="fine-kpi__value">{{ fmt(s.heat, 0) }}</div>
          <div class="fine-kpi__delta" :class="deltaClass('heat', s.deltaHeat)">
            {{ deltaText(s.deltaHeat) }} 较昨日
          </div>
        </div>
      </div>

      <div class="fine-body">
        <!-- 左：近7日趋势 -->
        <div class="fine-trends-col">
          <CockpitPanel title="指标趋势（近7日）" fill>
            <div
              v-for="item in sparkItems"
              :key="item.key"
              class="fine-spark-box"
            >
              <div class="fine-spark-box__title">{{ item.label }}</div>
              <div class="fine-spark-box__chart" :ref="(el) => setSparkRef(item.key, el)"></div>
            </div>
          </CockpitPanel>
        </div>

        <!-- 中：仪表盘 + 表格 -->
        <div class="fine-mid-col">
          <CockpitPanel title="指标变化（今日对比）" class="fine-mid-panel">
            <div class="fine-gauge-row">
              <div v-for="(g, i) in gauges" :key="i" class="fine-gauge-item">
                <div class="fine-gauge-item__title">{{ g.name }}</div>
                <div class="fine-gauge-item__chart" :ref="(el) => setGaugeRef(i, el)"></div>
                <div class="fine-gauge-item__delta">
                  较昨日 <b>{{ deltaText(g.delta) }}</b>
                </div>
              </div>
            </div>
          </CockpitPanel>
          <CockpitPanel title="关键指标变化（近7日）" class="fine-table-panel" fill>
            <div class="fine-table-wrap">
              <table class="fine-table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>产率%</th>
                    <th>灰分</th>
                    <th>水分</th>
                    <th>发热量</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in dailyTable" :key="i">
                    <td>{{ r.date }}</td>
                    <td>{{ fmtPct(r.yield, false) }}</td>
                    <td>{{ fmt(r.ash) }}</td>
                    <td>{{ fmt(r.moisture) }}</td>
                    <td>{{ fmt(r.heat, 0) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CockpitPanel>
        </div>

        <!-- 右：影响因素 -->
        <CockpitPanel title="影响因素分析" class="fine-factors-panel" fill>
          <div class="fine-factor-list">
            <div v-for="(f, i) in factors" :key="i" class="fine-factor">
              <div class="fine-factor__head">
                <span class="fine-factor__name">
                  <span class="fine-factor__icon">{{ factorIcon(f.name) }}</span>
                  {{ f.name }}
                </span>
                <span class="fine-factor__value">
                  {{ fmt(f.value) }}{{ f.unit ? ` ${f.unit}` : '' }}
                </span>
              </div>
              <div class="fine-factor__bar">
                <div
                  class="fine-factor__bar-fill"
                  :class="levelBarClass(f.level)"
                  :style="{ width: `${f.barPct ?? 50}%` }"
                ></div>
              </div>
              <div class="fine-factor__level">影响程度：{{ f.level ?? '—' }}</div>
            </div>
          </div>
        </CockpitPanel>
      </div>
    </div>
  </BoardShell>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { cockpitBoardFineCoal } from '@/api/cockpit'
import BoardShell from './BoardShell.vue'
import CockpitPanel from '../components/CockpitPanel.vue'
import { buildGaugeOption, buildMiniSparkOption, initCockpitChart } from '../utils/cockpitChart'

const SPARK_CONFIG = [
  { key: 'yield', label: '精煤产率', field: 'yield', color: '#3aa6ff' },
  { key: 'ash', label: '灰分', field: 'ash', color: '#5dffb0' },
  { key: 'moisture', label: '水分', field: 'moisture', color: '#7dd3fc' },
  { key: 'heat', label: '发热量', field: 'heat', color: '#ffb347' }
]

const GAUGE_COLORS = ['#5dffb0', '#7dd3fc', '#ffb347']
const FACTOR_ICONS = {
  入洗原煤灰分: '🪨',
  入洗原煤水分: '💧',
  浮选药剂用量: '🧪',
  吨煤介耗: '⚙',
  煤泥水浓度: '🌊',
  带煤时间: '⏱'
}

const loading = ref(false)
const data = reactive({
  summary: {},
  trends: {},
  gauges: [],
  dailyTable: [],
  factors: []
})
const s = computed(() => data.summary || {})
const gauges = computed(() => data.gauges || [])
const dailyTable = computed(() => data.dailyTable || [])
const factors = computed(() => data.factors || [])

const sparkItems = SPARK_CONFIG
const sparkRefs = {}
const gaugeRefs = {}
const charts = []

function setSparkRef(key, el) {
  if (el) sparkRefs[key] = el
}
function setGaugeRef(i, el) {
  if (el) gaugeRefs[i] = el
}

function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] !== undefined) return obj[k]
  }
  return undefined
}

function fmt(n, digits = 2) {
  if (n == null || n === '') return '—'
  return Number(n).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
}

function fmtPct(n, withUnit = true) {
  if (n == null || n === '') return '—'
  return withUnit ? `${n}%` : String(n)
}

function deltaText(v, suffix = '') {
  if (v == null || v === '') return '—'
  const n = Number(v)
  const sign = n > 0 ? '+' : ''
  return `${sign}${n}${suffix}`
}

function deltaClass(metric, v) {
  if (v == null || v === '' || Number(v) === 0) return 'neutral'
  const n = Number(v)
  if (metric === 'yield' || metric === 'heat') return n > 0 ? 'up-good' : 'down-bad'
  return n < 0 ? 'down-good' : 'up-bad'
}

function factorIcon(name) {
  return FACTOR_ICONS[name] || '●'
}

function levelBarClass(level) {
  if (level === '高') return 'fine-factor__bar-fill--high'
  if (level === '低') return 'fine-factor__bar-fill--low'
  return 'fine-factor__bar-fill--mid'
}

function ensureArray(val) {
  return Array.isArray(val) ? val : []
}

function mapTrend(list) {
  return ensureArray(list).map((t) => ({
    date: t.date ?? t.Date,
    value: pick(t, 'value', 'Value')
  }))
}

function mapFactors(d) {
  const val = d?.factors ?? d?.Factors
  if (Array.isArray(val)) {
    return val.map((f) => ({
      name: f.name ?? f.Name,
      value: pick(f, 'value', 'Value'),
      unit: f.unit ?? f.Unit ?? '',
      level: f.level ?? f.Level ?? '中',
      barPct: pick(f, 'barPct', 'BarPct') ?? 50
    }))
  }
  if (val && typeof val === 'object') {
    const legacy = [
      { key: 'rawAsh', name: '入洗原煤灰分', unit: '%' },
      { key: 'washAsh', name: '洗选灰分', unit: '%' },
      { key: 'flocculant', name: '絮凝剂(袋)', unit: '' },
      { key: 'coagulant', name: '凝聚剂(袋)', unit: '' },
      { key: 'slurryDensity', name: '煤泥水浓度', unit: 'g/L' }
    ]
    return legacy
      .map(({ key, name, unit }) => ({
        name,
        value: pick(val, key, key.charAt(0).toUpperCase() + key.slice(1)),
        unit,
        level: '中',
        barPct: 50
      }))
      .filter((f) => f.value != null && f.value !== '')
  }
  return []
}

function buildDailyTableFromTrends(trends) {
  const base = trends.yield || []
  if (!base.length) return []
  return base.map((row, i) => ({
    date: row.date,
    yield: row.value,
    ash: trends.ash[i]?.value,
    moisture: trends.moisture[i]?.value,
    heat: trends.heat[i]?.value
  }))
}

function mapData(raw) {
  const d = raw || {}
  const sum = d.summary ?? d.Summary ?? {}
  const fineCoal = d.fineCoal ?? d.FineCoal ?? {}
  const cmp = d.compareYesterday ?? d.CompareYesterday ?? {}

  data.summary = {
    yieldPct: pick(sum, 'yieldPct', 'YieldPct') ?? pick(fineCoal, 'yieldPct', 'YieldPct'),
    ash: pick(sum, 'ash', 'Ash') ?? pick(fineCoal, 'ash', 'Ash'),
    moisture: pick(sum, 'moisture', 'Moisture') ?? pick(fineCoal, 'moisture', 'Moisture'),
    heat: pick(sum, 'heat', 'Heat') ?? pick(fineCoal, 'heat', 'Heat'),
    deltaYield: pick(sum, 'deltaYield', 'DeltaYield'),
    deltaAsh: pick(sum, 'deltaAsh', 'DeltaAsh') ?? pick(cmp, 'ash', 'Ash'),
    deltaMoisture: pick(sum, 'deltaMoisture', 'DeltaMoisture') ?? pick(cmp, 'moisture', 'Moisture'),
    deltaHeat: pick(sum, 'deltaHeat', 'DeltaHeat') ?? pick(cmp, 'heat', 'Heat')
  }

  const tr = d.trends ?? d.Trends ?? {}
  data.trends = {
    yield: mapTrend(tr.yield ?? tr.Yield ?? tr.fineYield ?? tr.FineYield),
    ash: mapTrend(tr.ash ?? tr.Ash),
    moisture: mapTrend(tr.moisture ?? tr.Moisture),
    heat: mapTrend(tr.heat ?? tr.Heat)
  }

  const gaugeRaw = ensureArray(d.gauges ?? d.Gauges)
  data.gauges =
    gaugeRaw.length > 0
      ? gaugeRaw.map((g) => ({
          name: g.name ?? g.Name,
          value: pick(g, 'value', 'Value'),
          min: pick(g, 'min', 'Min') ?? 0,
          max: pick(g, 'max', 'Max') ?? 100,
          delta: pick(g, 'delta', 'Delta'),
          unit: g.unit ?? g.Unit
        }))
      : [
          { name: '灰分', value: data.summary.ash, min: 15, max: 25, delta: data.summary.deltaAsh, unit: '%' },
          { name: '水分', value: data.summary.moisture, min: 10, max: 15, delta: data.summary.deltaMoisture, unit: '%' },
          {
            name: '发热量',
            value: data.summary.heat,
            min: 5200,
            max: 5600,
            delta: data.summary.deltaHeat,
            unit: 'kcal/kg'
          }
        ]

  const tableRaw = ensureArray(d.dailyTable ?? d.DailyTable)
  data.dailyTable =
    tableRaw.length > 0
      ? tableRaw.map((r) => ({
          date: r.date ?? r.Date,
          yield: pick(r, 'yield', 'Yield'),
          ash: pick(r, 'ash', 'Ash'),
          moisture: pick(r, 'moisture', 'Moisture'),
          heat: pick(r, 'heat', 'Heat')
        }))
      : buildDailyTableFromTrends(data.trends)

  data.factors = mapFactors(d)
}

function renderCharts() {
  charts.forEach((c) => c?.dispose())
  charts.length = 0

  SPARK_CONFIG.forEach(({ key, field, color }) => {
    const el = sparkRefs[key]
    const series = data.trends[field] || []
    if (!el || !series.length) return
    charts.push(
      initCockpitChart(
        el,
        buildMiniSparkOption(
          series.map((t) => t.date),
          series.map((t) => t.value ?? 0),
          color
        )
      )
    )
  })

  gauges.value.forEach((g, i) => {
    const el = gaugeRefs[i]
    if (!el) return
    charts.push(
      initCockpitChart(el, buildGaugeOption(g.value, g.min, g.max, GAUGE_COLORS[i % 3]))
    )
  })
}

async function load() {
  loading.value = true
  try {
    const res = await cockpitBoardFineCoal()
    if (res?.code === 200) {
      mapData(res.data)
      await nextTick()
      renderCharts()
    } else ElMessage.error(res?.msg || '加载失败')
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
onUnmounted(() => charts.forEach((c) => c?.dispose()))
</script>

<style scoped lang="less">
@import '../styles/fine-coal-board.less';
</style>
