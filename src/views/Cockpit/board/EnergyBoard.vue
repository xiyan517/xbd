<template>
  <BoardShell title="能耗分析" active-code="energy" :loading="loading">
    <div class="energy-board">
      <!-- 周期切换 -->
      <div class="energy-toolbar">
        <div class="energy-period-tabs">
          <button
            v-for="p in periods"
            :key="p.key"
            type="button"
            class="energy-period-tab"
            :class="{ 'energy-period-tab--active': period === p.key }"
            @click="setPeriod(p.key)"
          >
            {{ p.label }}耗
          </button>
        </div>
        <div class="energy-toolbar__meta">
          <span>{{ periodLabel }}</span>
          <span v-if="data._mock" class="preview-tag">预览数据</span>
        </div>
      </div>

      <!-- 五类 KPI -->
      <div class="energy-type-row">
        <div
          v-for="t in types"
          :key="t.key"
          class="energy-type-kpi"
          :class="{ 'energy-type-kpi--active': focusType === t.key }"
          :style="{ '--type-color': t.color }"
          @click="focusType = t.key"
        >
          <div class="energy-type-kpi__head">
            <div class="energy-type-kpi__icon">{{ t.icon }}</div>
            <div class="energy-type-kpi__name">{{ t.name }}</div>
          </div>
          <div class="energy-type-kpi__total">
            {{ fmtSummary(t, 'total') }}<small>{{ t.unit }}</small>
          </div>
          <div class="energy-type-kpi__foot">
            <template v-if="t.key === 'drug' && t.subTypes?.length">
              <span
                v-for="st in t.subTypes"
                :key="st.key"
                class="energy-type-kpi__sub"
                :style="{ color: st.color }"
              >
                {{ st.name }} {{ fmtCompact(subSummary(st).total) }}
              </span>
            </template>
            <template v-else>
              <span class="energy-type-kpi__per">{{ fmtSummary(t, 'perTon') }} {{ t.perLabel }}</span>
            </template>
            <span class="energy-type-kpi__yoy" :class="yoyDir(t)">{{ fmtYoy(summaryOf(t).yoyPct) }}</span>
          </div>
        </div>
      </div>

      <!-- 综合趋势 + 同比 -->
      <div class="energy-main">
        <CockpitPanel :title="trendTitle" class="energy-chart-box" fill>
          <div class="energy-type-filter" style="margin-bottom: 6px">
            <button
              type="button"
              class="energy-type-chip"
              :class="{ 'energy-type-chip--active': focusType === 'all' }"
              @click="focusType = 'all'"
            >
              全部
            </button>
            <button
              v-for="t in types"
              :key="'chip-' + t.key"
              type="button"
              class="energy-type-chip"
              :class="{ 'energy-type-chip--active': focusType === t.key }"
              :style="{ '--chip-color': t.color }"
              @click="focusType = t.key"
            >
              {{ t.name }}
            </button>
          </div>
          <div class="energy-chart" ref="overviewRef"></div>
        </CockpitPanel>

        <CockpitPanel :title="compareTitle" class="energy-chart-box" fill>
          <div class="energy-compare-head">
            <span>
              {{ compareLabels.current }}<strong>{{ fmt(activeSummary.total) }}</strong> {{ activeUnit }}
            </span>
            <span>
              {{ compareLabels.previous }}<strong>{{ fmt(activeSummary.prevTotal) }}</strong> {{ activeUnit }}
            </span>
            <span>
              同比<strong :class="yoyClass(activeSummary.yoyPct)">{{ fmtYoy(activeSummary.yoyPct) }}</strong>
            </span>
          </div>
          <div class="energy-chart" ref="compareRef"></div>
        </CockpitPanel>
      </div>

      <!-- 五类明细趋势 -->
      <div class="energy-detail-row">
        <CockpitPanel
          v-for="t in types"
          :key="'detail-' + t.key"
          :title="detailTitle(t)"
          class="energy-detail-card"
        >
          <div class="energy-detail-chart" :ref="(el) => setDetailRef(t.key, el)"></div>
          <div class="energy-detail-stats">
            <template v-if="t.key === 'drug' && t.subTypes?.length">
              <div v-for="st in t.subTypes" :key="st.key">
                {{ st.name }}
                <span class="val" :style="{ color: st.color }">{{ fmtCompact(subSummary(st).total) }}</span>
              </div>
              <div>
                合计
                <span class="val">{{ fmtCompact(summaryOf(t).total) }}</span>
              </div>
            </template>
            <template v-else>
              <div>
                日
                <span class="val">{{ fmtCompact(t.summary.day.total) }}</span>
              </div>
              <div>
                月
                <span class="val">{{ fmtCompact(t.summary.month.total) }}</span>
              </div>
              <div>
                年
                <span class="val">{{ fmtCompact(t.summary.year.total) }}</span>
              </div>
            </template>
          </div>
        </CockpitPanel>
      </div>
    </div>
  </BoardShell>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { cockpitBoardEnergyAnalysis } from '@/api/cockpit'
import BoardShell from './BoardShell.vue'
import CockpitPanel from '../components/CockpitPanel.vue'
import {
  ENERGY_PERIODS,
  normalizeEnergyBoard
} from '../utils/energyBoardData'
import { buildBarLineYoyOption, buildMultiLineOption, initCockpitChart } from '../utils/cockpitChart'

const loading = ref(false)
const period = ref('month')
const focusType = ref('all')
const periods = ENERGY_PERIODS

const data = reactive({
  periodLabels: { day: '', month: '', year: '' },
  types: [],
  _mock: true
})

const types = computed(() => data.types || [])

const periodLabel = computed(() => {
  const pl = data.periodLabels || {}
  if (period.value === 'day') return pl.day || '—'
  if (period.value === 'year') return pl.year ? `${pl.year}年` : '—'
  return pl.month || '—'
})

const trendTitle = computed(() => {
  if (period.value === 'day') return '日耗趋势（近7日）'
  if (period.value === 'year') return '年耗趋势（按月）'
  return '月耗趋势（按日）'
})

const compareTitle = computed(() => {
  if (period.value === 'day') return '日耗同比'
  if (period.value === 'year') return '年耗同比'
  return '月耗同比'
})

const compareLabels = computed(() => {
  if (period.value === 'day') return { current: '今日', previous: '昨日' }
  if (period.value === 'year') return { current: '今年', previous: '去年' }
  return { current: '本月', previous: '上月' }
})

const barLineNames = computed(() => {
  if (period.value === 'day') return { current: '今日', previous: '昨日', yoy: '同比' }
  if (period.value === 'year') return { current: '今年', previous: '去年', yoy: '同比' }
  return { current: '本月', previous: '上月', yoy: '同比' }
})

const activeTypeObj = computed(() => {
  if (focusType.value === 'all') return types.value[0]
  return types.value.find((t) => t.key === focusType.value) || types.value[0]
})

const activeUnit = computed(() => activeTypeObj.value?.unit || '')

const activeSummary = computed(() => {
  const t = activeTypeObj.value
  if (!t) return { total: 0, prevTotal: 0, yoyPct: 0 }
  const s = summaryOf(t)
  return {
    total: s.total,
    prevTotal: s.prevTotal || Math.round(s.total / (1 + (s.yoyPct || 0) / 100)),
    yoyPct: s.yoyPct
  }
})

const overviewRef = ref()
const compareRef = ref()
const detailRefs = {}
const charts = []

function setDetailRef(key, el) {
  if (el) detailRefs[key] = el
}

function summaryOf(t) {
  return t.summary?.[period.value] || { total: 0, perTon: 0, yoyPct: 0, prevTotal: 0 }
}

function subSummary(st) {
  return st.summary?.[period.value] || { total: 0, perTon: 0, yoyPct: 0, prevTotal: 0 }
}

function detailTitle(t) {
  if (t.key === 'drug') return '煤泥水药剂（絮凝剂/凝聚剂）'
  return t.name
}

function drugTrendLines(t) {
  const tr = t?.trend?.[period.value]
  if (!tr?.lines?.length) return []
  return tr.lines.map((ln) => ({
    name: ln.name,
    data: ln.data,
    color: ln.color
  }))
}

function buildOverviewSeries(list) {
  if (focusType.value === 'drug') {
    const drug = list.find((t) => t.key === 'drug')
    const lines = drugTrendLines(drug)
    if (lines.length) return lines
  }

  if (focusType.value !== 'all') {
    const t = list.find((x) => x.key === focusType.value)
    if (t?.key === 'drug') {
      const lines = drugTrendLines(t)
      if (lines.length) return lines
    }
    return [
      {
        name: t?.name || '',
        data: t?.trend?.[period.value]?.current || [],
        color: t?.color || '#3aa6ff'
      }
    ]
  }

  const series = []
  list.forEach((t) => {
    if (t.key === 'drug') {
      const lines = drugTrendLines(t)
      if (lines.length) {
        series.push(...lines)
        return
      }
    }
    series.push({
      name: t.name,
      data: t.trend?.[period.value]?.current || [],
      color: t.color
    })
  })
  return series
}

function renderTypeChart(t, el) {
  const trend = t.trend?.[period.value]
  if (!el || !trend?.categories?.length) return

  if (t.key === 'drug') {
    const lines = drugTrendLines(t)
    if (lines.length >= 2) {
      charts.push(initCockpitChart(el, buildMultiLineOption(trend.categories, lines)))
      return
    }
  }

  charts.push(
    initCockpitChart(
      el,
      buildBarLineYoyOption(trend.categories, trend.current, trend.previous, trend.yoyLine, {
        current: barLineNames.value.current,
        previous: barLineNames.value.previous,
        yoy: '同比'
      })
    )
  )
}

function fmtSummary(t, field) {
  const s = summaryOf(t)
  if (field === 'perTon') return fmtDec(s.perTon)
  return fmt(s.total)
}

function fmt(n) {
  if (n == null || n === '') return '—'
  return Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 })
}

function fmtDec(n) {
  if (n == null || n === '') return '—'
  return Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtCompact(n) {
  if (n == null) return '—'
  const v = Number(n)
  if (v >= 10000) return `${(v / 10000).toFixed(1)}万`
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`
  return fmt(v)
}

function fmtYoy(v) {
  if (v == null || v === '') return '—'
  const n = Number(v)
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`
}

function yoyClass(v) {
  if (v == null) return ''
  return Number(v) >= 0 ? 'yoy-up' : 'yoy-down'
}

function yoyDir(t) {
  const v = summaryOf(t).yoyPct
  if (v == null) return ''
  return Number(v) >= 0 ? 'up' : 'down'
}

function mapPayload(raw) {
  if (!raw) {
    data.periodLabels = { day: '', month: '', year: '' }
    data.types = []
    data._mock = false
    return
  }
  data.periodLabels = raw.periodLabels
  data.types = raw.types
  data._mock = raw._mock === true
}

function setPeriod(key) {
  period.value = key
}

function renderCharts() {
  charts.forEach((c) => c?.dispose())
  charts.length = 0

  const list = types.value
  if (!list.length) return

  const cats = list[0]?.trend?.[period.value]?.categories || []

  if (overviewRef.value && cats.length) {
    charts.push(
      initCockpitChart(overviewRef.value, buildMultiLineOption(cats, buildOverviewSeries(list)))
    )
  }

  const focus = focusType.value === 'drug'
    ? list.find((t) => t.key === 'drug')
    : activeTypeObj.value
  const tr = focus?.trend?.[period.value]
  if (compareRef.value && tr?.categories?.length) {
    if (focus?.key === 'drug') {
      const lines = drugTrendLines(focus)
      if (lines.length >= 2) {
        charts.push(initCockpitChart(compareRef.value, buildMultiLineOption(tr.categories, lines)))
      }
    } else {
      charts.push(
        initCockpitChart(
          compareRef.value,
          buildBarLineYoyOption(tr.categories, tr.current, tr.previous, tr.yoyLine, barLineNames.value)
        )
      )
    }
  }

  list.forEach((t) => {
    renderTypeChart(t, detailRefs[t.key])
  })
}

async function load() {
  loading.value = true
  try {
    const res = await cockpitBoardEnergyAnalysis()
    if (res?.code === 200) {
      const normalized = normalizeEnergyBoard(res.data)
      mapPayload(normalized)
      await nextTick()
      try {
        renderCharts()
      } catch (err) {
        console.error(err)
      }
      if (!normalized?.types?.length) {
        ElMessage.warning('暂无能耗数据，请确认能耗管理已录入')
      }
    } else {
      ElMessage.error(res?.msg || '加载失败')
    }
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

watch([period, focusType], async () => {
  await nextTick()
  renderCharts()
})

onMounted(load)
onUnmounted(() => charts.forEach((c) => c?.dispose()))
</script>

<style scoped lang="less">
@import '../styles/energy-board.less';
</style>
