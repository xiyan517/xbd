<template>

  <div class="production-analysis">

    <div class="analysis-header">

      <div class="header-left">

        <h2 class="page-title">生产情况分析</h2>

        <p class="page-desc">原煤煤质、产量趋势、工艺参数、仓储可靠性综合分析</p>

      </div>

      <div class="header-right">

        <el-date-picker

          v-model="dateRange"

          type="daterange"

          range-separator="至"

          start-placeholder="开始日期"

          end-placeholder="结束日期"

          format="YYYY-MM-DD"

          value-format="YYYY-MM-DD"

          :shortcuts="dateShortcuts"

          size="default"

          class="date-picker"

        />

        <el-button type="primary" :icon="Refresh" @click="handleRefresh" :loading="loading">

          刷新分析

        </el-button>

      </div>

    </div>



    <el-tabs v-model="activeTab" class="analysis-tabs" @tab-change="onTabChange">

      <el-tab-pane name="quality">

        <template #label>

          <span class="tab-label">

            <el-icon><DataAnalysis /></el-icon>

            煤质分析

          </span>

        </template>

        <div class="tab-pane-content">

          <div class="chart-row">

            <div class="chart-card">

              <div class="chart-card-title">原煤煤质变化趋势</div>

              <div class="chart-card-desc">灰分、挥发分等指标变化</div>

              <div id="raw-coal-quality-chart" class="chart-container"></div>

            </div>

            <div class="chart-card">

              <div class="chart-card-title">商品煤煤质变化趋势</div>

              <div class="chart-card-desc">灰分、挥发分等指标变化</div>

              <div id="commercial-coal-quality-chart" class="chart-container"></div>

            </div>

          </div>

        </div>

      </el-tab-pane>



      <el-tab-pane name="volume">

        <template #label>

          <span class="tab-label">

            <el-icon><TrendCharts /></el-icon>

            产量趋势

          </span>

        </template>

        <div class="tab-pane-content">

          <div class="chart-card chart-card-full">

            <div class="chart-card-title">入洗量、精煤、商品外运量变化</div>

            <div class="chart-card-desc">生产量与外运量趋势对比</div>

            <div id="volume-trend-chart" class="chart-container-lg"></div>

          </div>

        </div>

      </el-tab-pane>



      <el-tab-pane name="process">

        <template #label>

          <span class="tab-label">

            <el-icon><Setting /></el-icon>

            工艺参数

          </span>

        </template>

        <div class="tab-pane-content">

          <div class="process-sub-tabs">

            <el-radio-group v-model="processSubTab" size="small" class="process-tab-group">

              <el-radio-button

                v-for="(item, idx) in processChartList"

                :key="idx"

                :label="item.name"

              />

            </el-radio-group>

          </div>

          <div

            v-for="(item, index) in processChartList"

            :key="index"

            v-show="processSubTab === item.name"

            class="chart-card chart-card-full"

          >

            <div class="chart-card-title">{{ item.name }} - 参数变化趋势</div>

            <div class="chart-card-desc">灰分、水分、浮物、中间物、沉物对工艺流程的影响</div>

            <div :id="'process-chart-' + index" class="chart-container-lg"></div>

          </div>

          <el-empty v-if="processChartList.length === 0" description="暂无工艺参数数据" />

        </div>

      </el-tab-pane>



      <el-tab-pane name="storage">

        <template #label>

          <span class="tab-label">

            <el-icon><Box /></el-icon>

            仓储可靠性

          </span>

        </template>

        <div class="tab-pane-content">

          <div class="chart-card chart-card-full">

            <div class="chart-card-title">洗煤厂仓储运行状态</div>

            <div class="chart-card-desc">精煤仓、原煤仓、矸石仓液位与库存</div>

            <div class="storage-silos">

              <el-empty v-if="storageSilos.length === 0" description="暂无煤仓数据，请在 coal_silo_status 表维护" />

              <div v-for="(silo, idx) in storageSilos" :key="idx" class="silo-item">

                <div class="silo-name">{{ silo.name }}</div>

                <div class="silo-bar-wrap">

                  <div

                    class="silo-bar-fill"

                    :style="{ height: silo.fillPercent + '%' }"

                  ></div>

                  <div class="silo-bar-empty"></div>

                </div>

                <div class="silo-data">

                  <div class="silo-level">度(米) {{ silo.level }}</div>

                  <div class="silo-quantity">数(吨) {{ silo.quantity }}</div>

                </div>

              </div>

            </div>

          </div>

        </div>

      </el-tab-pane>

    </el-tabs>

  </div>

</template>



<script setup>

import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'

import { ElMessage } from 'element-plus'

import { Refresh, DataAnalysis, TrendCharts, Setting, Box } from '@element-plus/icons-vue'

import * as echarts from 'echarts'

import moment from 'moment'

import {

  pafxQualityTrend,

  pafxVolumeTrend,

  pafxProcessTrend,

  pafxStorageSilos

} from '@/api/productAnalysisFx'



const dateRange = ref([

  moment().subtract(1, 'months').format('YYYY-MM-DD'),

  moment().format('YYYY-MM-DD'),

])



const dateShortcuts = [

  { text: '近一周', value: () => [moment().subtract(1, 'weeks').toDate(), moment().toDate()] },

  { text: '近一月', value: () => [moment().subtract(1, 'months').toDate(), moment().toDate()] },

  { text: '近三月', value: () => [moment().subtract(3, 'months').toDate(), moment().toDate()] },

]



const activeTab = ref('quality')

const loading = ref(false)

const processSubTab = ref('')

const processChartList = ref([])

const storageSilos = ref([])

const chartInstances = {}



const CHART_COLORS = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452']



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

  tooltip: { trigger: 'axis' },

}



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



const resizeProcessCharts = () => {

  processChartList.value.forEach((_, i) => resizeChart('process-chart-' + i))

}



const renderCoalQuality = async () => {

  try {

    const res = await pafxQualityTrend(dateQuery())

    if (res?.code !== 200) {
      ElMessage.error(res?.msg || '煤质趋势加载失败')
      return
    }

    const d = res.data

    const raw = d?.rawCoal || {}

    const comm = d?.commercialCoal || {}

    const lineOpt = {

      legend: { data: ['灰分(Ad)', '挥发分(Vdaf)'], top: 0 },

      xAxis: { type: 'category', boundaryGap: false, data: raw.dates || [] },

      yAxis: { type: 'value', name: '%' },

      series: [

        { name: '灰分(Ad)', type: 'line', smooth: true, data: toNumSeries(raw.ash), itemStyle: { color: CHART_COLORS[0] } },

        { name: '挥发分(Vdaf)', type: 'line', smooth: true, data: toNumSeries(raw.second), itemStyle: { color: CHART_COLORS[1] } },

      ],

    }

    initChart('raw-coal-quality-chart', lineOpt)

    initChart('commercial-coal-quality-chart', {

      ...lineOpt,

      legend: { data: ['灰分(Ad)', '水分(Mt)'], top: 0 },

      xAxis: { ...lineOpt.xAxis, data: comm.dates || [] },

      series: [

        { name: '灰分(Ad)', type: 'line', smooth: true, data: toNumSeries(comm.ash), itemStyle: { color: CHART_COLORS[0] } },

        { name: '水分(Mt)', type: 'line', smooth: true, data: toNumSeries(comm.second), itemStyle: { color: CHART_COLORS[1] } },

      ],

    })

  } catch (e) {

    console.warn('pafxQualityTrend', e)

    ElMessage.error(e?.message || '煤质趋势请求失败')

  }

}



const renderVolumeTrend = async () => {

  try {

    const res = await pafxVolumeTrend(dateQuery())

    const d = res?.code === 200 ? res.data : null

    initChart('volume-trend-chart', {

      legend: { data: ['入洗量', '精煤', '商品外运量'], top: 0 },

      xAxis: { type: 'category', boundaryGap: false, data: d?.dates || [] },

      yAxis: { type: 'value', name: '吨(t)' },

      series: [

        { name: '入洗量', type: 'line', smooth: true, data: toNumSeries(d?.feed), itemStyle: { color: CHART_COLORS[0] } },

        { name: '精煤', type: 'line', smooth: true, data: toNumSeries(d?.product), itemStyle: { color: CHART_COLORS[1] } },

        { name: '商品外运量', type: 'line', smooth: true, data: toNumSeries(d?.shipment), itemStyle: { color: CHART_COLORS[2] } },

      ],

    })

  } catch (e) {

    console.warn('pafxVolumeTrend', e)

  }

}



const renderProcessParams = async () => {

  processChartList.value = []

  try {

    const res = await pafxProcessTrend(dateQuery())

    if (res?.code !== 200) {
      ElMessage.error(res?.msg || '工艺参数加载失败')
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

        legend: { data: ['灰分', '水分', '浮物', '中间物', '沉物'], top: 0 },

        xAxis: { type: 'category', boundaryGap: false, data: xData },

        yAxis: { type: 'value' },

        series: [

          { name: '灰分', type: 'line', smooth: true, data: list.map((a) => a.hf) },

          { name: '水分', type: 'line', smooth: true, data: list.map((a) => a.sf) },

          { name: '浮物', type: 'line', smooth: true, data: list.map((a) => a.fw) },

          { name: '中间物', type: 'line', smooth: true, data: list.map((a) => a.zjw) },

          { name: '沉物', type: 'line', smooth: true, data: list.map((a) => a.cw) },

        ],

      })

    })

    resizeProcessCharts()

  } catch (e) {

    console.warn('pafxProcessTrend', e)

    ElMessage.error(e?.message || '工艺参数请求失败')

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

        fillPercent: a.fillPercent ?? 0,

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

  nextTick(() => loadTabData(name))

}



const handleRefresh = async () => {

  loading.value = true

  await loadTabData(activeTab.value)

  loading.value = false

}



onMounted(() => {

  loadTabData(activeTab.value)

})



onBeforeUnmount(() => {

  Object.keys(chartInstances).forEach((id) => {

    if (chartInstances[id]) chartInstances[id].dispose()

  })

})

</script>



<style scoped>

.production-analysis {

  padding: 20px 24px;

  min-height: calc(100vh - 120px);

  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);

}



.analysis-header {

  display: flex;

  justify-content: space-between;

  align-items: center;

  margin-bottom: 20px;

  padding: 20px 24px;

  background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);

  border-radius: 12px;

  box-shadow: 0 4px 16px rgba(30, 58, 95, 0.25);

}



.header-left .page-title {

  margin: 0 0 6px 0;

  font-size: 20px;

  font-weight: 600;

  color: #fff;

  letter-spacing: 0.5px;

}



.header-left .page-desc {

  margin: 0;

  font-size: 13px;

  color: rgba(255, 255, 255, 0.8);

}



.header-right {

  display: flex;

  align-items: center;

  gap: 12px;

}



.header-right .date-picker {

  --el-date-editor-width: 260px;

}



.analysis-tabs {

  background: #fff;

  border-radius: 12px;

  padding: 0 20px 20px;

  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);

}



.analysis-tabs :deep(.el-tabs__header) {

  margin-bottom: 20px;

}



.analysis-tabs :deep(.el-tabs__nav-wrap::after) {

  display: none;

}



.analysis-tabs :deep(.el-tabs__item) {

  font-size: 14px;

}



.analysis-tabs :deep(.el-tabs__item.is-active) {

  font-weight: 600;

  color: #1e3a5f;

}



.analysis-tabs :deep(.el-tabs__active-bar) {

  background: linear-gradient(90deg, #2d5a87, #3d7ab5);

}



.analysis-tabs :deep(.el-tabs__indicator) {

  height: 3px;

}



.analysis-tabs :deep(.el-tabs__nav) {

  border: none;

}



.analysis-tabs :deep(.el-tabs__item:hover) {

  color: #2d5a87;

}



.analysis-tabs :deep(.el-tabs__ink-bar) {

  background: linear-gradient(90deg, #2d5a87, #3d7ab5);

}



.tab-label {

  display: inline-flex;

  align-items: center;

  gap: 6px;

}



.tab-label .el-icon {

  font-size: 16px;

}



.tab-pane-content {

  min-height: 400px;

}



.chart-row {

  display: grid;

  grid-template-columns: 1fr 1fr;

  gap: 20px;

}



.chart-card {

  background: #fafbfc;

  border: 1px solid #e8ecf0;

  border-radius: 10px;

  padding: 20px;

  transition: box-shadow 0.2s, border-color 0.2s;

}



.chart-card:hover {

  border-color: #d0d7de;

  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);

}



.chart-card-full {

  grid-column: 1 / -1;

}



.chart-card-title {

  font-size: 15px;

  font-weight: 600;

  color: #1e3a5f;

  margin-bottom: 4px;

}



.chart-card-desc {

  font-size: 12px;

  color: #64748b;

  margin-bottom: 16px;

}



.chart-container {

  height: 300px;

  width: 100%;

}



.chart-container-lg {

  height: 360px;

  width: 100%;

}



.process-sub-tabs {

  margin-bottom: 16px;

}



.process-tab-group {

  flex-wrap: wrap;

}



.storage-silos {

  display: flex;

  flex-wrap: wrap;

  gap: 20px;

  justify-content: center;

  padding: 20px 0;

}



.silo-item {

  flex: 0 0 100px;

  display: flex;

  flex-direction: column;

  align-items: center;

}



.silo-name {

  font-size: 13px;

  font-weight: 500;

  color: #1e3a5f;

  margin-bottom: 12px;

  text-align: center;

}



.silo-bar-wrap {

  width: 48px;

  height: 180px;

  background: #f1f5f9;

  border-radius: 6px;

  overflow: hidden;

  display: flex;

  flex-direction: column-reverse;

  border: 1px solid #e2e8f0;

}



.silo-bar-empty {

  flex: 1;

  min-height: 0;

}



.silo-bar-fill {

  min-height: 4px;

  background: linear-gradient(180deg, #22c55e, #16a34a);

  border-radius: 0 0 5px 5px;

  transition: height 0.3s ease;

}



.silo-data {

  margin-top: 12px;

  text-align: center;

  font-size: 12px;

  color: #64748b;

}



.silo-level {

  margin-bottom: 2px;

}



.silo-quantity {

  font-weight: 500;

  color: #334155;

}



@media (max-width: 900px) {

  .chart-row {

    grid-template-columns: 1fr;

  }



  .analysis-header {

    flex-direction: column;

    align-items: flex-start;

    gap: 16px;

  }



  .header-right {

    width: 100%;

    flex-wrap: wrap;

  }

}

</style>

