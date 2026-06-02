<template>
  <div class="runtime-statistics-page">
    <!-- 查询条件 -->
    <div class="toolbar">
      <el-select v-model="filters.equipment" placeholder="选择设备" clearable filterable style="width: 200px">
        <el-option
          v-for="item in equipmentList"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      <el-date-picker
        v-model="filters.dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        value-format="YYYY-MM-DD"
        style="width: 280px"
      />
      <el-radio-group v-model="filters.reportType" size="small">
        <el-radio-button label="day">日报表</el-radio-button>
        <el-radio-button label="month">月报表</el-radio-button>
        <el-radio-button label="year">年报表</el-radio-button>
      </el-radio-group>
      <el-button type="primary" @click="handleSearch">查询</el-button>
      <el-button @click="handleReset">重置</el-button>
      <el-button type="success" @click="handleExport">导出</el-button>
    </div>

    <!-- 运行时间趋势展示 -->
    <div class="panel trend-panel">
      <div class="panel-title">运行时间趋势展示</div>
      <div class="panel-toolbar">
        <el-checkbox-group v-model="selectedEquipments" size="small">
          <el-checkbox
            v-for="item in equipmentList"
            :key="item.value"
            :label="item.value"
          >
            {{ item.label }}
          </el-checkbox>
        </el-checkbox-group>
      </div>
      <div ref="trendChartRef" class="chart-dom-large"></div>
    </div>

    <!-- 关键指标看板 -->
    <div class="kpi-row">
      <div
        v-for="item in keyMetrics"
        :key="item.label"
        class="kpi-card"
      >
        <div class="kpi-label">{{ item.label }}</div>
        <div class="kpi-value">{{ item.value }}</div>
        <div v-if="item.subLabel" class="kpi-sub">{{ item.subLabel }}</div>
      </div>
    </div>

    <!-- 分级运行时间统计报表 -->
    <div class="panel report-panel">
      <div class="panel-title">
        {{ reportTypeText }}运行时间统计报表
        <el-tag v-if="filters.reportType === 'year'" type="info" size="small" style="margin-left: 12px">
          支持同比分析
        </el-tag>
      </div>
      <el-table
        :data="reportData"
        stripe
        class="spaced-table"
        style="width: 100%"
        :summary-method="getSummaries"
        show-summary
      >
        <el-table-column
          v-if="filters.reportType === 'day'"
          prop="date"
          label="日期"
          width="120"
        />
        <el-table-column
          v-if="filters.reportType === 'month'"
          prop="date"
          label="日期"
          width="120"
        />
        <el-table-column
          v-if="filters.reportType === 'year'"
          prop="month"
          label="月份"
          width="120"
        />
        <el-table-column prop="equipment" label="设备名称" min-width="150" />
        <el-table-column prop="runtime" label="运行时间(h)" width="130">
          <template #default="{ row }">
            {{ row.runtime.toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="downtime" label="停机时间(h)" width="130">
          <template #default="{ row }">
            {{ row.downtime.toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="plannedTime" label="计划时间(h)" width="130">
          <template #default="{ row }">
            {{ row.plannedTime.toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="utilization" label="设备利用率(%)" width="130">
          <template #default="{ row }">
            <el-tag :type="getUtilizationType(row.utilization)" size="small">
              {{ row.utilization.toFixed(2) }}%
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          v-if="filters.reportType === 'year'"
          prop="lastYearUtilization"
          label="去年同期利用率(%)"
          width="150"
        >
          <template #default="{ row }">
            <span :class="{ 'compare-up': row.utilization > row.lastYearUtilization, 'compare-down': row.utilization < row.lastYearUtilization }">
              {{ row.lastYearUtilization.toFixed(2) }}%
            </span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 历史最长无故障连续运行时间 -->
    <div class="panel record-panel">
      <div class="panel-title">历史最长无故障连续运行时间</div>
      <el-table :data="maxRuntimeRecords" stripe class="spaced-table">
        <el-table-column type="index" label="排名" width="60" />
        <el-table-column prop="equipment" label="设备名称" min-width="150" />
        <el-table-column prop="maxRuntime" label="最长无故障运行时间(h)" width="180">
          <template #default="{ row }">
            <el-tag type="success" size="large">{{ row.maxRuntime.toFixed(2) }}h</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="startDate" label="开始时间" width="180" />
        <el-table-column prop="endDate" label="结束时间" width="180" />
        <el-table-column prop="duration" label="持续天数" width="120">
          <template #default="{ row }">
            {{ row.duration }}天
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

const filters = ref({
  equipment: '',
  dateRange: [],
  reportType: 'day'
})

const selectedEquipments = ref(['EQ-001', 'EQ-002'])

const equipmentList = ref([
  { label: '主洗泵-301', value: 'EQ-001' },
  { label: '离心机-205', value: 'EQ-002' },
  { label: '振动筛-108', value: 'EQ-003' },
  { label: '破碎机-402', value: 'EQ-004' },
  { label: '压滤机-501', value: 'EQ-005' }
])

const trendChartRef = ref(null)
let trendChart = null

const keyMetrics = ref([
  {
    label: '设备利用率',
    value: '87.5%',
    subLabel: '运行时间/计划时间'
  },
  {
    label: '历史最长无故障连续运行时间',
    value: '720h',
    subLabel: '主洗泵-301'
  },
  {
    label: '平均无故障运行时间',
    value: '156.8h',
    subLabel: '统计周期内平均值'
  }
])

const reportData = ref([])
const maxRuntimeRecords = ref([
  {
    equipment: '主洗泵-301',
    maxRuntime: 720,
    startDate: '2015-12-01 08:00:00',
    endDate: '2015-12-31 08:00:00',
    duration: 30
  },
  {
    equipment: '离心机-205',
    maxRuntime: 680,
    startDate: '2015-11-15 10:00:00',
    endDate: '2015-12-15 10:00:00',
    duration: 30
  },
  {
    equipment: '振动筛-108',
    maxRuntime: 650,
    startDate: '2015-12-10 06:00:00',
    endDate: '2016-01-10 06:00:00',
    duration: 31
  }
])

const reportTypeText = computed(() => {
  const map = {
    day: '日',
    month: '月',
    year: '年'
  }
  return map[filters.value.reportType]
})

function getUtilizationType(utilization) {
  if (utilization >= 90) return 'success'
  if (utilization >= 75) return 'warning'
  return 'danger'
}

function getSummaries(param) {
  const { columns, data } = param
  const sums = []
  columns.forEach((column, index) => {
    if (index === 0) {
      sums[index] = '合计'
      return
    }
    if (['runtime', 'downtime', 'plannedTime'].includes(column.property)) {
      const values = data.map(item => Number(item[column.property]))
      if (!values.every(value => isNaN(value))) {
        sums[index] = values.reduce((prev, curr) => {
          const value = Number(curr)
          if (!isNaN(value)) {
            return prev + curr
          } else {
            return prev
          }
        }, 0).toFixed(2)
      } else {
        sums[index] = '-'
      }
    } else if (column.property === 'utilization') {
      const runtimeSum = data.reduce((sum, item) => sum + item.runtime, 0)
      const plannedSum = data.reduce((sum, item) => sum + item.plannedTime, 0)
      sums[index] = plannedSum > 0 ? ((runtimeSum / plannedSum) * 100).toFixed(2) + '%' : '-'
    } else {
      sums[index] = '-'
    }
  })
  return sums
}

function handleSearch() {
  ElMessage.warning('权限不足')
  loadReportData()
}

function handleReset() {
  filters.value = {
    equipment: '',
    dateRange: [],
    reportType: 'day'
  }
  handleSearch()
}

function handleExport() {
  ElMessage.warning('权限不足')
}

function loadReportData() {
  if (filters.value.reportType === 'day') {
    reportData.value = [
      {
        date: '2016-01-15',
        equipment: '主洗泵-301',
        runtime: 20.5,
        downtime: 3.5,
        plannedTime: 24,
        utilization: 85.42
      },
      {
        date: '2016-01-15',
        equipment: '离心机-205',
        runtime: 18.2,
        downtime: 5.8,
        plannedTime: 24,
        utilization: 75.83
      }
    ]
  } else if (filters.value.reportType === 'month') {
    reportData.value = [
      {
        date: '2016-01-01',
        equipment: '主洗泵-301',
        runtime: 620.5,
        downtime: 123.5,
        plannedTime: 744,
        utilization: 83.40
      },
      {
        date: '2016-01-01',
        equipment: '离心机-205',
        runtime: 580.2,
        downtime: 163.8,
        plannedTime: 744,
        utilization: 77.98
      }
    ]
  } else {
    reportData.value = [
      {
        month: '1月',
        equipment: '主洗泵-301',
        runtime: 620.5,
        downtime: 123.5,
        plannedTime: 744,
        utilization: 83.40,
        lastYearUtilization: 80.50
      },
      {
        month: '2月',
        equipment: '主洗泵-301',
        runtime: 580.2,
        downtime: 163.8,
        plannedTime: 696,
        utilization: 83.36,
        lastYearUtilization: 82.10
      }
    ]
  }
}

function initTrendChart() {
  if (!trendChartRef.value) return
  trendChart = echarts.init(trendChartRef.value)

  const dates = []
  for (let i = 29; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    dates.push(date.toISOString().split('T')[0].substring(5))
  }

  const series = selectedEquipments.value.map((eqId, index) => {
    const equipment = equipmentList.value.find(e => e.value === eqId)
    const data = dates.map(() => Math.random() * 20 + 15)
    return {
      name: equipment?.label || eqId,
      type: 'line',
      data: data,
      smooth: true,
      itemStyle: {
        color: ['#3498db', '#2ecc71', '#e67e22', '#e74c3c', '#9b59b6'][index % 5]
      }
    }
  })

  trendChart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' }
    },
    legend: {
      data: series.map(s => s.name),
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
      data: dates,
      boundaryGap: false
    },
    yAxis: {
      type: 'value',
      name: '运行时间(h)'
    },
    series: series
  })
}

onMounted(() => {
  loadReportData()
  nextTick(() => {
    setTimeout(() => {
      initTrendChart()
    }, 300)
  })
})

watch(() => filters.value.reportType, () => {
  loadReportData()
})

watch(
  selectedEquipments,
  () => {
    if (selectedEquipments.value.length > 0) {
      nextTick(() => initTrendChart())
    }
  },
  { deep: true }
)
</script>

<style scoped>
.runtime-statistics-page {
  padding: 0;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 24px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  align-items: center;
}

.panel {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  margin-bottom: 24px;
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
  color: #1e3a5f;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
}

.panel-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
}

.chart-dom-large {
  height: 400px;
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.kpi-card {
  background: linear-gradient(135deg, #fff 0%, #f8fafc 100%);
  border-radius: 12px;
  padding: 24px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-top: 4px solid #2d5a87;
}

.kpi-label {
  font-size: 14px;
  color: #64748b;
  margin-bottom: 12px;
}

.kpi-value {
  font-size: 32px;
  font-weight: 600;
  color: #1e3a5f;
  margin-bottom: 8px;
}

.kpi-sub {
  font-size: 12px;
  color: #94a3b8;
}

.spaced-table {
  margin-top: 16px;
}

.spaced-table :deep(.el-table__body td),
.spaced-table :deep(.el-table__header th) {
  padding: 12px 16px;
}

.compare-up {
  color: #2ecc71;
  font-weight: 600;
}

.compare-down {
  color: #e74c3c;
  font-weight: 600;
}
</style>
