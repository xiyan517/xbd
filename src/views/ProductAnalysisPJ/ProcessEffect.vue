<template>
  <div class="process-effect-page">
    <!-- 筛选栏 -->
    <div class="toolbar">
      <el-date-picker
        v-model="filters.month"
        type="month"
        value-format="YYYY-MM"
        placeholder="选择月份"
        class="toolbar-date"
      />
      <el-select v-model="filters.deviceType" placeholder="设备类型" class="toolbar-select">
        <el-option label="全部" value="全部" />
        <el-option label="破碎设备" value="破碎设备" />
        <el-option label="筛分设备" value="筛分设备" />
      </el-select>
      <el-select v-model="filters.deviceName" placeholder="设备名称" class="toolbar-select">
        <el-option label="全部" value="全部" />
        <el-option v-for="device in deviceList" :key="device" :label="device" :value="device" />
      </el-select>
      <el-button type="primary">查询</el-button>
      <el-button type="success" plain @click="handleExportReport">导出报告</el-button>
    </div>

    <!-- 评价概览卡片 -->
    <div class="overview-grid">
      <div
        v-for="item in overviewData"
        :key="item.label"
        class="overview-card"
        :style="{ '--accent': item.color }"
      >
        <div class="overview-icon">
          <el-icon :size="32"><component :is="item.icon" /></el-icon>
        </div>
        <div class="overview-content">
          <div class="overview-label">{{ item.label }}</div>
          <div class="overview-value">{{ item.value }}</div>
          <div class="overview-status" :class="item.statusClass">
            {{ item.status }}
          </div>
        </div>
      </div>
    </div>

    <!-- 破碎设备评价 -->
    <div class="panel crushing-panel">
      <div class="panel-title">破碎设备工艺效果评价</div>
      <p class="panel-desc">采用破碎效率为主要指标，并以细粒增量为辅助指标，综合评定破碎设备的工艺效果。</p>
      
      <div class="evaluation-tabs">
        <el-tabs v-model="activeCrushingTab" @tab-change="handleCrushingTabChange">
          <el-tab-pane label="评价列表" name="list">
            <el-table
              :data="crushingData"
              :header-cell-style="{ background: '#f8fafc', color: '#0f172a', fontWeight: '600', fontSize: '13px' }"
              class="evaluation-table"
            >
              <el-table-column prop="deviceName" label="设备名称" min-width="150" />
              <el-table-column prop="crushingEfficiency" label="破碎效率(%)" width="130" align="center">
                <template #default="scope">
                  <span :class="getEfficiencyClass(scope.row.crushingEfficiency)">
                    {{ scope.row.crushingEfficiency }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="fineGrainIncrement" label="细粒增量(%)" width="130" align="center">
                <template #default="scope">
                  <span :class="getIncrementClass(scope.row.fineGrainIncrement)">
                    {{ scope.row.fineGrainIncrement }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="evaluation" label="评价结果" width="120" align="center">
                <template #default="scope">
                  <el-tag :type="getEvaluationType(scope.row.evaluation)">
                    {{ scope.row.evaluation }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="remark" label="备注" min-width="200" show-overflow-tooltip />
              <el-table-column label="操作" width="120" align="center" fixed="right">
                <template #default="scope">
                  <el-button type="primary" size="small" link @click="viewCrushingDetail(scope.row)">详情</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="趋势分析" name="trend">
            <div ref="crushingTrendChart" class="chart-dom"></div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <!-- 筛分设备评价 -->
    <div class="panel screening-panel">
      <div class="panel-title">筛分设备工艺效果评价</div>
      <p class="panel-desc">以筛分效率和分级粒度为主要指标，限下率和限上率为辅助指标，评价筛分设备的运行效果。</p>
      
      <div class="evaluation-tabs">
        <el-tabs v-model="activeScreeningTab" @tab-change="handleScreeningTabChange">
          <el-tab-pane label="评价列表" name="list">
            <el-table
              :data="screeningData"
              :header-cell-style="{ background: '#f8fafc', color: '#0f172a', fontWeight: '600', fontSize: '13px' }"
              class="evaluation-table"
            >
              <el-table-column prop="deviceName" label="设备名称" min-width="150" />
              <el-table-column prop="deviceType" label="设备类型" width="120" align="center" />
              <el-table-column prop="screeningEfficiency" label="筛分效率(%)" width="130" align="center">
                <template #default="scope">
                  <span :class="getEfficiencyClass(scope.row.screeningEfficiency)">
                    {{ scope.row.screeningEfficiency }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="gradingSize" label="分级粒度(mm)" width="130" align="center" />
              <el-table-column prop="underLimitRate" label="限下率(%)" width="120" align="center">
                <template #default="scope">
                  <span :class="getLimitRateClass(scope.row.underLimitRate)">
                    {{ scope.row.underLimitRate }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="overLimitRate" label="限上率(%)" width="120" align="center">
                <template #default="scope">
                  <span :class="getLimitRateClass(scope.row.overLimitRate)">
                    {{ scope.row.overLimitRate }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="evaluation" label="评价结果" width="120" align="center">
                <template #default="scope">
                  <el-tag :type="getEvaluationType(scope.row.evaluation)">
                    {{ scope.row.evaluation }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="remark" label="备注" min-width="200" show-overflow-tooltip />
              <el-table-column label="操作" width="120" align="center" fixed="right">
                <template #default="scope">
                  <el-button type="primary" size="small" link @click="viewScreeningDetail(scope.row)">详情</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
          <el-tab-pane label="趋势分析" name="trend">
            <div ref="screeningTrendChart" class="chart-dom"></div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <!-- 详情对话框 -->
    <Dialog
      v-model="detailDialogVisible"
      :title="detailTitle"
      width="900px"
      :destroy-on-close="true"
    >
      <div v-if="currentDetail" class="detail-content">
        <div class="detail-section">
          <h3 class="detail-section-title">设备信息</h3>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="设备名称">{{ currentDetail.deviceName }}</el-descriptions-item>
            <el-descriptions-item label="设备类型">{{ currentDetail.deviceType || '破碎设备' }}</el-descriptions-item>
            <el-descriptions-item label="评价时间">{{ filters.month }}</el-descriptions-item>
            <el-descriptions-item label="评价结果">
              <el-tag :type="getEvaluationType(currentDetail.evaluation)">
                {{ currentDetail.evaluation }}
              </el-tag>
            </el-descriptions-item>
          </el-descriptions>
        </div>
        <div class="detail-section">
          <h3 class="detail-section-title">评价指标</h3>
          <div ref="detailChart" class="detail-chart"></div>
        </div>
        <div class="detail-section" v-if="currentDetail.remark">
          <h3 class="detail-section-title">备注说明</h3>
          <p class="detail-remark">{{ currentDetail.remark }}</p>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { ref, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { Tools, DataLine, Warning } from '@element-plus/icons-vue'

const filters = ref({
  month: '2025-11',
  deviceType: '全部',
  deviceName: '全部'
})

const deviceList = ref([
  '破碎机A',
  '破碎机B',
  '分级筛A',
  '脱泥筛A',
  '脱水筛A',
  '脱介筛A',
  '高频筛A',
  '弧形筛A',
  '滚轴筛A'
])

const activeCrushingTab = ref('list')
const activeScreeningTab = ref('list')
const detailDialogVisible = ref(false)
const detailTitle = ref('')
const currentDetail = ref(null)

const crushingTrendChart = ref(null)
const screeningTrendChart = ref(null)
const detailChart = ref(null)

function handleExportReport() {
  // 走浏览器打印能力，由用户选择“另存为 PDF”
  window.print()
}

const overviewData = ref([
  {
    label: '评价设备总数',
    value: '18',
    status: '正常',
    statusClass: 'status-normal',
    color: '#2ecc71',
    icon: Tools
  },
  {
    label: '优秀设备数',
    value: '12',
    status: '优秀率66.7%',
    statusClass: 'status-excellent',
    color: '#3498db',
    icon: DataLine
  },
  {
    label: '需改进设备数',
    value: '6',
    status: '需关注',
    statusClass: 'status-warning',
    color: '#e67e22',
    icon: Warning
  }
])

const crushingData = ref([
  {
    deviceName: '破碎机A',
    crushingEfficiency: 85.6,
    fineGrainIncrement: 12.3,
    evaluation: '优秀',
    remark: '破碎效率良好，细粒增量在合理范围内，设备运行稳定。'
  },
  {
    deviceName: '破碎机B',
    crushingEfficiency: 78.2,
    fineGrainIncrement: 15.8,
    evaluation: '良好',
    remark: '破碎效率正常，细粒增量略高，建议关注设备磨损情况。'
  },
  {
    deviceName: '破碎机C',
    crushingEfficiency: 72.5,
    fineGrainIncrement: 18.5,
    evaluation: '需改进',
    remark: '破碎效率偏低，细粒增量偏高，建议检查设备参数设置和磨损情况。'
  }
])

const screeningData = ref([
  {
    deviceName: '分级筛A',
    deviceType: '分级筛',
    screeningEfficiency: 88.5,
    gradingSize: 13.0,
    underLimitRate: 5.2,
    overLimitRate: 3.8,
    evaluation: '优秀',
    remark: '筛分效率高，分级粒度准确，限下率和限上率均在标准范围内。'
  },
  {
    deviceName: '脱泥筛A',
    deviceType: '脱泥筛',
    screeningEfficiency: 82.3,
    gradingSize: 0.5,
    underLimitRate: 6.5,
    overLimitRate: 4.2,
    evaluation: '良好',
    remark: '筛分效率正常，分级粒度符合要求，限下率略高，建议优化筛网参数。'
  },
  {
    deviceName: '脱水筛A',
    deviceType: '脱水筛',
    screeningEfficiency: 75.8,
    gradingSize: 1.0,
    underLimitRate: 8.5,
    overLimitRate: 6.2,
    evaluation: '需改进',
    remark: '筛分效率偏低，限下率和限上率均偏高，建议检查筛网磨损和运行参数。'
  },
  {
    deviceName: '脱介筛A',
    deviceType: '脱介筛',
    screeningEfficiency: 90.2,
    gradingSize: 0.3,
    underLimitRate: 4.5,
    overLimitRate: 2.8,
    evaluation: '优秀',
    remark: '筛分效率优秀，分级粒度准确，各项指标均在优秀范围内。'
  },
  {
    deviceName: '高频筛A',
    deviceType: '高频筛',
    screeningEfficiency: 86.5,
    gradingSize: 0.2,
    underLimitRate: 5.8,
    overLimitRate: 3.5,
    evaluation: '良好',
    remark: '筛分效率良好，运行稳定，各项指标正常。'
  },
  {
    deviceName: '弧形筛A',
    deviceType: '弧形筛',
    screeningEfficiency: 79.5,
    gradingSize: 0.5,
    underLimitRate: 7.2,
    overLimitRate: 5.5,
    evaluation: '良好',
    remark: '筛分效率正常，限下率略高，建议定期检查筛面磨损情况。'
  },
  {
    deviceName: '滚轴筛A',
    deviceType: '滚轴筛',
    screeningEfficiency: 73.2,
    gradingSize: 25.0,
    underLimitRate: 9.5,
    overLimitRate: 7.8,
    evaluation: '需改进',
    remark: '筛分效率偏低，限下率和限上率均偏高，建议检查滚轴间距和运行速度。'
  }
])

function getEfficiencyClass(value) {
  if (value >= 85) return 'efficiency-excellent'
  if (value >= 75) return 'efficiency-good'
  return 'efficiency-poor'
}

function getIncrementClass(value) {
  if (value <= 12) return 'increment-excellent'
  if (value <= 16) return 'increment-good'
  return 'increment-poor'
}

function getLimitRateClass(value) {
  if (value <= 5) return 'limit-excellent'
  if (value <= 7) return 'limit-good'
  return 'limit-poor'
}

function getEvaluationType(evaluation) {
  if (evaluation === '优秀') return 'success'
  if (evaluation === '良好') return 'info'
  return 'warning'
}

function handleCrushingTabChange(tab) {
  if (tab === 'trend') {
    nextTick(() => {
      initCrushingTrendChart()
    })
  }
}

function handleScreeningTabChange(tab) {
  if (tab === 'trend') {
    nextTick(() => {
      initScreeningTrendChart()
    })
  }
}

function viewCrushingDetail(row) {
  currentDetail.value = { ...row, deviceType: '破碎设备' }
  detailTitle.value = `${row.deviceName} - 详细评价`
  detailDialogVisible.value = true
  nextTick(() => {
    initDetailChart('crushing')
  })
}

function viewScreeningDetail(row) {
  currentDetail.value = row
  detailTitle.value = `${row.deviceName} - 详细评价`
  detailDialogVisible.value = true
  nextTick(() => {
    initDetailChart('screening')
  })
}

function initCrushingTrendChart() {
  if (!crushingTrendChart.value) return
  const chart = echarts.init(crushingTrendChart.value)
  const months = ['2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11']
  chart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['破碎效率', '细粒增量'], top: 0, textStyle: { fontSize: 12 } },
    grid: { left: '8%', right: '6%', bottom: '8%', top: '15%', containLabel: true },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: '破碎效率(%)', position: 'left', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
      { type: 'value', name: '细粒增量(%)', position: 'right', axisLabel: { fontSize: 11 } }
    ],
    series: [
      {
        name: '破碎效率',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: [82.5, 84.2, 83.8, 85.1, 84.6, 85.6],
        itemStyle: { color: '#2d5a87' },
        lineStyle: { width: 2 }
      },
      {
        name: '细粒增量',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        yAxisIndex: 1,
        data: [13.5, 12.8, 13.2, 12.5, 12.9, 12.3],
        itemStyle: { color: '#16a34a' },
        lineStyle: { width: 2 }
      }
    ]
  })
}

function initScreeningTrendChart() {
  if (!screeningTrendChart.value) return
  const chart = echarts.init(screeningTrendChart.value)
  const months = ['2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11']
  chart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['筛分效率', '限下率', '限上率'], top: 0, textStyle: { fontSize: 12 } },
    grid: { left: '8%', right: '6%', bottom: '8%', top: '15%', containLabel: true },
    xAxis: { type: 'category', data: months, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', name: '百分比(%)', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
    series: [
      {
        name: '筛分效率',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: [85.2, 86.5, 87.1, 86.8, 87.5, 88.5],
        itemStyle: { color: '#2d5a87' },
        lineStyle: { width: 2 }
      },
      {
        name: '限下率',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: [5.8, 5.5, 5.3, 5.4, 5.1, 5.2],
        itemStyle: { color: '#e67e22' },
        lineStyle: { width: 2 }
      },
      {
        name: '限上率',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: [4.2, 4.0, 3.9, 4.1, 3.7, 3.8],
        itemStyle: { color: '#16a34a' },
        lineStyle: { width: 2 }
      }
    ]
  })
}

function initDetailChart(type) {
  if (!detailChart.value) return
  const chart = echarts.init(detailChart.value)
  
  if (type === 'crushing') {
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['破碎效率', '细粒增量'], top: 0 },
      grid: { left: '10%', right: '6%', bottom: '8%', top: '15%', containLabel: true },
      xAxis: { type: 'category', data: ['2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11'] },
      yAxis: [
        { type: 'value', name: '破碎效率(%)', position: 'left' },
        { type: 'value', name: '细粒增量(%)', position: 'right' }
      ],
      series: [
        {
          name: '破碎效率',
          type: 'bar',
          data: [82.5, 84.2, 83.8, 85.1, 84.6, 85.6],
          itemStyle: { color: '#2d5a87', borderRadius: [4, 4, 0, 0] }
        },
        {
          name: '细粒增量',
          type: 'line',
          yAxisIndex: 1,
          data: [13.5, 12.8, 13.2, 12.5, 12.9, 12.3],
          itemStyle: { color: '#16a34a' },
          lineStyle: { width: 2 }
        }
      ]
    })
  } else {
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['筛分效率', '限下率', '限上率'], top: 0 },
      grid: { left: '10%', right: '6%', bottom: '8%', top: '15%', containLabel: true },
      xAxis: { type: 'category', data: ['2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11'] },
      yAxis: { type: 'value', name: '百分比(%)' },
      series: [
        {
          name: '筛分效率',
          type: 'bar',
          data: [85.2, 86.5, 87.1, 86.8, 87.5, 88.5],
          itemStyle: { color: '#2d5a87', borderRadius: [4, 4, 0, 0] }
        },
        {
          name: '限下率',
          type: 'line',
          data: [5.8, 5.5, 5.3, 5.4, 5.1, 5.2],
          itemStyle: { color: '#e67e22' },
          lineStyle: { width: 2 }
        },
        {
          name: '限上率',
          type: 'line',
          data: [4.2, 4.0, 3.9, 4.1, 3.7, 3.8],
          itemStyle: { color: '#16a34a' },
          lineStyle: { width: 2 }
        }
      ]
    })
  }
}

onMounted(() => {
  // 图表初始化在tab切换时进行
})
</script>

<style scoped>
.process-effect-page {
  min-height: 400px;
  padding: 0;
}

/* 筛选栏 */
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e2e8f0;
  flex-wrap: wrap;
}
.toolbar-date,
.toolbar-select {
  width: 160px;
}
.toolbar-date :deep(.el-input__wrapper),
.toolbar-select :deep(.el-input__wrapper) {
  border-radius: 8px;
}

/* 概览卡片 */
.overview-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}
.overview-card {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  border-left: 4px solid var(--accent, #64748b);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  gap: 16px;
  transition: box-shadow 0.2s, transform 0.2s;
}
.overview-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}
.overview-icon {
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--accent, #64748b) 0%, rgba(0, 0, 0, 0.1) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.overview-content {
  flex: 1;
  min-width: 0;
}
.overview-label {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 8px;
}
.overview-value {
  font-size: 28px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.2;
  margin-bottom: 6px;
}
.overview-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 6px;
  display: inline-block;
}
.overview-status.status-normal {
  background: #f0fdf4;
  color: #16a34a;
}
.overview-status.status-excellent {
  background: #eff6ff;
  color: #2563eb;
}
.overview-status.status-warning {
  background: #fff7ed;
  color: #ea580c;
}

/* 面板 */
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
  margin-bottom: 8px;
}
.panel-desc {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 20px 0;
  line-height: 1.5;
}

/* 评价标签页 */
.evaluation-tabs {
  margin-top: 20px;
}
.evaluation-tabs :deep(.el-tabs__header) {
  margin-bottom: 20px;
}
.evaluation-tabs :deep(.el-tabs__item) {
  font-size: 14px;
}
.evaluation-tabs :deep(.el-tabs__item.is-active) {
  font-weight: 600;
  color: #1e3a5f;
}
.evaluation-tabs :deep(.el-tabs__active-bar) {
  background: linear-gradient(90deg, #2d5a87, #3d7ab5);
}

/* 表格 */
.process-effect-page :deep(.el-table) {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
.process-effect-page :deep(.el-table th.el-table__cell),
.process-effect-page :deep(.el-table td.el-table__cell) {
  padding: 12px 0;
}

/* 效率等级样式 */
.efficiency-excellent { color: #16a34a; font-weight: 600; }
.efficiency-good { color: #d97706; font-weight: 600; }
.efficiency-poor { color: #dc2626; font-weight: 600; }

.increment-excellent { color: #16a34a; font-weight: 600; }
.increment-good { color: #d97706; font-weight: 600; }
.increment-poor { color: #dc2626; font-weight: 600; }

.limit-excellent { color: #16a34a; font-weight: 600; }
.limit-good { color: #d97706; font-weight: 600; }
.limit-poor { color: #dc2626; font-weight: 600; }

/* 图表 */
.chart-dom {
  height: 400px;
  width: 100%;
}

/* 详情对话框 */
.detail-content {
  padding: 0;
}
.detail-section {
  margin-bottom: 24px;
}
.detail-section:last-child {
  margin-bottom: 0;
}
.detail-section-title {
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
  margin: 0 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid #f1f5f9;
}
.detail-chart {
  height: 300px;
  width: 100%;
}
.detail-remark {
  font-size: 14px;
  color: #475569;
  line-height: 1.6;
  margin: 0;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
}

@media (max-width: 1200px) {
  .overview-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 768px) {
  .toolbar {
    flex-wrap: wrap;
  }
  .toolbar-date,
  .toolbar-select {
    width: 100%;
  }
  .overview-grid {
    grid-template-columns: 1fr;
  }
  .overview-card {
    flex-direction: column;
    text-align: center;
  }
}
</style>
