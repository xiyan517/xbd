<template>
  <div class="coal-forecast-panel">
    <section class="coal-forecast-panel__block">
      <p class="coal-forecast-panel__hint">
        已按默认条件加载预测列表；调整条件后点「查询」将弹出预测记录列表，选择记录进行对比。
      </p>
      <div class="db-toolbar coal-forecast-panel__toolbar">
        <div class="cm-section__title">预测列表查询</div>
        <div class="db-toolbar__actions">
          <el-button plain class="db-toolbar__btn db-toolbar__btn--config" @click="openForecastListDialog">
            预测记录列表
            <el-badge v-if="forecastRows.length" :value="forecastRows.length" class="fc-list-badge" />
          </el-button>
        </div>
      </div>
      <SearchBox
        ref="forecastSearchRef"
        class="coal-forecast-panel__search"
        :search-list="forecastSearchList"
        @search="onForecastSearch"
        @reset="onForecastReset"
      />
    </section>

    <section class="coal-forecast-panel__block coal-forecast-panel__compare" v-loading="fvLoading">
      <div class="cm-section__head fc-card-head">
        <div class="coal-forecast-panel__compare-head">
          <div class="cm-section__title">预测 vs 实际对比分析</div>
          <div v-if="compareContextLabel" class="fv-compare-sub coal-forecast-panel__context">{{ compareContextLabel }}</div>
        </div>
        <div class="coal-forecast-panel__status">
          <el-tag v-if="selectedForecast" type="success" size="small">已关联列表记录</el-tag>
          <el-tag v-else-if="fvResult" type="warning" size="small">按条件临时对比</el-tag>
        </div>
      </div>

      <template v-if="fvResult">
        <div class="coal-forecast-panel__compare-body">
          <div class="cw-kpi-row coal-forecast-panel__kpi-row">
            <div
              v-for="item in fvStatCards"
              :key="item.key"
              class="cw-kpi"
              :class="`cw-kpi--${item.theme}`"
            >
              <div class="cw-kpi__head">
                <div class="cw-kpi__icon">
                  <el-icon><component :is="item.icon" /></el-icon>
                </div>
                <div class="cw-kpi__label">{{ item.label }}</div>
              </div>
              <div class="cw-kpi__value" :class="{ 'cw-kpi__value--small': item.small }">{{ item.value }}</div>
            </div>
          </div>

        <div v-if="fvMetricRows.length" class="coal-forecast-panel__metric-section">
          <p class="coal-forecast-panel__metric-title">指标明细</p>
          <div class="coal-forecast-panel__table-wrap">
            <el-table :data="fvMetricRows" size="small" class="coal-forecast-panel__metric-table">
              <el-table-column prop="metric" label="指标" min-width="140" align="center" header-align="center" />
              <el-table-column prop="forecast" label="预测值" min-width="100" align="right" header-align="center" />
              <el-table-column prop="actual" label="实际均值" min-width="100" align="right" header-align="center" />
              <el-table-column label="偏差(预测-实际)" min-width="120" align="right" header-align="center">
                <template #default="{ row }">
                  <span :class="fvDeviationClass(row.deviationRaw)">{{ row.deviation }}</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>

        <el-tabs v-model="fvChartTab" class="fv-chart-tabs coal-forecast-panel__chart-tabs">
          <el-tab-pane label="指标对比" name="metrics">
            <div class="cm-chart-wrap coal-forecast-panel__chart-wrap">
              <div class="cm-chart-wrap__accent cm-chart-wrap__accent--tl"></div>
              <div class="cm-chart-wrap__accent cm-chart-wrap__accent--br"></div>
              <div ref="fvChartRef" class="cm-inline-chart"></div>
            </div>
          </el-tab-pane>
          <el-tab-pane v-if="fvHistoryRows.length" label="灰分历史走势" name="history">
            <div class="cm-chart-wrap coal-forecast-panel__chart-wrap">
              <div class="cm-chart-wrap__accent cm-chart-wrap__accent--tl"></div>
              <div class="cm-chart-wrap__accent cm-chart-wrap__accent--br"></div>
              <div ref="fvHistoryChartRef" class="cm-inline-chart"></div>
            </div>
          </el-tab-pane>
        </el-tabs>
        </div>
      </template>
      <div v-else class="coal-forecast-panel__compare-empty">
        <el-empty description="请选择或添加预测信息" />
      </div>
    </section>

    <Dialog
      v-model="forecastListVisible"
      title="预测记录列表"
      width="1100px"
      top="6vh"
      align-center
      destroy-on-close
      class="forecast-list-dialog"
      @opened="onForecastListDialogOpened"
    >
      <div class="coal-forecast-panel__list-table-wrap">
        <el-table
          ref="forecastTableRef"
          :data="forecastRows"
          row-key="id"
          size="small"
          highlight-current-row
          class="coal-forecast-panel__list-table cm-table-area"
          :max-height="listTableMaxHeight"
          @row-dblclick="onForecastRowSelectAndClose"
        >
          <el-table-column prop="forecastMonth" label="月份" min-width="92" fixed align="center" header-align="center" />
          <el-table-column label="类型" min-width="80" align="center" header-align="center">
            <template #default="{ row }">{{ formatCoalDataType(row.dataType) }}</template>
          </el-table-column>
          <el-table-column prop="productRef" label="品种/矿别" min-width="120" show-overflow-tooltip align="center" header-align="center" />
          <el-table-column label="灰分" min-width="72" align="right" header-align="center">
            <template #default="{ row }">{{ fmtFvNum(row.ash) }}</template>
          </el-table-column>
          <el-table-column label="硫分" min-width="72" align="right" header-align="center">
            <template #default="{ row }">{{ fmtFvNum(row.sulfur) }}</template>
          </el-table-column>
          <el-table-column prop="moisture" label="水分" min-width="72" align="right" header-align="center">
            <template #default="{ row }">{{ fmtFvNum(row.moisture) }}</template>
          </el-table-column>
          <el-table-column prop="calorificValue" label="发热量" min-width="80" align="right" header-align="center">
            <template #default="{ row }">{{ fmtFvNum(row.calorificValue) }}</template>
          </el-table-column>
          <el-table-column prop="remark" label="说明" min-width="100" show-overflow-tooltip align="left" header-align="center" />
          <el-table-column label="操作" min-width="200" fixed="right" align="center" header-align="center">
            <template #default="{ row }">
              <div class="coal-forecast-panel__list-actions">
                <el-button link type="primary" @click.stop="onForecastRowSelectAndClose(row)">对比分析</el-button>
                <el-button v-if="row.editable" link type="primary" @click.stop="openForecastEdit(row)">编辑</el-button>
                <el-button v-if="row.editable" link type="danger" @click.stop="removeForecast(row)">删除</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <el-empty v-if="!forecastRows.length" description="无记录，请放宽查询条件后重新查询" class="mt-16" />
      <template #footer>
        <div class="coal-forecast-panel__list-footer">
          <p class="forecast-list-hint">双击行或点「对比分析」将选中该条并关闭弹窗，在页面对比区查看预测与实际分析。</p>
          <el-button plain class="coal-forecast-panel__btn coal-forecast-panel__btn--add" @click="openForecastCreate">
            新增预测
          </el-button>
        </div>
      </template>
    </Dialog>

    <Dialog
      v-model="forecastDlgVisible"
      class="coal-forecast-panel__forecast-dlg"
      :title="forecastDlgTitle"
      :width="forecastDlgWidth"
      :max-height="forecastDlgMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetForecastForm"
    >
      <el-form :model="forecastForm" :inline="true" :label-width="forecastFormLabelWidth">
        <el-form-item label="预测月份" required>
          <el-date-picker
            v-model="forecastForm.forecastMonth"
            type="month"
            value-format="YYYY-MM"
            :disabled="forecastEditingId != null"
          />
        </el-form-item>
        <el-form-item label="数据类型" required>
          <el-select
            v-model="forecastForm.dataType"
            class="coal-forecast-panel__forecast-dlg-select"
            :disabled="forecastEditingId != null"
          >
            <el-option label="商品煤" value="commercial" />
            <el-option label="原煤" value="raw" />
          </el-select>
        </el-form-item>
        <el-form-item :label="forecastForm.dataType === 'raw' ? '矿别' : '品种'" required>
          <el-input v-model="forecastForm.productRef" :disabled="forecastEditingId != null" />
        </el-form-item>
        <el-form-item label="灰分">
          <el-input-number v-model="forecastForm.ash" :precision="2" :controls="false" />
        </el-form-item>
        <el-form-item label="水分">
          <el-input-number v-model="forecastForm.moisture" :precision="2" :controls="false" />
        </el-form-item>
        <el-form-item label="硫分">
          <el-input-number v-model="forecastForm.sulfur" :precision="2" :controls="false" />
        </el-form-item>
        <el-form-item label="发热量">
          <el-input-number v-model="forecastForm.calorificValue" :precision="2" :controls="false" />
        </el-form-item>
        <el-form-item label="Y值">
          <el-input-number v-model="forecastForm.yValue" :precision="0" :controls="false" />
        </el-form-item>
        <el-form-item label="G值">
          <el-input-number v-model="forecastForm.gValue" :precision="0" :controls="false" />
        </el-form-item>
        <el-form-item label="说明" class="coal-forecast-panel__forecast-dlg-remark">
          <el-input v-model="forecastForm.remark" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="coal-forecast-panel__forecast-dlg-footer">
          <div class="coal-forecast-panel__forecast-dlg-footer-actions">
            <el-button
              plain
              class="coal-forecast-panel__forecast-dlg-btn coal-forecast-panel__forecast-dlg-btn--cancel"
              @click="forecastDlgVisible = false"
            >
              取消
            </el-button>
            <el-button
              type="primary"
              class="coal-forecast-panel__forecast-dlg-btn coal-forecast-panel__forecast-dlg-btn--save"
              @click="submitForecast"
            >
              保存
            </el-button>
          </div>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import moment from 'moment'
import { Calendar, DataLine, TrendCharts } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, ElEmpty } from 'element-plus'
import {
  coalForecastList,
  coalForecastCreate,
  coalForecastUpdate,
  coalForecastDelete,
  coalForecastVsActual,
} from '@/api/coalQuality'
import { formatCoalDataType } from '@/utils/coalStandardMetrics'
import { Dialog } from '@/components/Dialog'

type DataType = 'commercial' | 'raw'

function defaultDateRange() {
  return {
    startDate: moment().startOf('month').format('YYYY-MM-DD'),
    endDate: moment().format('YYYY-MM-DD'),
  }
}

function unwrap(res: any) {
  if (res?.code != null && res.code !== 200) throw new Error(res.msg || '请求失败')
  return res?.data ?? res
}

const forecastTableRef = ref<{ setCurrentRow: (row: any) => void } | null>(null)
const forecastSearchRef = ref<{ handleFilter: () => void } | null>(null)
const fvChartRef = ref<HTMLElement | null>(null)
const fvHistoryChartRef = ref<HTMLElement | null>(null)
let fvChart: echarts.ECharts | null = null
let fvHistoryChart: echarts.ECharts | null = null
const fvLoading = ref(false)
const fvChartTab = ref('metrics')

const listTableMaxHeight = 'calc(520 * 100vh / var(--design-h))'

const forecastDlgWidth = 'calc(860 * 100vw / var(--design-w))'
const forecastDlgMaxHeight = 'calc(640 * 100vh / var(--design-h))'
const forecastFormLabelWidth = 'calc(120 * 100vw / var(--design-w))'

const fcFilter = reactive({
  dataType: '' as '' | DataType,
  productRef: '',
  monthRange: [
    moment().subtract(12, 'month').format('YYYY-MM'),
    moment().add(12, 'month').format('YYYY-MM'),
  ] as [string, string],
})

const fcCompare = reactive({
  actualStartDate: moment().startOf('month').format('YYYY-MM-DD'),
  actualEndDate: moment().format('YYYY-MM-DD'),
  specification: '',
  batchNo: '',
})

const fcQuick = reactive({
  forecastMonth: moment().format('YYYY-MM'),
  dataType: 'commercial' as DataType,
  productRef: '',
})

const fvResult = ref<any>(null)
const selectedForecast = ref<any>(null)

const compareDataType = computed(
  (): DataType => (selectedForecast.value?.dataType === 'raw' ? 'raw' : fcQuick.dataType) || 'commercial'
)

const compareContextLabel = computed(() => {
  const row = selectedForecast.value
  const month = row?.forecastMonth ?? fcQuick.forecastMonth
  const dt = row?.dataType ?? fcQuick.dataType
  const pref = row?.productRef ?? fcQuick.productRef
  if (!month || !pref) return ''
  return `${month} · ${formatCoalDataType(dt)} · ${pref}`
})

const forecastSearchList = computed(() => ({
  quck: [
    {
      type: 'select',
      label: '数据类型',
      key: 'dataType',
      placeholder: '全部',
      isclarable: true,
      default: fcFilter.dataType || null,
      options: [
        { label: '全部', value: '' },
        { label: '商品煤', value: 'commercial' },
        { label: '原煤', value: 'raw' },
      ],
    },
    {
      type: 'input',
      label: '品种/矿别',
      key: 'productRef',
      placeholder: '留空=全部',
      isclarable: true,
      default: fcFilter.productRef,
    },
    {
      type: 'm-mpicker',
      label: '预测月份',
      key: 'monthRange',
      isclarable: false,
      default: [...fcFilter.monthRange],
    },
  ],
}))

function resetListAndCompareFilter() {
  fcFilter.dataType = ''
  fcFilter.productRef = ''
  fcFilter.monthRange = [
    moment().subtract(12, 'month').format('YYYY-MM'),
    moment().add(12, 'month').format('YYYY-MM'),
  ]
  const d = defaultDateRange()
  fcCompare.actualStartDate = d.startDate
  fcCompare.actualEndDate = d.endDate
  fcCompare.specification = ''
  fcCompare.batchNo = ''
  fcQuick.forecastMonth = moment().format('YYYY-MM')
  fcQuick.dataType = 'commercial'
  fcQuick.productRef = ''
  selectedForecast.value = null
  fvResult.value = null
}

async function onForecastSearch(data: Record<string, unknown>) {
  const dt = data.dataType
  fcFilter.dataType = dt === 'raw' ? 'raw' : dt === 'commercial' ? 'commercial' : ''
  fcFilter.productRef = String(data.productRef ?? '').trim()
  const range = data.monthRange
  if (Array.isArray(range) && range.length >= 2 && range[0] && range[1]) {
    fcFilter.monthRange = [String(range[0]), String(range[1])]
  }
  await queryForecastTab()
  forecastListVisible.value = true
}

function onForecastReset() {
  resetListAndCompareFilter()
}

const fvCommercialMetrics = [
  { key: 'ash', label: '灰分(Ad) %' },
  { key: 'moisture', label: '全水分(Mt) %' },
  { key: 'sulfur', label: '干燥基全硫(St,d) %' },
  { key: 'calorificValue', label: '发热量(Qnet,ar)' },
  { key: 'yValue', label: '胶质层厚度(Y)' },
  { key: 'gValue', label: '粘结指数(GR.I)' },
]
const fvRawMetrics = [
  { key: 'ash', label: '灰分(Ad) %' },
  { key: 'sulfur', label: '干燥基全硫(St,d) %' },
  { key: 'volatileVd', label: '挥发分(Vd) %' },
  { key: 'volatileVdaf', label: '挥发分(Vdaf) %' },
  { key: 'yValue', label: '胶质层(Y)' },
  { key: 'gValue', label: 'G值' },
]

const forecastRows = ref<any[]>([])
const forecastListVisible = ref(false)
const forecastDlgVisible = ref(false)
const forecastDlgTitle = ref('新增预测')
const forecastEditingId = ref<number | null>(null)
const forecastForm = reactive({
  forecastMonth: '' as string,
  dataType: 'commercial',
  productRef: '',
  ash: undefined as number | undefined,
  moisture: undefined as number | undefined,
  sulfur: undefined as number | undefined,
  calorificValue: undefined as number | undefined,
  yValue: undefined as number | undefined,
  gValue: undefined as number | undefined,
  remark: '',
})

function fmtFvNum(v: unknown) {
  if (v == null || v === '') return '—'
  const n = Number(v)
  if (Number.isNaN(n)) return '—'
  return Number.isInteger(n) ? String(n) : n.toFixed(4).replace(/\.?0+$/, '')
}

function fvCalcDeviation(f: unknown, a: unknown) {
  if (f == null || a == null || f === '' || a === '') return null
  const fv = Number(f)
  const av = Number(a)
  if (Number.isNaN(fv) || Number.isNaN(av)) return null
  return Math.round((fv - av) * 10000) / 10000
}

const fvStatCards = computed(() => {
  const r = fvResult.value
  return [
    {
      key: 'recordCount',
      label: '化验条数',
      icon: DataLine,
      theme: 'blue',
      value: r?.actual?.recordCount ?? 0,
      small: false,
    },
    {
      key: 'ashAccuracy',
      label: '灰分预测准确率',
      icon: TrendCharts,
      theme: 'gold',
      value: r?.ashAccuracyPercent != null ? `${fmtFvNum(r.ashAccuracyPercent)}%` : '—',
      small: false,
    },
    {
      key: 'dateRange',
      label: '实际统计区间',
      icon: Calendar,
      theme: 'cyan',
      value: `${r?.actualDateRange?.start || '—'} ~ ${r?.actualDateRange?.end || '—'}`,
      small: true,
    },
  ]
})

const fvMetricRows = computed(() => {
  const r = fvResult.value
  if (!r) return []
  const f = r.forecast
  const a = r.actual
  const dev = r.deviation || {}
  const metrics = r.dataType === 'raw' ? fvRawMetrics : fvCommercialMetrics
  return metrics.map(({ key, label }) => {
    const forecast = f?.[key]
    const actual = a?.[key]
    let deviationRaw = dev[key]
    if (deviationRaw == null) deviationRaw = fvCalcDeviation(forecast, actual)
    return {
      metric: label,
      forecast: fmtFvNum(forecast),
      actual: fmtFvNum(actual),
      deviation: fmtFvNum(deviationRaw),
      deviationRaw,
    }
  })
})

const fvHistoryRows = computed(() => {
  const list = fvResult.value?.recentMonthlyAshAccuracy
  return Array.isArray(list) ? list : []
})

function fvDeviationClass(dev: unknown) {
  if (dev == null || dev === '' || dev === '—') return ''
  const n = Number(dev)
  if (Number.isNaN(n)) return ''
  if (n > 0) return 'fv-dev-up'
  if (n < 0) return 'fv-dev-down'
  return ''
}

function expandMonthRange(month: string) {
  const m = moment(month, 'YYYY-MM')
  if (!m.isValid()) return
  const [s, e] = fcFilter.monthRange || []
  if (!s || !e) {
    fcFilter.monthRange = [month, month]
    return
  }
  const start = moment(s, 'YYYY-MM')
  const end = moment(e, 'YYYY-MM')
  if (m.isBefore(start)) fcFilter.monthRange[0] = month
  if (m.isAfter(end)) fcFilter.monthRange[1] = month
}

function highlightForecastTableRow(row: any) {
  nextTick(() => {
    if (row) forecastTableRef.value?.setCurrentRow(row)
  })
}

async function selectForecastAfterSave(
  savedId: number | null | undefined,
  month: string,
  dataType: string,
  productRef: string
) {
  expandMonthRange(month)
  fcFilter.dataType = dataType === 'raw' ? 'raw' : 'commercial'
  fcFilter.productRef = productRef
  await loadForecast()
  const row =
    forecastRows.value.find((r: any) => r.id === savedId) ||
    forecastRows.value.find(
      (r: any) => r.forecastMonth === month && r.productRef === productRef && r.dataType === dataType
    )
  if (row) {
    selectedForecast.value = row
    syncQuickFromRow(row)
    highlightForecastTableRow(row)
    applyForecastMonthToActualRange()
    await loadFvCompare()
  } else {
    await locateExistingForecast(month, dataType, productRef)
  }
}

function buildForecastListParams() {
  const params: Record<string, unknown> = {}
  if (fcFilter.dataType === 'commercial' || fcFilter.dataType === 'raw') {
    params.dataType = fcFilter.dataType
  }
  if (fcFilter.productRef?.trim()) params.productRef = fcFilter.productRef.trim()
  const rng = fcFilter.monthRange
  if (rng?.[0]) params.startMonth = `${rng[0]}-01`
  if (rng?.[1]) params.endMonth = `${rng[1]}-01`
  return params
}

async function loadForecast() {
  const res = unwrap(await coalForecastList(buildForecastListParams()))
  forecastRows.value = Array.isArray(res) ? res : []
}

function syncQuickFromRow(row: any) {
  if (!row) return
  fcQuick.forecastMonth = row.forecastMonth || fcQuick.forecastMonth
  fcQuick.dataType = row.dataType === 'raw' ? 'raw' : 'commercial'
  fcQuick.productRef = row.productRef || ''
}

function onForecastRowSelect(row: any) {
  if (!row) return
  selectedForecast.value = row
  syncQuickFromRow(row)
  applyForecastMonthToActualRange()
  loadFvCompare()
}

function onForecastRowSelectAndClose(row: any) {
  onForecastRowSelect(row)
  forecastListVisible.value = false
}

async function openForecastListDialog() {
  if (!forecastRows.value.length) await queryForecastTab()
  forecastListVisible.value = true
}

function onForecastListDialogOpened() {
  nextTick(() => {
    if (!selectedForecast.value) return
    const still = forecastRows.value.find((r: any) => r.id === selectedForecast.value.id)
    if (still) highlightForecastTableRow(still)
  })
}

function applyForecastMonthToActualRange() {
  const m = selectedForecast.value?.forecastMonth ?? fcQuick.forecastMonth
  if (!m) return
  const mo = moment(m, 'YYYY-MM')
  fcCompare.actualStartDate = mo.clone().startOf('month').format('YYYY-MM-DD')
  fcCompare.actualEndDate = mo.clone().endOf('month').format('YYYY-MM-DD')
}

async function locateExistingForecast(month: string, dataType: string, productRef: string) {
  if (!month || !productRef?.trim()) {
    ElMessage.warning('请提供月份与品种/矿别')
    return false
  }
  const pref = productRef.trim()
  expandMonthRange(month)
  fcFilter.productRef = pref
  fcFilter.dataType = dataType === 'raw' || dataType === 'commercial' ? dataType : ''
  await loadForecast()
  let row = forecastRows.value.find(
    (r: any) =>
      r.forecastMonth === month &&
      r.productRef === pref &&
      (dataType ? r.dataType === dataType : true)
  )
  if (!row && fcFilter.dataType) {
    fcFilter.dataType = ''
    await loadForecast()
    row = forecastRows.value.find(
      (r: any) => r.forecastMonth === month && r.productRef === pref && (dataType ? r.dataType === dataType : true)
    )
  }
  if (!row) {
    ElMessage.warning('仍未找到该预测，请调整查询条件或核对品种/矿别是否与录入完全一致')
    return false
  }
  selectedForecast.value = row
  syncQuickFromRow(row)
  highlightForecastTableRow(row)
  applyForecastMonthToActualRange()
  await loadFvCompare()
  ElMessage.success('已定位到预测记录')
  return true
}

function renderFvCharts() {
  const rows = fvMetricRows.value.filter((r) => r.forecast !== '—' || r.actual !== '—')
  if (fvChartRef.value) {
    if (!fvChart) fvChart = echarts.init(fvChartRef.value)
    fvChart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { top: 0 },
      grid: { left: 48, right: 24, top: 36, bottom: 48 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => r.metric),
        axisLabel: { rotate: rows.length > 4 ? 25 : 0, fontSize: 11 },
      },
      yAxis: { type: 'value', splitLine: { lineStyle: { type: 'dashed' } } },
      series: [
        {
          name: '预测',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#409eff' },
          data: rows.map((r) => (r.forecast === '—' ? null : Number(r.forecast))),
        },
        {
          name: '实际均值',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#67c23a' },
          data: rows.map((r) => (r.actual === '—' ? null : Number(r.actual))),
        },
      ],
    })
    fvChart.resize()
  }

  const hist = fvHistoryRows.value
  if (fvHistoryChartRef.value && hist.length) {
    if (!fvHistoryChart) fvHistoryChart = echarts.init(fvHistoryChartRef.value)
    fvHistoryChart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { top: 0 },
      grid: { left: 48, right: 24, top: 36, bottom: 40 },
      xAxis: { type: 'category', data: hist.map((h: any) => h.month) },
      yAxis: { type: 'value', name: '灰分%', splitLine: { lineStyle: { type: 'dashed' } } },
      series: [
        { name: '预测灰分', type: 'line', smooth: true, itemStyle: { color: '#409eff' }, data: hist.map((h: any) => h.forecastAsh) },
        { name: '实际灰分均值', type: 'line', smooth: true, itemStyle: { color: '#67c23a' }, data: hist.map((h: any) => h.actualAshAvg) },
      ],
    })
    fvHistoryChart.resize()
  }
}

async function loadFvCompare() {
  const row = selectedForecast.value
  const month = row?.forecastMonth ?? fcQuick.forecastMonth
  const dataType = row?.dataType ?? fcQuick.dataType
  const productRef = (row?.productRef ?? fcQuick.productRef)?.trim()
  if (!month || !productRef) {
    ElMessage.warning('请填写预测月份与品种/矿别，或在列表中选择一条记录')
    return
  }
  fvLoading.value = true
  fvResult.value = null
  try {
    const res = unwrap(
      await coalForecastVsActual({
        yearMonth: month,
        dataType,
        productRef,
        forecastId: row?.id,
        specification:
          compareDataType.value === 'commercial' ? fcCompare.specification?.trim() || undefined : undefined,
        startDate: fcCompare.actualStartDate || undefined,
        endDate: fcCompare.actualEndDate || undefined,
        batchNo: fcCompare.batchNo?.trim() || undefined,
      })
    )
    fvResult.value = res
    const rec = res?.forecastRecord
    if (rec?.id) {
      selectedForecast.value = rec
      syncQuickFromRow(rec)
      const inList = forecastRows.value.find((r: any) => r.id === rec.id)
      if (inList) highlightForecastTableRow(inList)
    }
    fvChartTab.value = 'metrics'
    await nextTick()
    renderFvCharts()
  } catch (e: any) {
    fvResult.value = null
    ElMessage.error(e?.message || '加载失败')
  } finally {
    fvLoading.value = false
  }
}

async function queryForecastTab() {
  await loadForecast()
  if (selectedForecast.value) {
    const still = forecastRows.value.find((r: any) => r.id === selectedForecast.value.id)
    if (still) {
      selectedForecast.value = still
      syncQuickFromRow(still)
      highlightForecastTableRow(still)
    } else {
      selectedForecast.value = null
    }
  }
}

function resetForecastForm() {
  forecastEditingId.value = null
  Object.assign(forecastForm, {
    forecastMonth: '',
    dataType: 'commercial',
    productRef: '',
    ash: undefined,
    moisture: undefined,
    sulfur: undefined,
    calorificValue: undefined,
    yValue: undefined,
    gValue: undefined,
    remark: '',
  })
}

function openForecastCreate() {
  forecastDlgTitle.value = '新增预测'
  forecastEditingId.value = null
  resetForecastForm()
  forecastForm.dataType =
    fcFilter.dataType === 'raw' ? 'raw' : fcQuick.dataType || 'commercial'
  forecastForm.productRef = fcFilter.productRef?.trim() || fcQuick.productRef?.trim() || ''
  forecastForm.forecastMonth = fcQuick.forecastMonth || moment().add(1, 'month').format('YYYY-MM')
  forecastDlgVisible.value = true
}

function openForecastEdit(row: any) {
  forecastDlgTitle.value = '编辑预测'
  forecastEditingId.value = row.id
  Object.assign(forecastForm, {
    forecastMonth: row.forecastMonth || '',
    dataType: row.dataType || 'commercial',
    productRef: row.productRef || '',
    ash: row.ash ?? undefined,
    moisture: row.moisture ?? undefined,
    sulfur: row.sulfur ?? undefined,
    calorificValue: row.calorificValue ?? undefined,
    yValue: row.yValue ?? undefined,
    gValue: row.gValue ?? undefined,
    remark: row.remark || '',
  })
  forecastDlgVisible.value = true
}

async function submitForecast() {
  if (!forecastForm.forecastMonth || !forecastForm.productRef?.trim()) {
    ElMessage.warning('请填写预测月份与品种/矿别')
    return
  }
  const payload: Record<string, unknown> = {
    forecastMonth: `${forecastForm.forecastMonth}-01`,
    dataType: forecastForm.dataType,
    productRef: forecastForm.productRef.trim(),
    ash: forecastForm.ash ?? null,
    moisture: forecastForm.moisture ?? null,
    sulfur: forecastForm.sulfur ?? null,
    calorificValue: forecastForm.calorificValue ?? null,
    yValue: forecastForm.yValue ?? null,
    gValue: forecastForm.gValue ?? null,
    remark: forecastForm.remark || undefined,
  }
  try {
    let savedId: number | null = forecastEditingId.value
    if (savedId == null) {
      const created = unwrap(await coalForecastCreate(payload))
      savedId = created?.id ?? created?.Id ?? null
      ElMessage.success('已新增')
    } else {
      await coalForecastUpdate(savedId, payload)
      ElMessage.success('已保存')
    }
    forecastDlgVisible.value = false
    const month = forecastForm.forecastMonth
    const dt = forecastForm.dataType
    const pref = forecastForm.productRef.trim()
    await selectForecastAfterSave(savedId, month, dt, pref)
  } catch (e: any) {
    const msg = e?.message || '保存失败'
    if (forecastEditingId.value == null && /已存在/.test(msg)) {
      try {
        await ElMessageBox.confirm(
          `${msg}。是否自动查询列表并定位到该条记录？`,
          '预测已存在',
          { type: 'warning', confirmButtonText: '定位已有记录', cancelButtonText: '关闭' }
        )
        forecastDlgVisible.value = false
        await locateExistingForecast(
          forecastForm.forecastMonth,
          forecastForm.dataType,
          forecastForm.productRef.trim()
        )
        return
      } catch {
        /* 用户取消 */
      }
    }
    ElMessage.error(msg)
  }
}

async function removeForecast(row: any) {
  await ElMessageBox.confirm('确认删除该条预测？', '提示', { type: 'warning' })
  try {
    await coalForecastDelete(row.id)
    ElMessage.success('已删除')
    if (selectedForecast.value?.id === row.id) {
      selectedForecast.value = null
      fvResult.value = null
    }
    await loadForecast()
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败')
  }
}

watch(fvChartTab, async () => {
  await nextTick()
  renderFvCharts()
})

onMounted(async () => {
  await nextTick()
  forecastSearchRef.value?.handleFilter()
})

onBeforeUnmount(() => {
  fvChart?.dispose()
  fvHistoryChart?.dispose()
})

defineExpose({ queryForecastTab })
</script>

<style scoped lang="less">
.coal-forecast-panel {
  --cfp-compare-min-height: calc(280 * 100vh / var(--design-h));
  --cfp-compare-empty-min-height: calc(160 * 100vh / var(--design-h));

  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  min-width: 0;
}

.coal-forecast-panel__block {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  min-width: 0;
}

.coal-forecast-panel__hint {
  margin: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.coal-forecast-panel__toolbar {
  margin-bottom: 0;
}

.coal-forecast-panel__search {
  flex-shrink: 0;
  width: 100%;
}

.db-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w));
}

.db-toolbar__actions {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  margin-left: auto;
  flex-shrink: 0;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

.db-toolbar__btn {
  --el-button-size: max(26px, calc(28 * 100vh / var(--design-h)));
  box-sizing: border-box;
  min-height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  padding: 0 calc(12 * 100vw / var(--design-w)) !important;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  border-radius: calc(4 * 100vw / var(--design-w));
  border-width: 1px;
  font-weight: 400;
  background: #fff;
  border-color: #dcdfe6;
  color: #606266;

  &:hover,
  &:focus {
    background: #f5f7fa;
    border-color: #c0c4cc;
    color: #303133;
  }
}

.db-toolbar__btn--config {
  background: #f0f7fc;
  border-color: #9ecae8;
  color: #0a5c8e;

  &:hover,
  &:focus {
    background: #e3f2fb;
    border-color: #6eb5e0;
    color: #085a82;
  }
}

.coal-forecast-panel__btn {
  --el-button-size: max(26px, calc(28 * 100vh / var(--design-h)));
  box-sizing: border-box;
  min-height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  height: max(26px, calc(28 * 100vh / var(--design-h))) !important;
  padding: 0 calc(12 * 100vw / var(--design-w)) !important;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  border-radius: calc(4 * 100vw / var(--design-w));
}

.coal-forecast-panel__btn--add {
  background: #edf9f0;
  border-color: #8fd4a0;
  color: #2e7d32;

  &:hover,
  &:focus {
    background: #dff5e6;
    border-color: #5cb86e;
    color: #256628;
  }
}

.coal-forecast-panel__btn--primary {
  background: #1890ff;
  border-color: #1890ff;
  color: #fff;

  &:hover,
  &:focus {
    background: #40a9ff;
    border-color: #40a9ff;
    color: #fff;
  }
}

.cm-section__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-shrink: 0;
  min-width: 0;
}

.cm-section__title {
  position: relative;
  min-width: 0;
  padding-left: var(--app-section-title-padding-left, calc(10 * 100vw / var(--design-w)));
  font-size: var(--app-section-title-font-size, max(14px, calc(15 * 100vw / var(--design-w))));
  font-weight: var(--app-section-title-font-weight, 600);
  line-height: 1.4;
  color: var(--app-section-title-color, #303133);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-accent-width, calc(3 * 100vw / var(--design-w)));
    height: 1em;
    transform: translateY(-50%);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }
}

.coal-forecast-panel__compare {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.18);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.06);
  min-height: var(--cfp-compare-min-height);
}

.coal-forecast-panel__compare-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--cfp-compare-empty-min-height);
  padding: calc(16 * 100vh / var(--design-h)) 0;

  :deep(.el-empty) {
    padding: 0;
  }

  :deep(.el-empty__description) {
    margin-top: calc(8 * 100vh / var(--design-h));
  }
}

.coal-forecast-panel__compare-head {
  display: flex;
  flex-direction: column;
  gap: calc(4 * 100vh / var(--design-h));
  min-width: 0;
}

.coal-forecast-panel__context,
.fv-compare-sub {
  padding-left: var(--app-section-title-padding-left, calc(10 * 100vw / var(--design-w)));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1.4;
  color: #606266;
  margin-top: 0;
}

.coal-forecast-panel__status {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.coal-forecast-panel__subhead,
.fc-section-title--sub {
  margin: 0;
  padding-left: var(--app-section-title-padding-left, calc(10 * 100vw / var(--design-w)));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #606266;
  font-weight: 400;
}

.coal-forecast-panel__compare-filter {
  box-sizing: border-box;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.12);
  border-radius: calc(6 * 100vw / var(--design-w));
  background: #f8fafc;
}

.coal-forecast-panel__compare-form,
.fv-inline-form {
  margin-bottom: 0;

  :deep(.el-form-item) {
    margin-bottom: calc(8 * 100vh / var(--design-h));
    margin-right: calc(12 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__label) {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    color: #606266;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-date-editor) {
    --el-input-height: max(var(--app-control-input-min-height-px), calc(30 * 100vh / var(--design-h)));
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  }
}

.fc-list-badge {
  margin-left: calc(6 * 100vw / var(--design-w));
}

:deep(.fc-list-badge .el-badge__content) {
  border: none;
}

.mb-8 {
  margin-bottom: calc(8 * 100vh / var(--design-h));
}

.coal-forecast-panel__compare-body {
  display: flex;
  flex-direction: column;
  gap: calc(14 * 100vh / var(--design-h));
  flex: 1;
  min-height: 0;
}

.coal-forecast-panel__kpi-row.cw-kpi-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: calc(12 * 100vw / var(--design-w));
  margin-bottom: 0;
}

.cw-kpi {
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-height: calc(72 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: none;
  border-radius: calc(8 * 100vw / var(--design-w));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: calc(6 * 100vh / var(--design-h));

  &::after {
    content: '';
    position: absolute;
    top: -28%;
    right: -12%;
    width: 58%;
    height: 85%;
    pointer-events: none;
  }
}

.cw-kpi--blue {
  background: linear-gradient(135deg, #e8f4fc 0%, #f5fafd 52%, #eef6fc 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(77, 163, 230, 0.22) 0%, transparent 72%);
  }

  .cw-kpi__icon {
    background: linear-gradient(180deg, #5eb0f0 0%, #1890ff 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.32);
  }

  .cw-kpi__value {
    color: #096dd9;
  }
}

.cw-kpi--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0fffe 52%, #e8fffd 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(0, 201, 208, 0.2) 0%, transparent 72%);
  }

  .cw-kpi__icon {
    background: linear-gradient(180deg, #5cdbd3 0%, #00c9d0 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(0, 201, 208, 0.32);
  }

  .cw-kpi__value {
    color: #08979c;
  }
}

.cw-kpi--gold {
  background: linear-gradient(135deg, #fffbe6 0%, #fffef5 52%, #fff9e0 100%);

  &::after {
    background: radial-gradient(ellipse at center, rgba(250, 173, 20, 0.2) 0%, transparent 72%);
  }

  .cw-kpi__icon {
    background: linear-gradient(180deg, #ffd666 0%, #faad14 100%);
    box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(250, 173, 20, 0.35);
  }

  .cw-kpi__value {
    color: #d48806;
  }
}

.cw-kpi__head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
}

.cw-kpi__icon {
  flex-shrink: 0;
  width: calc(30 * 100vw / var(--design-w));
  height: calc(30 * 100vw / var(--design-w));
  min-width: 24px;
  min-height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;

  .el-icon {
    font-size: calc(16 * 100vw / var(--design-w));
  }
}

.cw-kpi__label {
  flex: 1;
  min-width: 0;
  font-size: calc(13 * 100vw / var(--design-w));
  font-weight: 400;
  line-height: 1.4;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cw-kpi__value {
  position: relative;
  z-index: 1;
  align-self: flex-end;
  max-width: 100%;
  font-size: calc(22 * 100vw / var(--design-w));
  font-weight: 700;
  line-height: 1.1;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cw-kpi__value--small {
  font-size: calc(14 * 100vw / var(--design-w));
  font-weight: 600;
  line-height: 1.3;
  white-space: normal;
}

@media (max-width: 1200px) {
  .coal-forecast-panel__kpi-row.cw-kpi-row {
    grid-template-columns: 1fr;
  }
}

.coal-forecast-panel__metric-section {
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
}

.coal-forecast-panel__metric-title {
  margin: 0;
  padding-left: var(--app-section-title-padding-left, calc(10 * 100vw / var(--design-w)));
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #606266;
  font-weight: 500;
}

.coal-forecast-panel__table-wrap {
  --cfp-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --cfp-table-cell-py: calc(6 * 100vh / var(--design-h));
  --cfp-table-cell-px: calc(8 * 100vw / var(--design-w));
  box-sizing: border-box;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.18);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.06);
}

.coal-forecast-panel__metric-table {
  width: 100%;

  :deep(.el-table) {
    width: 100% !important;
    font-size: var(--cfp-table-font-size);
    --el-table-border-color: transparent;
    --el-table-header-bg-color: var(--app-list-table-header-bg, #f5f8fc);
    --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg, #f0f7fc);
    --el-table-tr-bg-color: var(--app-list-table-row-bg, #fff);
    background-color: transparent;
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell) {
    border: none !important;
    padding: var(--cfp-table-cell-py) var(--cfp-table-cell-px);
    font-size: var(--cfp-table-font-size);
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: var(--app-list-table-header-bg, #f5f8fc) !important;
    color: #606266;
    font-weight: 500;
  }

  :deep(.el-table__body .el-table__cell) {
    color: #303133;
    background-color: var(--app-list-table-row-bg, #fff) !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: var(--app-list-table-row-stripe-bg, #fafbfc) !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: var(--app-list-table-row-hover-bg, #f0f7fc) !important;
  }

  :deep(.el-table__body .el-table__cell.is-right > .cell) {
    text-align: right;
  }

  :deep(.el-table__body .el-table__cell.is-center > .cell) {
    text-align: center;
  }

  :deep(.el-table .cell) {
    padding-left: calc(4 * 100vw / var(--design-w));
    padding-right: calc(4 * 100vw / var(--design-w));
    line-height: 1.4;
  }
}

.coal-forecast-panel__chart-tabs {
  :deep(.el-tabs__header) {
    margin: 0 0 calc(10 * 100vh / var(--design-h));
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background-color: rgba(24, 144, 255, 0.12);
  }

  :deep(.el-tabs__item) {
    height: calc(32 * 100vh / var(--design-h));
    line-height: calc(32 * 100vh / var(--design-h));
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    color: #606266;
    padding: 0 calc(16 * 100vw / var(--design-w));

    &.is-active {
      color: #1890ff;
      font-weight: 500;
    }

    &:hover {
      color: #1890ff;
    }
  }

  :deep(.el-tabs__active-bar) {
    height: 2px;
    background-color: #1890ff;
  }
}

.fv-chart-tabs {
  margin-bottom: 0;
}

.cm-chart-wrap {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  min-height: calc(280 * 100vh / var(--design-h));
  padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.28);
  background:
    linear-gradient(165deg, rgba(245, 250, 255, 0.98) 0%, rgba(228, 241, 252, 0.92) 100%),
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent calc(18 * 100vh / var(--design-h)),
      rgba(24, 144, 255, 0.035) calc(18 * 100vh / var(--design-h)),
      rgba(24, 144, 255, 0.035) calc(19 * 100vh / var(--design-h))
    );
  box-shadow:
    inset 0 0 calc(28 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.07),
    0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.1);
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 42%;
    height: 55%;
    background: radial-gradient(ellipse at top right, rgba(0, 201, 208, 0.12) 0%, transparent 68%);
    pointer-events: none;
  }
}

.cm-chart-wrap__accent {
  position: absolute;
  width: calc(14 * 100vw / var(--design-w));
  height: calc(14 * 100vw / var(--design-w));
  border-color: #1890ff;
  border-style: solid;
  pointer-events: none;
  z-index: 1;
  opacity: 0.85;
}

.cm-chart-wrap__accent--tl {
  top: calc(6 * 100vh / var(--design-h));
  left: calc(6 * 100vw / var(--design-w));
  border-width: 2px 0 0 2px;
}

.cm-chart-wrap__accent--br {
  right: calc(6 * 100vw / var(--design-w));
  bottom: calc(6 * 100vh / var(--design-h));
  border-width: 0 2px 2px 0;
}

.cm-inline-chart,
.fv-chart-box {
  position: relative;
  z-index: 0;
  flex: 1;
  width: 100%;
  min-height: calc(240 * 100vh / var(--design-h));
  height: calc(280 * 100vh / var(--design-h));
}

.fv-empty-inner {
  padding: calc(24 * 100vh / var(--design-h)) 0;
}

.fv-dev-up {
  color: #e6a23c;
  font-weight: 500;
}

.fv-dev-down {
  color: #67c23a;
  font-weight: 500;
}

.forecast-list-toolbar {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  flex-wrap: wrap;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.forecast-list-hint {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1.4;
}

.coal-forecast-panel__list-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  width: 100%;
}

.mt-16 {
  margin-top: calc(16 * 100vh / var(--design-h));
}

:deep(.forecast-list-dialog .el-dialog__footer) {
  padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  border-top: 1px solid #ebeef5;
}

:deep(.forecast-list-dialog .el-dialog__body) {
  padding-top: calc(12 * 100vh / var(--design-h));
}

.coal-forecast-panel__list-table-wrap {
  --cfp-list-table-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --cfp-list-cell-py: calc(6 * 100vh / var(--design-h));
  --cfp-list-cell-px: calc(8 * 100vw / var(--design-w));
  box-sizing: border-box;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.18);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(24, 144, 255, 0.06);

  :deep(.coal-forecast-panel__list-table.el-table) {
    width: 100% !important;
    font-size: var(--cfp-list-table-font-size);
    --el-table-border-color: transparent;
    --el-table-header-bg-color: #f5f8fc;
    --el-table-row-hover-bg-color: #f0f7fc;
    --el-table-tr-bg-color: #fff;
    background-color: transparent;
  }

  :deep(.el-table__inner-wrapper::before),
  :deep(.el-table--border::before),
  :deep(.el-table--border::after),
  :deep(.el-table__border-left-patch),
  :deep(.el-table__border-bottom-patch) {
    display: none;
  }

  :deep(.el-table__header-wrapper .el-table__cell),
  :deep(.el-table__body .el-table__cell) {
    border: none !important;
    padding: var(--cfp-list-cell-py) var(--cfp-list-cell-px);
    font-size: var(--cfp-list-table-font-size);
  }

  :deep(.el-table__header-wrapper .el-table__cell) {
    background-color: #f5f8fc !important;
    color: #606266;
    font-weight: 500;
  }

  :deep(.el-table__body .el-table__cell) {
    color: #303133;
    background-color: #fff !important;
  }

  :deep(.el-table__body tr.el-table__row:nth-child(even) > .el-table__cell) {
    background-color: #fafbfc !important;
  }

  :deep(.el-table__body tr.el-table__row:hover > .el-table__cell) {
    background-color: #f0f7fc !important;
  }

  :deep(.el-table__body tr.current-row > .el-table__cell) {
    background-color: #e8f4ff !important;
    color: #1890ff;
  }

  :deep(.el-table__body tr.current-row:hover > .el-table__cell) {
    background-color: #d6ebff !important;
  }

  :deep(.el-table__body .el-table__cell.is-right > .cell) {
    text-align: right;
  }

  :deep(.el-table__body .el-table__cell.is-left > .cell) {
    text-align: left;
  }

  :deep(.el-table__body .el-table__cell.is-center > .cell) {
    text-align: center;
  }

  :deep(.el-table .cell) {
    padding-left: calc(4 * 100vw / var(--design-w));
    padding-right: calc(4 * 100vw / var(--design-w));
    line-height: 1.4;
  }
}

.coal-forecast-panel__list-actions {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: calc(2 * 100vw / var(--design-w)) calc(6 * 100vw / var(--design-w));

  :deep(.el-button.is-link) {
    height: auto;
    padding: 0;
    margin: 0;
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    line-height: 1.4;
  }

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}
</style>

<style lang="less">
.el-dialog.app-dialog.coal-forecast-panel__forecast-dlg {
  .app-dialog__footer {
    justify-content: stretch;
  }

  .coal-forecast-panel__forecast-dlg-footer {
    display: flex;
    align-items: center;
    width: 100%;
    gap: calc(10 * 100vw / var(--design-w));
  }

  .coal-forecast-panel__forecast-dlg-footer-actions {
    display: flex;
    align-items: center;
    gap: calc(10 * 100vw / var(--design-w));
    margin-left: auto;
    flex-shrink: 0;
  }

  .coal-forecast-panel__forecast-dlg-btn {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    box-sizing: border-box;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    line-height: 1;
    border-radius: var(--app-filter-bar-radius);
    font-weight: 400;
    margin: 0;
  }

  .coal-forecast-panel__forecast-dlg-btn.el-button + .el-button {
    margin-left: 0;
  }

  .coal-forecast-panel__forecast-dlg-btn--cancel {
    background: #fff;
    border-color: #dcdfe6;
    color: #606266;

    &:hover,
    &:focus {
      background: #f5f7fa;
      border-color: #c0c4cc;
      color: #303133;
    }
  }

  .coal-forecast-panel__forecast-dlg-btn--locate {
    background: #f0f7fc;
    border-color: #9ecae8;
    color: #0a5c8e;

    &:hover,
    &:focus {
      background: #e3f2fb;
      border-color: #6eb5e0;
      color: #085a82;
    }
  }

  .coal-forecast-panel__forecast-dlg-btn--save {
    background: #1890ff;
    border-color: #1890ff;
    color: #fff;

    &:hover,
    &:focus {
      background: #40a9ff;
      border-color: #40a9ff;
      color: #fff;
    }
  }

  .coal-forecast-panel__forecast-dlg-select {
    .el-select__wrapper {
      padding-top: calc(14 * 100vw / var(--design-w)) !important;
      padding-bottom: calc(14 * 100vw / var(--design-w)) !important;
      padding-left: calc(12 * 100vw / var(--design-w)) !important;
      padding-right: calc(28 * 100vw / var(--design-w)) !important;
    }

    .el-select__selection .el-select__selected-item {
      padding-top: calc(4 * 100vw / var(--design-w));
      padding-bottom: calc(4 * 100vw / var(--design-w));
      padding-left: calc(6 * 100vw / var(--design-w));
      padding-right: calc(6 * 100vw / var(--design-w));
    }
  }

  .el-form--inline {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .coal-forecast-panel__forecast-dlg-remark {
    flex: 0 0 100%;
    width: 80%;
    margin-right: 0 !important;
    margin-bottom: 0 !important;

    .el-form-item__content {
      flex: 1;
      min-width: 0;
      width: 80%;
    }

    .el-textarea {
      width: 80%;
    }
  }
}
</style>
