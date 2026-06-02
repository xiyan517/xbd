<template>
  <div class="dewatering-effect">
    <template v-if="currentView === 'list'">
      <div class="toolbar">
        <el-button type="primary" :icon="Plus" @click="handleAdd">添加</el-button>
      </div>
      <el-table
        :data="tableData"
        v-loading="loading"
        :header-cell-style="{ background: '#f8fafc', color: '#0f172a', fontWeight: '600', fontSize: '13px' }"
        class="eval-table"
        border
        style="width: 100%"
      >
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="modelSpec" label="型号规格" min-width="100" align="center" show-overflow-tooltip />
        <el-table-column prop="purpose" label="用途" min-width="140" align="center" show-overflow-tooltip />
        <el-table-column prop="capacity" label="处理能力(t/台·时)" min-width="130" align="center" />
        <el-table-column label="浓度及灰分" align="center" min-width="360">
          <el-table-column label="筛下水(油液)" align="center">
            <el-table-column prop="underflowAsh" label="灰分/%" min-width="90" align="center" />
            <el-table-column prop="underflowConcentration" label="浓度b/%" min-width="90" align="center" />
          </el-table-column>
          <el-table-column label="脱水产品" align="center">
            <el-table-column prop="productAsh" label="灰分/%" min-width="90" align="center" />
            <el-table-column prop="productConcentration" label="浓度c/%" min-width="90" align="center" />
          </el-table-column>
        </el-table-column>
        <el-table-column prop="dewateringEfficiency" label="脱水效率ηt/%" min-width="120" align="center" />
        <el-table-column prop="productMoisture" label="产品水分Mt/%" min-width="115" align="center" />
        <el-table-column label="操作" width="280" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="default" :icon="View" class="btn-view-report" @click="handleView(row)">查看报告</el-button>
            <el-button type="primary" size="small" link @click="handleEdit(row)">修改</el-button>
            <el-button type="danger" size="small" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchList"
          @current-change="fetchList"
        />
      </div>
    </template>
    <template v-else>
      <div class="detail-toolbar">
        <el-button text :icon="ArrowLeft" @click="currentView = 'list'">&lt; 返回</el-button>
      </div>
      <div class="report-card" v-if="currentRow">
        <h3 class="report-title">脱水效果评定报告表</h3>
        <div class="form-section">
          <div class="section-title">报告信息</div>
          <el-descriptions :column="3" border size="default">
            <el-descriptions-item label="型号规格">{{ currentRow.modelSpec }}</el-descriptions-item>
            <el-descriptions-item label="用途">{{ currentRow.purpose }}</el-descriptions-item>
            <el-descriptions-item label="处理能力(t/台·时)">{{ currentRow.capacity }}</el-descriptions-item>
            <el-descriptions-item label="筛下水灰分(%)">{{ currentRow.underflowAsh }}</el-descriptions-item>
            <el-descriptions-item label="筛下水浓度b(%)">{{ currentRow.underflowConcentration }}</el-descriptions-item>
            <el-descriptions-item label="脱水产品灰分(%)">{{ currentRow.productAsh }}</el-descriptions-item>
            <el-descriptions-item label="脱水产品浓度c(%)">{{ currentRow.productConcentration }}</el-descriptions-item>
            <el-descriptions-item label="脱水效率ηt(%)">{{ currentRow.dewateringEfficiency }}</el-descriptions-item>
            <el-descriptions-item label="产品水分Mt(%)">{{ currentRow.productMoisture }}</el-descriptions-item>
          </el-descriptions>
        </div>
        <div class="chart-section">
          <h4 class="chart-title">脱水效果指标对比（基于列表数据）</h4>
          <div ref="barChartRef" class="chart-container"></div>
        </div>
        <div class="chart-section">
          <h4 class="chart-title">脱水效率与产品水分趋势</h4>
          <div ref="lineChartRef" class="chart-container"></div>
        </div>

        <div class="report-actions">
          <el-button type="primary" @click="handlePrintReport">打印报告</el-button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, ArrowLeft, View } from '@element-plus/icons-vue'
import * as echarts from 'echarts'

const currentView = ref('list')
const currentRow = ref(null)
const loading = ref(false)
const barChartRef = ref(null)
const lineChartRef = ref(null)
const tableData = ref([])
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

function fetchList() {
  loading.value = true
  setTimeout(() => {
    tableData.value = [
      {
        id: 1,
        modelSpec: 'WL1400',
        purpose: '精煤离心脱水机',
        capacity: 300,
        underflowAsh: 88,
        underflowConcentration: 7.8,
        productAsh: 2,
        productConcentration: 9,
        dewateringEfficiency: 0.4475,
        productMoisture: 7
      },
      {
        id: 2,
        modelSpec: 'WI-1400',
        purpose: '精煤离心脱水机',
        capacity: 300,
        underflowAsh: 89,
        underflowConcentration: 8.02,
        productAsh: 2,
        productConcentration: 9.12,
        dewateringEfficiency: 0.3906,
        productMoisture: 7
      }
    ]
    pagination.total = 2
    loading.value = false
  }, 200)
}

function handleAdd() {
  ElMessage.warning('权限不够，无法上传报告')
}

function handleView(row) {
  currentRow.value = { ...row }
  currentView.value = 'detail'
  nextTick(() => {
    initBarChart()
    initLineChart()
  })
}

function handleEdit() {
  ElMessage.warning('没有权限')
}

function initBarChart() {
  if (!barChartRef.value || !currentRow.value) return
  const r = currentRow.value
  const chart = echarts.init(barChartRef.value)
  const labels = ['筛下水灰分', '筛下水浓度b', '脱水产品灰分', '脱水产品浓度c', '脱水效率ηt', '产品水分Mt']
  const values = [
    Number(r.underflowAsh) || 0,
    Number(r.underflowConcentration) || 0,
    Number(r.productAsh) || 0,
    Number(r.productConcentration) || 0,
    Number(r.dewateringEfficiency) * 100 || 0,
    Number(r.productMoisture) || 0
  ]
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '12%', right: '8%', top: '12%', bottom: '22%', containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { fontSize: 10, rotate: 20 }
    },
    yAxis: {
      type: 'value',
      name: '数值',
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { color: '#f1f5f9' } }
    },
    series: [
      {
        type: 'bar',
        data: values,
        itemStyle: {
          color: (params) => ['#2d5a87', '#3d7ab5', '#5b9bd5', '#7eb8e8', '#1e3a5f', '#64748b'][params.dataIndex]
        },
        barWidth: '55%'
      }
    ]
  })
}

function initLineChart() {
  if (!lineChartRef.value || !currentRow.value) return
  const baseEta = Number(currentRow.value.dewateringEfficiency) || 0.42
  const baseMt = Number(currentRow.value.productMoisture) || 7
  const months = ['1月', '2月', '3月', '4月', '5月', '6月']
  const etaData = months.map((_, i) => Number((baseEta * 100 + (i - 2.5) * 2 + Math.sin(i) * 1).toFixed(4)))
  const mtData = months.map((_, i) => Number((baseMt + (i - 2.5) * 0.1 + Math.cos(i) * 0.2).toFixed(2)))
  const chart = echarts.init(lineChartRef.value)
  chart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['脱水效率ηt(%)', '产品水分Mt(%)'], bottom: 0 },
    grid: { left: '12%', right: '8%', top: '15%', bottom: '20%', containLabel: true },
    xAxis: {
      type: 'category',
      data: months,
      name: '月份',
      axisLabel: { fontSize: 11 }
    },
    yAxis: [
      { type: 'value', name: '脱水效率ηt(%)', position: 'left', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
      { type: 'value', name: '产品水分Mt(%)', position: 'right', axisLabel: { fontSize: 11 } }
    ],
    series: [
      { type: 'line', name: '脱水效率ηt(%)', data: etaData, symbol: 'circle', symbolSize: 8, smooth: true, itemStyle: { color: '#2d5a87' }, lineStyle: { width: 2 } },
      { type: 'line', name: '产品水分Mt(%)', data: mtData, symbol: 'circle', symbolSize: 8, smooth: true, yAxisIndex: 1, itemStyle: { color: '#16a34a' }, lineStyle: { width: 2 } }
    ]
  })
}

function handleDelete() {
  ElMessage.warning('没有权限')
}

function handlePrintReport() {
  if (!currentRow.value) return
  
  // 在新窗口中渲染脱水报告，然后打印
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    ElMessage.error('浏览器拦截了打印窗口，请允许弹窗后重试')
    return
  }

  const doc = printWindow.document
  const title = '脱水效果评定报告表'
  const r = currentRow.value

  const html = `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      * { box-sizing: border-box; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Microsoft YaHei', sans-serif;
        font-size: 12px;
        color: #000;
        padding: 24px;
        margin: 0;
      }
      h1 {
        text-align: center;
        font-size: 18px;
        margin: 0 0 16px 0;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 12px;
      }
      th, td {
        border: 1px solid #000;
        padding: 4px 6px;
        word-break: break-all;
      }
      th {
        background: #f5f5f5;
        text-align: center;
        font-weight: bold;
      }
      td {
        text-align: center;
      }
    </style>
  </head>
  <body>
    <h1>${title}</h1>

    <table>
      <tr>
        <th>型号规格</th>
        <td>${r.modelSpec || ''}</td>
        <th>用途</th>
        <td>${r.purpose || ''}</td>
        <th>处理能力(t/台·时)</th>
        <td>${r.capacity ?? ''}</td>
      </tr>
      <tr>
        <th>筛下水灰分(%)</th>
        <td>${r.underflowAsh ?? ''}</td>
        <th>筛下水浓度b(%)</th>
        <td>${r.underflowConcentration ?? ''}</td>
        <th>脱水产品灰分(%)</th>
        <td>${r.productAsh ?? ''}</td>
      </tr>
      <tr>
        <th>脱水产品浓度c(%)</th>
        <td>${r.productConcentration ?? ''}</td>
        <th>脱水效率ηt(%)</th>
        <td>${r.dewateringEfficiency ?? ''}</td>
        <th>产品水分Mt(%)</th>
        <td>${r.productMoisture ?? ''}</td>
      </tr>
    </table>
  </body>
</html>
`

  doc.open()
  doc.write(html)
  doc.close()

  printWindow.onload = () => {
    printWindow.focus()
    printWindow.print()
    printWindow.close()
  }
}

watch(currentView, (val) => {
  if (val === 'detail' && currentRow.value) {
    nextTick(() => {
      initBarChart()
      initLineChart()
    })
  }
})

onMounted(() => fetchList())
</script>

<style scoped>
.dewatering-effect { padding: 0; }
.toolbar { margin-bottom: 16px; }
.eval-table { border-radius: 8px; overflow: hidden; }
.pagination-wrap { margin-top: 16px; display: flex; justify-content: flex-end; }
.detail-toolbar { margin-bottom: 16px; }
.report-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; }
.report-title { margin: 0 0 20px 0; font-size: 18px; font-weight: 600; color: #0f172a; text-align: center; }
.form-section { margin-bottom: 24px; }
.section-title { font-size: 14px; font-weight: 600; color: #1e3a5f; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
.chart-section { margin-bottom: 24px; }
.chart-title { margin: 0 0 12px 0; font-size: 15px; font-weight: 600; color: #0f172a; }
.chart-container { height: 320px; width: 100%; }
.report-actions { margin-top: 20px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
.btn-view-report { font-weight: 600; }
</style>
