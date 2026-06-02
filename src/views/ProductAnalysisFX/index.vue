<template>
  <el-card shadow="never" class="page-card pafx-page">
    <div class="pafx-page__inner">
      <div class="pafx-head">
        <div class="pafx-head__text">
          <h2 class="pafx-title">生产情况分析</h2>
          <p class="pafx-desc">原煤煤质、产量趋势、工艺参数、仓储可靠性综合分析</p>
        </div>
        <div class="pafx-toolbar">
          <div class="pafx-toolbar__fields">
            <div class="pafx-toolbar__field">
              <el-date-picker
                v-model="dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                format="YYYY-MM-DD"
                value-format="YYYY-MM-DD"
                :shortcuts="dateShortcuts"
                unlink-panels
                class="pafx-toolbar__date"
              />
            </div>
          </div>
          <div class="pafx-toolbar__actions">
            <el-button type="primary" :loading="loading" @click="handleRefresh">查询</el-button>
          </div>
        </div>
      </div>

      <el-tabs v-model="activeTab" class="pafx-tabs" @tab-change="onTabChange">
        <el-tab-pane name="quality">
          <template #label>
            <span class="pafx-tab-label">
              <el-icon><DataAnalysis /></el-icon>
              煤质分析
            </span>
          </template>
          <div class="pafx-pane pafx-pane--quality">
            <div class="pafx-chart-stack">
              <div class="pafx-panel pafx-panel--quality">
                <div class="pafx-panel__head">
                  <div class="pafx-panel__head-row">
                    <span class="pafx-panel__tag pafx-panel__tag--raw">原煤</span>
                    <div class="pafx-panel__title">原煤煤质变化趋势</div>
                  </div>
                  <div class="pafx-panel__desc">灰分、挥发分等指标变化</div>
                </div>
                <div id="raw-coal-quality-chart" class="pafx-chart pafx-chart--quality"></div>
              </div>
              <div class="pafx-panel pafx-panel--quality">
                <div class="pafx-panel__head">
                  <div class="pafx-panel__head-row">
                    <span class="pafx-panel__tag pafx-panel__tag--comm">商品煤</span>
                    <div class="pafx-panel__title">商品煤煤质变化趋势</div>
                  </div>
                  <div class="pafx-panel__desc">灰分、产量等指标变化</div>
                </div>
                <div id="commercial-coal-quality-chart" class="pafx-chart pafx-chart--quality"></div>
              </div>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane name="volume">
          <template #label>
            <span class="pafx-tab-label">
              <el-icon><TrendCharts /></el-icon>
              产量趋势
            </span>
          </template>
          <div class="pafx-pane pafx-pane--chart">
            <div class="pafx-panel pafx-panel--chart">
              <div class="pafx-panel__head">
                <div class="pafx-panel__head-row">
                  <span class="pafx-panel__tag pafx-panel__tag--volume">产量</span>
                  <div class="pafx-panel__title">入洗量、精煤、商品外运量变化</div>
                </div>
                <div class="pafx-panel__desc">生产量与外运量趋势对比</div>
              </div>
              <div id="volume-trend-chart" class="pafx-chart pafx-chart--tab"></div>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane name="process">
          <template #label>
            <span class="pafx-tab-label">
              <el-icon><Setting /></el-icon>
              工艺参数
            </span>
          </template>
          <div class="pafx-pane pafx-pane--chart">
            <div v-if="processChartList.length" class="pafx-process-tabs">
              <el-radio-group v-model="processSubTab" size="small" class="pafx-process-group">
                <el-radio-button
                  v-for="(item, idx) in processChartList"
                  :key="idx"
                  :label="item.name"
                />
              </el-radio-group>
            </div>
            <div
              v-for="(item, index) in processChartList"
              v-show="processSubTab === item.name"
              :key="index"
              class="pafx-panel pafx-panel--chart"
            >
              <div class="pafx-panel__head">
                <div class="pafx-panel__head-row">
                  <span class="pafx-panel__tag pafx-panel__tag--process">工艺</span>
                  <div class="pafx-panel__title">{{ item.name }} - 参数变化趋势</div>
                </div>
                <div class="pafx-panel__desc">灰分、水分、浮物、中间物、沉物对工艺流程的影响</div>
              </div>
              <div :id="'process-chart-' + index" class="pafx-chart pafx-chart--tab"></div>
            </div>
            <el-empty v-if="processChartList.length === 0" description="暂无工艺参数数据" />
          </div>
        </el-tab-pane>

                <el-tab-pane name="storage">
          <template #label>
            <span class="pafx-tab-label">
              <el-icon><Box /></el-icon>
              仓储可靠性
            </span>
          </template>
          <div class="pafx-pane pafx-pane--storage">
            <div class="pafx-panel pafx-panel--chart pafx-panel--storage">
              <div class="pafx-panel__head">
                <div class="pafx-panel__head-row">
                  <span class="pafx-panel__tag pafx-panel__tag--storage">仓储</span>
                  <div class="pafx-panel__title">洗煤厂仓储运行状态</div>
                </div>
                <div class="pafx-panel__desc">精煤仓、原煤仓、矸石仓液位与库存</div>
              </div>
              <div class="pafx-silos">
                <el-empty
                  v-if="storageSilos.length === 0"
                  description="暂无煤仓数据，请在 coal_silo_status 表维护"
                />
                <template v-else>
                  <PafxSiloCard
                    v-for="(silo, idx) in storageSilos"
                    :key="idx"
                    :silo="silo"
                  />
                </template>
              </div>
            </div>
          </div>
        </el-tab-pane>

      </el-tabs>
    </div>
  </el-card>
</template>


<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { DataAnalysis, TrendCharts, Setting, Box } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import moment from 'moment'
import {
  pafxQualityTrend,
  pafxVolumeTrend,
  pafxProcessTrend,
  pafxStorageSilos
} from '@/api/productAnalysisFx'
import PafxSiloCard from './components/PafxSiloCard.vue'

const dateRange = ref([
  moment().subtract(1, 'months').format('YYYY-MM-DD'),
  moment().format('YYYY-MM-DD')
])

const dateShortcuts = [
  { text: '近一周', value: () => [moment().subtract(1, 'weeks').toDate(), moment().toDate()] },
  { text: '近一月', value: () => [moment().subtract(1, 'months').toDate(), moment().toDate()] },
  { text: '近三月', value: () => [moment().subtract(3, 'months').toDate(), moment().toDate()] }
]

const activeTab = ref('quality')
const loading = ref(false)
const processSubTab = ref('')
const processChartList = ref([])
const storageSilos = ref([])

const chartInstances = {}

const CHART_COLORS = ['#1890ff', '#36cfc9', '#597ef7', '#52c41a', '#faad14', '#9254de', '#ff7875']

const dateQuery = () => ({
  startDate: dateRange.value?.[0] || moment().subtract(1, 'months').format('YYYY-MM-DD'),
  endDate: dateRange.value?.[1] || moment().format('YYYY-MM-DD')
})

const toNumSeries = (arr) => (arr || []).map((v) => (v == null ? null : Number(v)))

const destroyChart = (id) => {
  const dom = document.getElementById(id)
  if (dom && chartInstances[id]) {
    chartInstances[id].dispose()
    delete chartInstances[id]
  }
}

const baseChartOption = {
  grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
  tooltip: { trigger: 'axis' }
}

const qualityChartOption = {
  grid: { left: '2%', right: '3%', bottom: '8%', top: '20%', containLabel: true },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderColor: 'rgba(24,144,255,0.2)',
    textStyle: { color: '#303133', fontSize: 12 }
  },
  legend: { top: 4, itemGap: 16, textStyle: { color: '#606266', fontSize: 12 } },
  xAxis: {
    axisLine: { lineStyle: { color: 'rgba(24,144,255,0.2)' } },
    axisLabel: { color: '#909399', fontSize: 11 },
    splitLine: { show: false }
  },
  yAxis: {
    splitLine: { lineStyle: { type: 'dashed', color: 'rgba(24,144,255,0.08)' } },
    axisLabel: { color: '#909399', fontSize: 11 }
  }
}

const qualityLineSeries = (name, data, color) => ({
  name,
  type: 'line',
  smooth: true,
  symbol: 'circle',
  symbolSize: 6,
  showSymbol: false,
  data: toNumSeries(data),
  itemStyle: { color },
  lineStyle: { width: 2, color },
  areaStyle: {
    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: color + '33' },
      { offset: 1, color: color + '05' }
    ])
  }
})

const initChart = (id, option) => {
  destroyChart(id)
  const dom = document.getElementById(id)
  if (!dom) return null
  const myChart = echarts.init(dom)
  myChart.setOption({ ...baseChartOption, ...option })
  chartInstances[id] = myChart
  return myChart
}

const resizeChart = (id) => {
  chartInstances[id]?.resize()
}

const resizeAllCharts = () => {
  Object.keys(chartInstances).forEach((id) => chartInstances[id]?.resize())
}

const resizeProcessCharts = () => {
  processChartList.value.forEach((_, i) => resizeChart('process-chart-' + i))
}

const renderCoalQuality = async () => {
  try {
    const res = await pafxQualityTrend(dateQuery())
    if (res?.code !== 200) {
      ElMessage.error(res?.msg || '煤质数据加载失败')
      return
    }
    const d = res.data
    const raw = d?.rawCoal || {}
    const comm = d?.commercialCoal || {}
    const rawOpt = {
      ...qualityChartOption,
      legend: { ...qualityChartOption.legend, data: ['灰分(Ad)', '挥发分(Vdaf)'] },
      xAxis: { type: 'category', boundaryGap: false, data: raw.dates || [] },
      yAxis: { type: 'value', name: '%', nameTextStyle: { color: '#909399', padding: [0, 0, 0, 4] } },
      series: [
        qualityLineSeries('灰分(Ad)', raw.ash, CHART_COLORS[0]),
        qualityLineSeries('挥发分(Vdaf)', raw.second, CHART_COLORS[1])
      ]
    }
    initChart('raw-coal-quality-chart', rawOpt)
    initChart('commercial-coal-quality-chart', {
      ...qualityChartOption,
      legend: { ...qualityChartOption.legend, data: ['灰分(Ad)', '产量(Mt)'] },
      xAxis: { type: 'category', boundaryGap: false, data: comm.dates || [] },
      yAxis: { type: 'value', name: '%', nameTextStyle: { color: '#909399', padding: [0, 0, 0, 4] } },
      series: [
        qualityLineSeries('灰分(Ad)', comm.ash, CHART_COLORS[0]),
        qualityLineSeries('产量(Mt)', comm.second, CHART_COLORS[4])
      ]
    })
    nextTick(resizeAllCharts)
  } catch (e) {
    console.warn('pafxQualityTrend', e)
    ElMessage.error(e?.message || '煤质数据加载失败')
  }
}

const renderVolumeTrend = async () => {
  try {
    const res = await pafxVolumeTrend(dateQuery())
    const d = res?.code === 200 ? res.data : null
    initChart('volume-trend-chart', {
      ...qualityChartOption,
      legend: { ...qualityChartOption.legend, data: ['入洗量', '精煤', '商品外运量'] },
      xAxis: { type: 'category', boundaryGap: false, data: d?.dates || [] },
      yAxis: { type: 'value', name: '(t)', nameTextStyle: { color: '#909399', padding: [0, 0, 0, 4] } },
      series: [
        qualityLineSeries('入洗量', d?.feed, CHART_COLORS[2]),
        qualityLineSeries('精煤', d?.product, CHART_COLORS[3]),
        qualityLineSeries('商品外运量', d?.shipment, CHART_COLORS[4])
      ]
    })
    nextTick(resizeAllCharts)
  } catch (e) {
    console.warn('pafxVolumeTrend', e)
    ElMessage.error(e?.message || '产量趋势数据加载失败')
  }
}

const renderProcessParams = async () => {
  processChartList.value = []
  try {
    const res = await pafxProcessTrend(dateQuery())
    if (res?.code !== 200) {
      ElMessage.error(res?.msg || '工艺参数数据加载失败')
      return
    }
    const data = res?.data
    if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
      return
    }
    const keys = Object.keys(data)
    processChartList.value = keys.map((k) => ({ name: k }))
    processSubTab.value = processChartList.value[0]?.name || ''
    await nextTick()
    await nextTick()
    keys.forEach((key, i) => {
      const list = Array.isArray(data[key]) ? data[key] : []
      const xData = list.map((a) => `${a.dateStr || ''} ${a.time || ''}`.trim())
      initChart('process-chart-' + i, {
        ...qualityChartOption,
        legend: { ...qualityChartOption.legend, data: ['灰分', '水分', '浮物', '中间物', '沉物'] },
        xAxis: { type: 'category', boundaryGap: false, data: xData },
        yAxis: { type: 'value' },
        series: [
          qualityLineSeries('灰分', list.map((a) => a.hf), CHART_COLORS[0]),
          qualityLineSeries('水分', list.map((a) => a.sf), CHART_COLORS[1]),
          qualityLineSeries('浮物', list.map((a) => a.fw), CHART_COLORS[2]),
          qualityLineSeries('中间物', list.map((a) => a.zjw), CHART_COLORS[5]),
          qualityLineSeries('沉物', list.map((a) => a.cw), CHART_COLORS[6])
        ]
      })
    })
    resizeProcessCharts()
  } catch (e) {
    console.warn('pafxProcessTrend', e)
    ElMessage.error(e?.message || '工艺参数数据加载失败')
  }
}

watch(processSubTab, () => {
  nextTick(() => resizeProcessCharts())
})

const renderStorage = async () => {
  storageSilos.value = []
  try {
    const res = await pafxStorageSilos()
    if (res?.code === 200 && Array.isArray(res.data)) {
      storageSilos.value = res.data.map((a) => ({
        name: a.name,
        level: Number(a.level ?? 0).toFixed(1),
        quantity: Number(a.quantity ?? 0).toFixed(1),
        fillPercent: a.fillPercent ?? 0
      }))
    }
  } catch (e) {
    console.warn('pafxStorageSilos', e)
  }
}

const loadTabData = (tab) => {
  if (tab === 'quality') renderCoalQuality()
  else if (tab === 'volume') renderVolumeTrend()
  else if (tab === 'process') renderProcessParams()
  else if (tab === 'storage') renderStorage()
}

const onTabChange = (name) => {
  nextTick(() => {
    loadTabData(name)
    setTimeout(resizeAllCharts, 120)
  })
}

const handleRefresh = async () => {
  loading.value = true
  await loadTabData(activeTab.value)
  loading.value = false
}

const onWindowResize = () => resizeAllCharts()

onMounted(() => {
  loadTabData(activeTab.value)
  window.addEventListener('resize', onWindowResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onWindowResize)
  Object.keys(chartInstances).forEach((id) => {
    if (chartInstances[id]) chartInstances[id].dispose()
  })
})
</script>

<style scoped lang="less">
.page-card.pafx-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    border-radius: inherit;
    overflow: hidden;
  }
}

.pafx-page__inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.pafx-head {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.1);
  background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);

  &__text {
    flex: 1;
    min-width: 0;
  }
}

.pafx-title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  line-height: 1.35;
  color: #000;
}

.pafx-desc {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.5;
  color: #909399;
}

.pafx-toolbar {
  --app-filter-label-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-label-line-height: calc(20 * 100vh / var(--design-h));
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-filter-control-min-height-px: 28px;
  --app-searchbox-daterange-width: calc(260 * 100vw / var(--design-w));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
  --app-control-input-icon-size: calc(14 * 100vw / var(--design-w));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));

  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: var(--app-filter-bar-item-gap);
  width: auto;
  box-sizing: border-box;
  font-size: var(--app-filter-control-font-size);
  line-height: var(--app-filter-label-line-height);

  &__fields {
    display: inline-flex;
    flex: 0 0 auto;
    flex-wrap: nowrap;
    align-items: center;
    min-width: 0;
  }

  &__field {
    display: inline-flex;
    align-items: center;
    margin-right: var(--app-filter-bar-item-gap);
    vertical-align: middle;

    &:last-child {
      margin-right: 0;
    }
  }

  &__label {
    margin-right: var(--app-searchbox-item-gap);
    font-size: var(--app-filter-label-font-size);
    font-weight: 400;
    line-height: var(--app-filter-label-line-height);
    color: var(--app-searchbox-label-color);
    white-space: nowrap;
  }

  &__actions {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: flex-end;
    gap: var(--app-control-btn-gap);
  }

  &__date {
    width: var(--app-searchbox-daterange-width);
    vertical-align: middle;
  }

  :deep(.el-date-editor) {
    height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
    vertical-align: middle;

    .el-input__wrapper {
      min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
      padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
      box-sizing: border-box;
      border-radius: var(--app-filter-bar-radius);
    }

    .el-input__inner {
      font-size: var(--app-control-input-font-size);
      height: auto;
      line-height: 1.4;
      padding: 0;
      box-sizing: border-box;
    }

    .el-input__prefix,
    .el-input__suffix {
      font-size: var(--app-control-input-icon-size);

      .el-icon,
      svg {
        width: 1em;
        height: 1em;
        font-size: var(--app-control-input-icon-size);
      }
    }
  }

  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: auto !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);

    .el-icon {
      font-size: var(--app-control-btn-icon-size);
      margin-right: calc(2 * 100vw / var(--design-w));
    }
  }
}

.pafx-tabs {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-rows: auto 1fr;
  grid-template-columns: 1fr;
  overflow: hidden;
  border: 1px solid rgba(24, 144, 255, 0.12);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;

  :deep(.el-tabs__header) {
    grid-row: 1;
    margin: 0;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) 0;
    background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
    border-bottom: 1px solid rgba(24, 144, 255, 0.1);
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background: rgba(24, 144, 255, 0.1);
  }

  :deep(.el-tabs__item) {
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    height: calc(40 * 100vh / var(--design-h));
    line-height: calc(40 * 100vh / var(--design-h));
    padding: 0 calc(20 * 100vw / var(--design-w));
  }

  :deep(.el-tabs__item.is-active) {
    font-weight: 600;
    color: var(--el-color-primary);
  }

  :deep(.el-tabs__active-bar) {
    height: calc(2 * 100vh / var(--design-h));
    background: var(--el-color-primary);
  }

  :deep(.el-tabs__content) {
    grid-row: 2;
    min-height: 0;
    overflow: hidden;
  }

  :deep(.el-tab-pane) {
    height: 100%;
    overflow: hidden;
  }
}

.pafx-tab-label {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));

  .el-icon {
    font-size: max(14px, calc(15 * 100vw / var(--design-w)));
  }
}

.pafx-pane {
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  overflow: auto;
}

.pafx-pane--quality {
  display: flex;
  flex-direction: column;
}


.pafx-pane--chart {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.pafx-chart-stack {
  display: flex;
  flex-direction: column;
  gap: calc(14 * 100vh / var(--design-h));
  flex: 1;
  min-height: 0;
}

.pafx-panel {
  box-sizing: border-box;
  padding: calc(16 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.1);
  background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);

  &--full {
    grid-column: 1 / -1;
  }

  &--quality {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    transition: box-shadow 0.2s ease, border-color 0.2s ease;

    &:hover {
      border-color: rgba(24, 144, 255, 0.22);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
        rgba(24, 144, 255, 0.08);
    }

    .pafx-panel__title {
      padding-left: 0;

      &::before {
        display: none;
      }
    }

    .pafx-panel__desc {
      padding-left: 0;
    }
  }
  &--chart {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    transition: box-shadow 0.2s ease, border-color 0.2s ease;

    &:hover {
      border-color: rgba(24, 144, 255, 0.22);
      box-shadow: 0 calc(4 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
        rgba(24, 144, 255, 0.08);
    }

    .pafx-panel__title {
      padding-left: 0;

      &::before {
        display: none;
      }
    }

    .pafx-panel__desc {
      padding-left: 0;
    }
  }


  &__head {
    flex-shrink: 0;
    margin-bottom: calc(10 * 100vh / var(--design-h));
    padding-bottom: calc(10 * 100vh / var(--design-h));
    border-bottom: 1px solid rgba(24, 144, 255, 0.08);
  }

  &__head-row {
    display: flex;
    align-items: center;
    gap: calc(10 * 100vw / var(--design-w));
    flex-wrap: wrap;
  }

  &__tag {
    flex-shrink: 0;
    padding: calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    font-size: max(11px, calc(11 * 100vw / var(--design-w)));
    font-weight: 600;
    line-height: 1.4;
    border-radius: calc(4 * 100vw / var(--design-w));

    &--raw {
      color: #1890ff;
      background: rgba(24, 144, 255, 0.1);
      border: 1px solid rgba(24, 144, 255, 0.2);
    }

    &--comm {
      color: #13c2c2;
      background: rgba(19, 194, 194, 0.1);
      border: 1px solid rgba(19, 194, 194, 0.25);
    }
    &--volume {
      color: #597ef7;
      background: rgba(89, 126, 247, 0.1);
      border: 1px solid rgba(89, 126, 247, 0.25);
    }

    &--process {
      color: #9254de;
      background: rgba(146, 84, 222, 0.1);
      border: 1px solid rgba(146, 84, 222, 0.25);
    }

  }

  &__title {
    position: relative;
    padding-left: var(--app-section-title-padding-left);
    font-size: var(--app-section-title-font-size);
    font-weight: var(--app-section-title-font-weight);
    line-height: 1.4;
    color: var(--app-section-title-color);

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      width: var(--app-section-title-accent-width);
      height: 1em;
      transform: translateY(-50%);
      background-color: var(--el-color-primary);
      border-radius: calc(2 * 100vw / var(--design-w));
    }
  }

  &__desc {
    margin-top: calc(6 * 100vh / var(--design-h));
    padding-left: var(--app-section-title-padding-left);
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    color: #909399;
  }
}

.pafx-chart {
  width: 100%;

  &--md {
    height: max(260px, calc(300 * 100vh / var(--design-h)));
  }

  &--quality {
    flex: 1;
    min-height: max(220px, calc(248 * 100vh / var(--design-h)));
    height: max(220px, calc(248 * 100vh / var(--design-h)));
  }
  &--tab {
    flex: 1;
    min-height: max(280px, calc(320 * 100vh / var(--design-h)));
    height: max(280px, calc(320 * 100vh / var(--design-h)));
  }


  &--lg {
    height: max(300px, calc(360 * 100vh / var(--design-h)));
  }
}

.pafx-process-tabs {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  margin-bottom: calc(12 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid rgba(24, 144, 255, 0.1);
  background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
}

.pafx-process-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  line-height: 1;

  :deep(.el-radio-button) {
    margin: 0;
    height: auto;
  }

  :deep(.el-radio-button__inner) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: max(32px, calc(34 * 100vh / var(--design-h)));
    min-height: max(32px, calc(34 * 100vh / var(--design-h)));
    padding: 0 calc(14 * 100vw / var(--design-w));
    line-height: 1;
    font-size: max(12px, calc(13 * 100vw / var(--design-w)));
    font-weight: 500;
    white-space: nowrap;
    vertical-align: middle;
    border: 1px solid rgba(24, 144, 255, 0.22);
    border-radius: calc(6 * 100vw / var(--design-w));
    box-shadow: none;
    transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease;
  }

  :deep(.el-radio-button:not(:first-child) .el-radio-button__inner) {
    border-left: 1px solid rgba(24, 144, 255, 0.22);
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
    color: #fff;
    font-weight: 600;
    background: var(--el-color-primary);
    border-color: var(--el-color-primary);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.28);
  }

  :deep(.el-radio-button__inner:hover) {
    color: var(--el-color-primary);
    border-color: rgba(24, 144, 255, 0.45);
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner:hover) {
    color: #fff;
    background: var(--el-color-primary);
    border-color: var(--el-color-primary);
  }
}

.pafx-pane--storage {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.pafx-panel--storage {
  flex: 1;
  min-height: 0;
}

.pafx-panel__tag--storage {
  color: #13c2c2;
  background: rgba(19, 194, 194, 0.1);
  border: 1px solid rgba(19, 194, 194, 0.25);
}

.pafx-silos {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(max(168px, calc(180 * 100vw / var(--design-w))), 1fr));
  gap: calc(16 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  padding: calc(8 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) calc(4 * 100vh / var(--design-h));
  flex: 1;
  align-content: start;
}

@media (max-width: 900px) {
  .pafx-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .pafx-toolbar {
    width: 100%;
    flex-wrap: wrap;
    justify-content: flex-start;
  }
}
</style>
