<template>
  <div class="analyse-page">
    <div class="toolbar">
      <el-select v-model="filters.range" placeholder="时间范围" class="toolbar-select">
        <el-option label="近3个月" value="近3个月" />
        <el-option label="近6个月" value="近6个月" />
        <el-option label="近12个月" value="近12个月" />
        <el-option label="自定义" value="自定义" />
        <el-option label="月份对比" value="月份对比" />
      </el-select>
      <el-select v-model="filters.category" placeholder="指标类别" class="toolbar-select">
        <el-option label="全部" value="全部" />
        <el-option label="产量" value="产量" />
        <el-option label="效率" value="效率" />
        <el-option label="质量" value="质量" />
        <el-option label="消耗" value="消耗" />
        <el-option label="管理" value="管理" />
      </el-select>
      <el-select v-model="filters.indicator" placeholder="具体指标" class="toolbar-select">
        <el-option label="全部指标" value="全部指标" />
      </el-select>
      <el-select v-model="filters.compare" placeholder="对比方式" class="toolbar-select">
        <el-option label="环比" value="环比" />
        <el-option label="同比" value="同比" />
      </el-select>
      <el-button type="primary">查询</el-button>
    </div>

    <div class="panel chart-panel">
      <div class="panel-title">近6个月综合评分环比对比</div>
      <div class="chart-grid">
        <div v-for="item in chartData" :key="item.month" class="chart-column">
          <div class="chart-bar" :style="{ height: item.valuePercent + '%' }"></div>
          <div class="chart-value">{{ item.value }}</div>
          <span :class="['chart-trend', item.trendClass]">{{ item.changePercentage }}%</span>
          <div class="chart-label">{{ item.month }}</div>
          <div class="chart-desc">{{ item.periodDescription }}</div>
        </div>
      </div>
      <div class="chart-legend"><span class="legend-dot"></span> 本期评分</div>
    </div>

    <div class="panel table-panel">
      <div class="panel-title">关键指标变化 (2026-01 与 2026-02)</div>
      <p class="panel-desc">月度历史数据</p>
      <div class="analyse-table-wrap">
        <TablePage
          ref="tablepageRef"
          class="analyse-table-page"
          :tableParams="tableParams"
          @button-handle="handleButtonEvent"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'

function showNoPermission() {
  ElMessage.warning('权限不足')
}

const tablepageRef = ref()

function formatScore(row) {
  return `<span class="${row.scoreClass}">${row.score}</span>`
}

function formatTrend(row) {
  return `<span class="${row.trendClass}">${row.trend}</span>`
}

const tableData = ref([
  { month: '2025-09', score: '80.012941', trend: '-5.4%', rawCoal: '113.15', cleanCoalSales: '48.26', cleanCoalYield: '41.03', scoreClass: 'score-green', trendClass: 'trend-down' },
  { month: '2025-10', score: '87.535588', trend: '9.4%', rawCoal: '125.74', cleanCoalSales: '60.89', cleanCoalYield: '46.98', scoreClass: 'score-red', trendClass: 'trend-up' },
  { month: '2025-11', score: '84.552058', trend: '-3.4%', rawCoal: '116.86', cleanCoalSales: '53.77', cleanCoalYield: '44.56', scoreClass: 'score-green', trendClass: 'trend-down' },
])

const tableParams = computed(() => ({
  rows: tableData.value,
  toolbar: [
    { methods: 'handleDetail', name: '详情', key: 1, type: 'primary', iconame: 'svg-icon:jurs-detail' },
  ],
  columns: [
    { name: '月份', key: 'month', width: '100' },
    { name: '综合评分', key: 'score', width: '120', formatter: formatScore },
    { name: '环比变化', key: 'trend', width: '100', formatter: formatTrend },
    { name: '原煤调入量(万吨)', key: 'rawCoal', width: '130' },
    { name: '精煤外销量(万吨)', key: 'cleanCoalSales', width: '140' },
    { name: '精煤产率(折水)(%)', key: 'cleanCoalYield', width: '140' },
  ],
}))

function handleButtonEvent(row, methods) {
  if (methods === 'handleDetail') {
    showNoPermission()
  }
}

const filters = reactive({
  range: '近6个月',
  category: '全部',
  indicator: '全部指标',
  compare: '环比'
})

const chartData = ref([
  { month: '2025-06', value: '87.37', changePercentage: '-1.7', trendClass: 'trend-down', valuePercent: 97.7, periodDescription: '环比: 2025-05' },
  { month: '2025-07', value: '89.40', changePercentage: '2.3', trendClass: 'trend-up', valuePercent: 100, periodDescription: '环比: 2025-06' },
  { month: '2025-08', value: '84.55', changePercentage: '-5.4', trendClass: 'trend-down', valuePercent: 94.6, periodDescription: '环比: 2025-07' },
  { month: '2025-09', value: '80.01', changePercentage: '-5.4', trendClass: 'trend-down', valuePercent: 89.5, periodDescription: '环比: 2025-08' },
  { month: '2025-10', value: '87.54', changePercentage: '9.4', trendClass: 'trend-up', valuePercent: 97.9, periodDescription: '环比: 2025-09' },
  { month: '2025-11', value: '84.55', changePercentage: '-3.4', trendClass: 'trend-down', valuePercent: 94.6, periodDescription: '环比: 2025-10' }
])
</script>

<style scoped>
.analyse-page {
  min-height: 400px;
  padding: 0;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e2e8f0;
  flex-wrap: wrap;
}
.toolbar-select {
  width: 140px;
}
.toolbar-select :deep(.el-input__wrapper) {
  border-radius: 8px;
}
.panel {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  border: 1px solid #f1f5f9;
  margin-bottom: 24px;
}
.panel:last-child {
  margin-bottom: 0;
}
.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
}
.panel-desc {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 16px 0;
  line-height: 1.5;
}
.chart-grid {
  display: flex;
  gap: 20px;
  align-items: flex-end;
  height: 220px;
  padding: 12px 0;
}
.chart-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  transition: transform 0.2s;
}
.chart-column:hover {
  transform: translateY(-2px);
}
.chart-bar {
  width: 100%;
  max-width: 48px;
  background: linear-gradient(180deg, #3d7ab5 0%, #2d5a87 100%);
  border-radius: 6px 6px 0 0;
  min-height: 4px;
}
.chart-value {
  font-weight: 600;
  margin-top: 8px;
  color: #0f172a;
  font-size: 14px;
}
.chart-trend {
  font-size: 12px;
  margin-top: 2px;
}
.chart-trend.trend-up { color: #dc2626; }
.chart-trend.trend-down { color: #16a34a; }
.chart-label {
  font-size: 12px;
  color: #64748b;
  margin-top: 4px;
}
.chart-desc {
  font-size: 11px;
  color: #94a3b8;
  margin-top: 2px;
}
.chart-legend {
  margin-top: 16px;
  font-size: 12px;
  color: #64748b;
}
.legend-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  background: #2d5a87;
  border-radius: 2px;
  margin-right: 6px;
  vertical-align: middle;
}
.score-green { color: #16a34a; }
.score-red { color: #dc2626; }
.trend-up { color: #dc2626; }
.trend-down { color: #16a34a; }
.analyse-table-wrap {
  width: 100%;
  min-height: 220px;
}

.analyse-table-page,
.analyse-table-wrap :deep(.v-tablepage) {
  width: 100%;
  min-height: 200px;
}

.analyse-table-wrap :deep(.v-tablepage__table .el-table) {
  width: 100% !important;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  --app-list-table-header-bg: #f8fafc;
  --app-list-table-row-hover-bg: #f1f5f9;
}

.analyse-table-wrap :deep(.v-tablepage__table .el-table th.el-table__cell) {
  color: #0f172a;
  font-weight: 600;
  font-size: 13px;
}

.analyse-table-wrap :deep(.v-tablepage__table .el-table th.el-table__cell),
.analyse-table-wrap :deep(.v-tablepage__table .el-table td.el-table__cell) {
  padding: 12px 0;
}

.analyse-table-wrap :deep(.score-green) {
  color: #16a34a;
}

.analyse-table-wrap :deep(.score-red) {
  color: #dc2626;
}

.analyse-table-wrap :deep(.trend-up) {
  color: #dc2626;
}

.analyse-table-wrap :deep(.trend-down) {
  color: #16a34a;
}
.table-panel {
  width: 100%;
  box-sizing: border-box;
}

@media (max-width: 1200px) {
  .chart-grid {
    flex-wrap: wrap;
    height: auto;
    gap: 24px 16px;
  }
  .chart-column {
    flex: 0 0 calc(33.333% - 12px);
  }
}
@media (max-width: 768px) {
  .toolbar {
    flex-wrap: wrap;
  }
  .toolbar-select {
    width: 100%;
  }
  .chart-column {
    flex: 0 0 calc(50% - 8px);
  }
}
</style>
