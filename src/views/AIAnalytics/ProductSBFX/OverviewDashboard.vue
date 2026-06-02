<template>
  <div class="overview-dashboard">
    <!-- 核心KPI指标卡 -->
    <div class="kpi-grid">
      <div
        v-for="item in kpiList"
        :key="item.label"
        class="kpi-card"
        :style="{ '--accent': item.color }"
      >
        <div class="kpi-icon">
          <el-icon :size="32"><component :is="item.icon" /></el-icon>
        </div>
        <div class="kpi-content">
          <div class="kpi-value">{{ item.value }}</div>
          <div class="kpi-label">{{ item.label }}</div>
          <div v-if="item.trend" class="kpi-trend" :class="item.trend > 0 ? 'up' : 'down'">
            {{ item.trend > 0 ? '↑' : '↓' }} {{ Math.abs(item.trend) }}%
          </div>
        </div>
      </div>
    </div>

    <!-- 实时状态与预警 -->
    <div class="status-row">
      <div class="panel running-panel">
        <div class="panel-title">
          <el-icon><Trophy /></el-icon>
          当前运行设备TOP榜
        </div>
        <el-table :data="runningTopList" stripe size="small" class="spaced-table">
          <el-table-column type="index" label="排名" width="60" />
          <el-table-column prop="name" label="设备名称" min-width="150" />
          <el-table-column prop="runtime" label="运行时长" width="120">
            <template #default="{ row }">
              {{ formatDuration(row.runtime) }}
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="80">
            <template #default>
              <el-tag type="success" size="small">运行中</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="panel downtime-panel">
        <div class="panel-title">
          <el-icon><Warning /></el-icon>
          当前停机设备列表
        </div>
        <div class="downtime-scroll">
          <div
            v-for="item in downtimeList"
            :key="item.id"
            class="downtime-item"
          >
            <div class="downtime-name">{{ item.name }}</div>
            <div class="downtime-time">已停机：{{ formatDuration(item.duration) }}</div>
            <el-tag :type="item.type === '故障' ? 'danger' : 'warning'" size="small">
              {{ item.type }}
            </el-tag>
          </div>
        </div>
      </div>
    </div>

    <!-- 关键趋势快览 -->
    <div class="trend-row">
      <div class="panel trend-panel">
        <div class="panel-title">月度运行/停机趋势图</div>
        <div class="panel-toolbar">
          <el-radio-group v-model="trendPeriod" size="small">
            <el-radio-button label="6month">近6月</el-radio-button>
            <el-radio-button label="12month">近12月</el-radio-button>
          </el-radio-group>
        </div>
        <div ref="trendChartRef" class="chart-dom"></div>
      </div>
      <div class="panel today-panel">
        <div class="panel-title">本日运行概况</div>
        <div class="today-stats">
          <div class="stat-item">
            <div class="stat-value">{{ todayStats.running }}</div>
            <div class="stat-label">开机设备数</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ todayStats.downtime }}</div>
            <div class="stat-label">停机设备数</div>
          </div>
        </div>
        <div class="today-chart-wrap">
          <div ref="todayChartRef" class="chart-dom-small"></div>
        </div>
        <div class="today-ratio">
          <div class="ratio-item">
            <span class="ratio-label">计划内停机：</span>
            <span class="ratio-value">{{ todayStats.plannedRatio }}%</span>
          </div>
          <div class="ratio-item">
            <span class="ratio-label">计划外停机：</span>
            <span class="ratio-value danger">{{ todayStats.unplannedRatio }}%</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import {
  Monitor,
  Timer,
  Clock,
  WarningFilled,
  Trophy,
  Warning
} from '@element-plus/icons-vue'

const props = defineProps({
  tabVisible: { type: Boolean, default: true }
})

const kpiList = ref([
  {
    label: '综合设备利用率',
    value: '87.5%',
    color: '#3498db',
    icon: 'Monitor',
    trend: 2.3
  },
  {
    label: '平均无故障运行时间',
    value: '156.8h',
    color: '#2ecc71',
    icon: 'Timer',
    trend: 5.1
  },
  {
    label: '月度停机总时长',
    value: '342.5h',
    color: '#e67e22',
    icon: 'Clock',
    trend: -8.2
  },
  {
    label: '非计划停机率',
    value: '12.5%',
    color: '#e74c3c',
    icon: 'WarningFilled',
    trend: -3.4
  }
])

const runningTopList = ref([
  { name: '主洗泵-301', runtime: 720 },
  { name: '离心机-205', runtime: 680 },
  { name: '振动筛-108', runtime: 650 },
  { name: '破碎机-402', runtime: 620 },
  { name: '压滤机-501', runtime: 580 }
])

const downtimeList = ref([
  { id: 1, name: '给煤机-201', duration: 120, type: '故障' },
  { id: 2, name: '输送带-305', duration: 45, type: '计划' },
  { id: 3, name: '脱水机-208', duration: 30, type: '故障' },
  { id: 4, name: '筛分机-110', duration: 15, type: '计划' }
])

const trendPeriod = ref('6month')
const trendChartRef = ref(null)
const todayChartRef = ref(null)
let trendChart = null
let todayChart = null

const todayStats = ref({
  running: 28,
  downtime: 4,
  plannedRatio: 65,
  unplannedRatio: 35
})

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0) {
    return `${hours}小时${mins}分钟`
  }
  return `${mins}分钟`
}

function initTrendChart() {
  if (!trendChartRef.value) return
  trendChart = echarts.init(trendChartRef.value)
  const months = trendPeriod.value === '6month'
    ? ['8月', '9月', '10月', '11月', '12月', '1月']
    : ['2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月']
  const runningData = trendPeriod.value === '6month'
    ? [680, 720, 690, 750, 740, 780]
    : [650, 680, 700, 720, 710, 730, 680, 720, 690, 750, 740, 780]
  const downtimeData = trendPeriod.value === '6month'
    ? [45, 38, 42, 35, 32, 28]
    : [52, 48, 45, 42, 40, 38, 45, 38, 42, 35, 32, 28]

  trendChart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' }
    },
    legend: {
      data: ['运行时间', '停机时间'],
      top: 10
    },
    grid: {
      left: '12%',
      right: '8%',
      top: '20%',
      bottom: '15%'
    },
    xAxis: {
      type: 'category',
      data: months
    },
    yAxis: [
      {
        type: 'value',
        name: '运行时间(h)',
        position: 'left'
      },
      {
        type: 'value',
        name: '停机时间(h)',
        position: 'right'
      }
    ],
    series: [
      {
        name: '运行时间',
        type: 'line',
        data: runningData,
        smooth: true,
        itemStyle: { color: '#3498db' },
        areaStyle: { color: 'rgba(52, 152, 219, 0.1)' }
      },
      {
        name: '停机时间',
        type: 'line',
        yAxisIndex: 1,
        data: downtimeData,
        smooth: true,
        itemStyle: { color: '#e74c3c' },
        areaStyle: { color: 'rgba(231, 76, 60, 0.1)' }
      }
    ]
  })
}

function initTodayChart() {
  if (!todayChartRef.value) return
  todayChart = echarts.init(todayChartRef.value)
  todayChart.setOption({
    tooltip: {
      trigger: 'item'
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false
        },
        data: [
          { value: todayStats.value.plannedRatio, name: '计划内', itemStyle: { color: '#95a5a6' } },
          { value: todayStats.value.unplannedRatio, name: '计划外', itemStyle: { color: '#e74c3c' } }
        ]
      }
    ]
  })
}

onMounted(() => {
  if (props.tabVisible) {
    nextTick(() => {
      setTimeout(() => {
        initTrendChart()
        initTodayChart()
      }, 300)
    })
  }
})

watch(() => props.tabVisible, (val) => {
  if (val) {
    nextTick(() => {
      setTimeout(() => {
        initTrendChart()
        initTodayChart()
      }, 300)
    })
  }
})

watch(trendPeriod, () => {
  if (trendChart) {
    initTrendChart()
  }
})

watch(() => [todayStats.value.plannedRatio, todayStats.value.unplannedRatio], () => {
  if (todayChart) {
    initTodayChart()
  }
})
</script>

<style scoped>
.overview-dashboard {
  padding: 0;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.kpi-card {
  background: linear-gradient(135deg, #fff 0%, #f8fafc 100%);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-left: 4px solid var(--accent);
  transition: transform 0.2s, box-shadow 0.2s;
}

.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.kpi-icon {
  color: var(--accent);
  flex-shrink: 0;
}

.kpi-content {
  flex: 1;
}

.kpi-value {
  font-size: 24px;
  font-weight: 600;
  color: #1e3a5f;
  margin-bottom: 4px;
}

.kpi-label {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 4px;
}

.kpi-trend {
  font-size: 12px;
  font-weight: 500;
}

.kpi-trend.up {
  color: #2ecc71;
}

.kpi-trend.down {
  color: #e74c3c;
}

.status-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 24px;
}

.panel {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
  color: #1e3a5f;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-toolbar {
  margin-bottom: 12px;
}

.chart-dom {
  height: 320px;
}

.chart-dom-small {
  height: 200px;
}

.downtime-scroll {
  max-height: 320px;
  overflow-y: auto;
}

.downtime-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  margin-bottom: 8px;
  background: #f8fafc;
  border-radius: 8px;
  border-left: 3px solid #e74c3c;
}

.downtime-name {
  font-weight: 500;
  color: #1e3a5f;
  flex: 1;
}

.downtime-time {
  font-size: 12px;
  color: #64748b;
  margin: 0 12px;
}

.trend-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
}

.today-stats {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
}

.stat-item {
  flex: 1;
  text-align: center;
  padding: 16px;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  border-radius: 10px;
}

.stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #1e3a5f;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: #64748b;
}

.today-chart-wrap {
  margin-bottom: 16px;
}

.today-ratio {
  display: flex;
  justify-content: space-around;
  padding-top: 16px;
  border-top: 1px solid #e2e8f0;
}

.ratio-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.ratio-label {
  font-size: 12px;
  color: #64748b;
}

.ratio-value {
  font-size: 18px;
  font-weight: 600;
  color: #1e3a5f;
}

.ratio-value.danger {
  color: #e74c3c;
}

.spaced-table :deep(.el-table__body td),
.spaced-table :deep(.el-table__header th) {
  padding: 12px 16px;
}
</style>
