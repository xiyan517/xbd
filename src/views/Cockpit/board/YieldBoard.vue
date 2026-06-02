<template>
  <BoardShell title="产量产率看板" active-code="yield" :loading="loading">
    <div class="yield-board">
      <div class="yield-kpi-row">
        <div class="yield-kpi">
          <div class="yield-kpi__icon">📊</div>
          <div class="yield-kpi__body">
            <div class="yield-kpi__label">日产量（块精煤）</div>
            <div class="yield-kpi__value">{{ fmt(out.day) }}<small>吨</small></div>
          </div>
        </div>
        <div class="yield-kpi yield-kpi--month">
          <div class="yield-kpi__icon">📅</div>
          <div class="yield-kpi__body">
            <div class="yield-kpi__label">月产量（块精煤）</div>
            <div class="yield-kpi__value">{{ fmt(out.month) }}<small>吨</small></div>
          </div>
        </div>
        <div class="yield-kpi yield-kpi--year">
          <div class="yield-kpi__icon">📒</div>
          <div class="yield-kpi__body">
            <div class="yield-kpi__label">年产量（块精煤）</div>
            <div class="yield-kpi__value">{{ fmt(out.year) }}<small>吨</small></div>
          </div>
        </div>
      </div>

      <div class="yield-mid">
        <div class="yield-left-col">
          <CockpitPanel title="入洗原煤" class="yield-wash-panel" fill>
            <div class="yield-wash">
              <div class="yield-wash__visual">⛏</div>
              <div class="yield-wash__value">{{ fmt(wash.dayActual) }}<small>吨</small></div>
              <div class="yield-wash__meta">
                <div class="yield-wash__meta-item">
                  <div class="label">日计划</div>
                  <div class="value">{{ fmt(wash.dayPlan) }}</div>
                </div>
                <div class="yield-wash__meta-item ok">
                  <div class="label">完成率</div>
                  <div class="value">{{ wash.finishRate ?? '—' }}%</div>
                </div>
                <div class="yield-wash__meta-item">
                  <div class="label">筛分量</div>
                  <div class="value">{{ fmt(wash.screening) }}</div>
                </div>
                <div class="yield-wash__meta-item">
                  <div class="label">入洗率</div>
                  <div class="value">{{ eff.washRate ?? '—' }}%</div>
                </div>
              </div>
            </div>
          </CockpitPanel>

          <CockpitPanel title="矸石" class="yield-gangue-panel">
            <div class="yield-gangue">
              <div class="yield-gangue__hero">
                <span class="label">入洗矸石量</span>
                <span class="value">{{ fmt(gangue.gangueWash) }}<small>吨</small></span>
              </div>
              <div class="yield-gangue__meta">
                <div class="yield-gangue__meta-item">
                  <div class="label">入洗含矸率</div>
                  <div class="value warn">{{ gangue.washGangueRate ?? '—' }}%</div>
                </div>
                <div class="yield-gangue__meta-item">
                  <div class="label">入选含矸率</div>
                  <div class="value warn">{{ gangue.rawGangueRate ?? '—' }}%</div>
                </div>
                <div class="yield-gangue__meta-item">
                  <div class="label">TDS矸石</div>
                  <div class="value">{{ fmt(gangue.tdsTotal) }}<small>t</small></div>
                </div>
                <div class="yield-gangue__meta-item">
                  <div class="label">旁路/入洗TDS</div>
                  <div class="value sub">{{ fmt(gangue.bypassTds) }} / {{ fmt(gangue.washTds) }}</div>
                </div>
              </div>
            </div>
          </CockpitPanel>
        </div>

        <CockpitPanel title="产品产量" class="yield-product-panel" fill>
          <div class="yield-product-cards yield-product-cards--2">
            <div
              v-for="p in displayProducts"
              :key="p.name"
              class="yield-product-card"
              :class="productClass(p.name)"
            >
              <div class="yield-product-card__icon">{{ productIcon(p.name) }}</div>
              <div class="yield-product-card__body">
                <div class="yield-product-card__name">{{ p.name }}</div>
                <div class="yield-product-card__stats">
                  <span>产量<b>{{ fmt(p.tons) }}</b>吨</span>
                  <span>产率<b>{{ p.yieldPct ?? '—' }}</b>%</span>
                </div>
              </div>
            </div>
          </div>
          <div class="yield-eff-row">
            <span>块精煤产率 <b>{{ eff.cleanCoalYield ?? '—' }}%</b></span>
            <span>数量效率 <b>{{ eff.quantityEfficiency ?? '—' }}%</b></span>
            <span>理论产率 <b>{{ eff.theoryYield ?? '—' }}%</b></span>
          </div>
        </CockpitPanel>

        <CockpitPanel title="产品占比" class="yield-share-panel" fill>
          <div class="yield-chart" ref="shareRef"></div>
        </CockpitPanel>
      </div>

      <CockpitPanel title="产率趋势（%）" class="yield-trend-panel">
        <div class="yield-chart yield-chart--trend" ref="yieldRef"></div>
      </CockpitPanel>
    </div>
  </BoardShell>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { cockpitBoardYield } from '@/api/cockpit'
import BoardShell from './BoardShell.vue'
import CockpitPanel from '../components/CockpitPanel.vue'
import { buildMultiLineOption, buildYieldShareDonutOption, initCockpitChart } from '../utils/cockpitChart'

const PRODUCT_ORDER = ['块精煤产量', '煤泥量']
const PRODUCT_ICONS = { 块精煤产量: '◆', 煤泥量: '●' }
const TREND_COLORS = { cleanCoal: '#3aa6ff', slime: '#5dffb0', gangue: '#ffb347' }

const loading = ref(false)
const data = reactive({
  output: {},
  washRaw: {},
  products: [],
  shares: [],
  yieldTrend: [],
  efficiency: {},
  gangue: {}
})
const out = computed(() => data.output || {})
const wash = computed(() => data.washRaw || {})
const eff = computed(() => data.efficiency || {})
const gangue = computed(() => data.gangue || {})
const shareRef = ref()
const yieldRef = ref()
const charts = []

const displayProducts = computed(() => {
  const map = Object.fromEntries((data.products || []).map((p) => [p.name, p]))
  return PRODUCT_ORDER.map((name) => map[name] || { name, tons: 0, yieldPct: 0 })
})

const shareTotal = computed(() =>
  (data.shares || []).reduce((s, x) => s + (Number(x.tons) || 0), 0)
)

const fmt = (n) => (n == null || n === '' ? '—' : Number(n).toLocaleString())

function productClass(name) {
  if (name === '块精煤产量') return 'yield-product-card--lump'
  return 'yield-product-card--slime'
}

function productIcon(name) {
  return PRODUCT_ICONS[name] || '●'
}

function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] !== undefined) return obj[k]
  }
  return undefined
}

function mapData(raw) {
  const d = raw || {}
  data.output = d.output ?? d.Output ?? {}
  data.washRaw = d.washRaw ?? d.WashRaw ?? {}
  data.efficiency = d.efficiency ?? d.Efficiency ?? {}
  data.gangue = d.gangue ?? d.Gangue ?? {}
  data.products = (d.products ?? d.Products ?? []).map((p) => ({
    name: p.name ?? p.Name,
    tons: pick(p, 'tons', 'Tons') ?? 0,
    yieldPct: pick(p, 'yieldPct', 'YieldPct') ?? 0
  }))
  data.shares = (d.shares ?? d.Shares ?? []).map((s) => ({
    name: s.name ?? s.Name,
    tons: pick(s, 'tons', 'Tons') ?? 0,
    percent: pick(s, 'percent', 'Percent') ?? 0
  }))
  data.yieldTrend = (d.yieldTrend ?? d.YieldTrend ?? []).map((t) => ({
    date: t.date ?? t.Date,
    cleanCoalYield: pick(t, 'cleanCoalYield', 'CleanCoalYield', 'lumpYield', 'LumpYield') ?? 0,
    slimeYield: pick(t, 'slimeYield', 'SlimeYield') ?? 0,
    gangueYield: pick(t, 'gangueYield', 'GangueYield') ?? 0
  }))
}

function renderCharts() {
  charts.forEach((c) => c?.dispose())
  charts.length = 0

  const shares = data.shares || []
  if (shareRef.value && shares.length) {
    charts.push(
      initCockpitChart(
        shareRef.value,
        buildYieldShareDonutOption(
          shares.map((s) => ({
            name: `${s.name} ${fmt(s.tons)} (${s.percent}%)`,
            value: s.tons
          })),
          `${fmt(shareTotal.value)}\n总产量`
        )
      )
    )
  }

  const tr = data.yieldTrend || []
  if (yieldRef.value && tr.length) {
    charts.push(
      initCockpitChart(
        yieldRef.value,
        buildMultiLineOption(
          tr.map((t) => t.date),
          [
            { name: '块精煤产率', data: tr.map((t) => t.cleanCoalYield), color: TREND_COLORS.cleanCoal },
            { name: '煤泥产率', data: tr.map((t) => t.slimeYield), color: TREND_COLORS.slime },
            { name: '入洗矸石产率', data: tr.map((t) => t.gangueYield), color: TREND_COLORS.gangue }
          ]
        )
      )
    )
  }
}

async function load() {
  loading.value = true
  try {
    const res = await cockpitBoardYield()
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
@import '../styles/yield-board.less';
</style>
