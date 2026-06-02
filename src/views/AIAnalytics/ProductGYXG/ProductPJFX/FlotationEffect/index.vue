<template>
  <div class="flotation-effect">
    <!-- 页面1：筛分试验列表 -->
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
      >
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="experimentName" label="实验名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="coalSampleName" label="煤样名称" width="120" align="center" />
        <el-table-column prop="samplingDate" label="取样日期" width="120" align="center" />
        <el-table-column prop="testDate" label="试验日期" width="120" align="center" />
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

    <!-- 页面2：详情 - 报告表 或 曲线图 -->
    <template v-else>
      <div class="detail-toolbar">
        <el-button text :icon="ArrowLeft" @click="handleBack">&lt; 返回</el-button>
      </div>

      <!-- 详情子视图：报告表 -->
      <template v-if="detailSubView === 'report'">
        <div class="report-steps">
          <span class="step done">基本信息</span>
          <span class="step done">原始记录</span>
          <span class="step active">试验结果</span>
        </div>

        <div class="report-card">
          <div class="basic-info">
            <div class="section-title">基本信息</div>
            <el-descriptions :column="3" border size="default">
              <el-descriptions-item label="煤样名称">{{ detailForm.coalSampleName }}</el-descriptions-item>
              <el-descriptions-item label="取样日期">{{ detailForm.samplingDate }}</el-descriptions-item>
              <el-descriptions-item label="煤样重量(g)">{{ detailForm.sampleWeight }}</el-descriptions-item>
              <el-descriptions-item label="试验日期">{{ detailForm.testDate }}</el-descriptions-item>
              <el-descriptions-item label="煤样灰分(%)">{{ detailForm.ashContent }}</el-descriptions-item>
              <el-descriptions-item label="全硫(%)">{{ detailForm.totalSulfur }}</el-descriptions-item>
            </el-descriptions>
          </div>

          <h3 class="report-title">煤泥分步释放浮选试验结果报告表</h3>
          <el-table :data="resultTableData" border class="result-table" :header-cell-style="{ background: '#f8fafc', fontWeight: '600' }">
            <el-table-column prop="productNo" label="产物编号" width="100" align="center" fixed />
            <el-table-column label="第一次试验结果" align="center">
              <el-table-column prop="mass1" label="质量/g" width="90" align="center" />
              <el-table-column prop="yield1" label="产率/%" width="90" align="center" />
              <el-table-column prop="ash1" label="灰分/%" width="90" align="center" />
              <el-table-column prop="cumYield1" label="累计产率/%" width="100" align="center" />
              <el-table-column prop="avgAsh1" label="平均灰分/%" width="100" align="center" />
              <el-table-column prop="sulfur1" label="全硫/%" width="90" align="center" />
            </el-table-column>
            <el-table-column label="第二次试验结果" align="center">
              <el-table-column prop="mass2" label="质量/g" width="90" align="center" />
              <el-table-column prop="yield2" label="产率/%" width="90" align="center" />
              <el-table-column prop="ash2" label="灰分/%" width="90" align="center" />
              <el-table-column prop="cumYield2" label="累计产率/%" width="100" align="center" />
              <el-table-column prop="avgAsh2" label="平均灰分/%" width="100" align="center" />
              <el-table-column prop="sulfur2" label="全硫/%" width="90" align="center" />
            </el-table-column>
          </el-table>

          <div class="report-actions">
            <el-button type="primary" @click="handlePrintReport">打印报告</el-button>
            <el-button @click="detailSubView = 'chart'">分步释放浮选曲线图</el-button>
          </div>
        </div>
      </template>

      <!-- 详情子视图：曲线图 -->
      <template v-else-if="detailSubView === 'chart'">
        <div class="report-card">
          <h3 class="report-title">分步释放浮选曲线图</h3>
          <div ref="chartRef" class="chart-container"></div>
          <div class="chart-actions">
            <el-button @click="detailSubView = 'report'">上一步</el-button>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, ArrowLeft, View } from '@element-plus/icons-vue'
import * as echarts from 'echarts'

const currentView = ref('list')
const detailSubView = ref('report') // 'report' | 'chart'
const recordTab = ref('raw')
const loading = ref(false)
const chartRef = ref(null)
const tableData = ref([])
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

const detailForm = reactive({
  coalSampleName: '',
  samplingDate: '',
  sampleWeight: '',
  testDate: '',
  ashContent: '',
  totalSulfur: ''
})

const resultTableData = ref([
  { productNo: '1', mass1: 23.2, yield1: 23.2, ash1: 6.23, cumYield1: 23.2, avgAsh1: 6.23, sulfur1: 0, mass2: 23.2, yield2: 23.2, ash2: 6.23, cumYield2: 23.2, avgAsh2: 6.23, sulfur2: 0 },
  { productNo: '2', mass1: 18.5, yield1: 18.5, ash1: 8.5, cumYield1: 41.7, avgAsh1: 7.2, sulfur1: 0, mass2: 18.5, yield2: 18.5, ash2: 8.5, cumYield2: 41.7, avgAsh2: 7.2, sulfur2: 0 },
  { productNo: '3', mass1: 15.2, yield1: 15.2, ash1: 12.1, cumYield1: 56.9, avgAsh1: 8.5, sulfur1: 0, mass2: 15.2, yield2: 15.2, ash2: 12.1, cumYield2: 56.9, avgAsh2: 8.5, sulfur2: 0 },
  { productNo: '4', mass1: 12.8, yield1: 12.8, ash1: 18.2, cumYield1: 69.7, avgAsh1: 10.1, sulfur1: 0, mass2: 12.8, yield2: 12.8, ash2: 18.2, cumYield2: 69.7, avgAsh2: 10.1, sulfur2: 0 },
  { productNo: '5', mass1: 10.5, yield1: 10.5, ash1: 25.3, cumYield1: 80.2, avgAsh1: 12.5, sulfur1: 0, mass2: 10.5, yield2: 10.5, ash2: 25.3, cumYield2: 80.2, avgAsh2: 12.5, sulfur2: 0 },
  { productNo: '6', mass1: 13.57, yield1: 13.57, ash1: 72.31, cumYield1: 100, avgAsh1: 22.305, sulfur1: 0, mass2: 13.57, yield2: 13.57, ash2: 72.31, cumYield2: 100, avgAsh2: 22.339, sulfur2: 0 },
  { productNo: '计算入料', mass1: 100, yield1: 100, ash1: 22.306, cumYield1: '-', avgAsh1: '-', sulfur1: 0, mass2: 100, yield2: 100, ash2: 22.339, cumYield2: '-', avgAsh2: '-', sulfur2: 0 }
])

function fetchList() {
  loading.value = true
  setTimeout(() => {
    tableData.value = [
      { id: 1, experimentName: '2月1日筛分试验', coalSampleName: '精煤', samplingDate: '2026-02-01', testDate: '2026-02-01' }
    ]
    pagination.total = 1
    loading.value = false
  }, 200)
}

function handleAdd() {
  ElMessage.warning('权限不够，无法上传报告')
}

function handleView(row) {
  loadDetail(row)
  detailSubView.value = 'report'
  currentView.value = 'detail'
}

function handleEdit() {
  ElMessage.warning('没有权限')
}

function loadDetail(row) {
  detailForm.coalSampleName = row.coalSampleName || '404通风机'
  detailForm.samplingDate = row.samplingDate || '2023-05-21'
  detailForm.sampleWeight = '300'
  detailForm.testDate = row.testDate || '2023-05-21'
  detailForm.ashContent = '22.5'
  detailForm.totalSulfur = '0'
}

function handleBack() {
  currentView.value = 'list'
  detailSubView.value = 'report'
}

function handleDelete() {
  ElMessage.warning('没有权限')
}

function handlePrintReport() {
  // 在新窗口中渲染浮选报告，然后打印
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    ElMessage.error('浏览器拦截了打印窗口，请允许弹窗后重试')
    return
  }

  const doc = printWindow.document
  const title = '煤泥分步释放浮选试验结果报告表'

  // 构建基本信息表格
  const basicInfoRows = `
    <tr><th>煤样名称</th><td>${detailForm.coalSampleName || ''}</td><th>取样日期</th><td>${detailForm.samplingDate || ''}</td><th>煤样重量(g)</th><td>${detailForm.sampleWeight || ''}</td></tr>
    <tr><th>试验日期</th><td>${detailForm.testDate || ''}</td><th>煤样灰分(%)</th><td>${detailForm.ashContent || ''}</td><th>全硫(%)</th><td>${detailForm.totalSulfur || ''}</td></tr>
  `

  // 构建试验结果表格
  const resultRows = resultTableData.value.map(row => `
    <tr>
      <td>${row.productNo || ''}</td>
      <td>${row.mass1 ?? ''}</td>
      <td>${row.yield1 ?? ''}</td>
      <td>${row.ash1 ?? ''}</td>
      <td>${row.cumYield1 ?? ''}</td>
      <td>${row.avgAsh1 ?? ''}</td>
      <td>${row.sulfur1 ?? ''}</td>
      <td>${row.mass2 ?? ''}</td>
      <td>${row.yield2 ?? ''}</td>
      <td>${row.ash2 ?? ''}</td>
      <td>${row.cumYield2 ?? ''}</td>
      <td>${row.avgAsh2 ?? ''}</td>
      <td>${row.sulfur2 ?? ''}</td>
    </tr>
  `).join('')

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
      .section-title {
        font-weight: bold;
        margin: 16px 0 8px;
        font-size: 13px;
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
        text-align: center;
      }
      th {
        background: #f5f5f5;
        font-weight: bold;
      }
    </style>
  </head>
  <body>
    <h1>${title}</h1>

    <div class="section-title">一、基本信息</div>
    <table>
      ${basicInfoRows}
    </table>

    <div class="section-title">二、试验结果</div>
    <table>
      <tr>
        <th rowspan="2">产物编号</th>
        <th colspan="6">第一次试验结果</th>
        <th colspan="6">第二次试验结果</th>
      </tr>
      <tr>
        <th>质量/g</th><th>产率/%</th><th>灰分/%</th><th>累计产率/%</th><th>平均灰分/%</th><th>全硫/%</th>
        <th>质量/g</th><th>产率/%</th><th>灰分/%</th><th>累计产率/%</th><th>平均灰分/%</th><th>全硫/%</th>
      </tr>
      ${resultRows}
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

function initChart() {
  if (!chartRef.value) return
  const chart = echarts.init(chartRef.value)
  const ashData = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
  const cleanYield = [95, 88, 78, 65, 50, 38, 28, 18, 10, 5, 2]
  const tailYield = [5, 12, 22, 35, 50, 62, 72, 82, 90, 95, 98]
  const times = [0, 1, 2, 3, 4, 5, 6]
  const yieldByTimes = [20, 35, 50, 62, 70, 74, 75]
  chart.setOption({
    title: { text: '', left: 'center' },
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['精煤产率-灰分曲线', '尾煤产率-灰分曲线', '分选次数-精煤产率曲线'],
      bottom: 10
    },
    grid: { left: '10%', right: '10%', top: '15%', bottom: '20%', containLabel: true },
    xAxis: [
      { type: 'value', name: '灰分, %', position: 'bottom', min: 0, max: 100 },
      { type: 'category', name: '分选次数', position: 'top', data: times }
    ],
    yAxis: [
      { type: 'value', name: '精煤产率, %', position: 'left', min: 0, max: 100, inverse: true },
      { type: 'value', name: '尾煤产率, %', position: 'right', min: 0, max: 100 }
    ],
    series: [
      { name: '精煤产率-灰分曲线', type: 'line', symbol: 'square', symbolSize: 8, data: cleanYield.map((y, i) => [ashData[i], y]), itemStyle: { color: '#2d5a87' }, lineStyle: { width: 2 } },
      { name: '尾煤产率-灰分曲线', type: 'line', symbol: 'circle', symbolSize: 8, data: tailYield.map((y, i) => [ashData[i], y]), itemStyle: { color: '#5b9bd5' }, lineStyle: { width: 2 } },
      { name: '分选次数-精煤产率曲线', type: 'line', xAxisIndex: 1, yAxisIndex: 0, symbol: 'triangle', symbolSize: 8, data: yieldByTimes.map((y, i) => [times[i], y]), itemStyle: { color: '#e74c3c' }, lineStyle: { width: 2 } }
    ]
  })
}

watch(detailSubView, (val) => {
  if (val === 'chart') nextTick(() => initChart())
})

onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.flotation-effect { padding: 0; }
.toolbar { margin-bottom: 16px; }
.eval-table { border-radius: 8px; overflow: hidden; }
.pagination-wrap { margin-top: 16px; display: flex; justify-content: flex-end; }

.detail-toolbar { margin-bottom: 16px; }
.report-steps {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  font-size: 14px;
  color: #64748b;
}
.report-steps .step { padding: 6px 14px; border-radius: 6px; font-size: 13px; }
.report-steps .step.done { color: #64748b; background: #f1f5f9; }
.report-steps .step.done::before { content: '✓ '; color: #16a34a; margin-right: 2px; }
.report-steps .step.active { color: #1e3a5f; font-weight: 600; background: #e0f2fe; }
.report-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
}
.section-title { font-size: 14px; font-weight: 600; color: #1e3a5f; margin-bottom: 12px; }
.basic-info { margin-bottom: 24px; }
.report-title { margin: 0 0 20px 0; font-size: 18px; font-weight: 600; color: #0f172a; text-align: center; }
.result-table { margin-bottom: 20px; }
.report-actions { margin-top: 20px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
.chart-container { height: 420px; width: 100%; }
.chart-actions { margin-top: 16px; }
.btn-view-report { font-weight: 600; }
</style>
