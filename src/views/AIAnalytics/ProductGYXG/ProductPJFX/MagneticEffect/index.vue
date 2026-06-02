<template>
  <div class="magnetic-effect">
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
        <el-table-column prop="modelSpec" label="型号规格" width="120" align="center" show-overflow-tooltip />
        <el-table-column prop="capacity" label="处理能力(m³/h)" width="120" align="center" />
        <el-table-column prop="feedSolidsContent" label="入料固体含量(g/L)" width="140" align="center" />
        <el-table-column prop="feedMa" label="入料Ma" width="90" align="center" />
        <el-table-column prop="magneticEfficiency" label="磁选效率(%)" width="110" align="center" />
        <el-table-column label="磁性物回收率" align="center" width="180">
          <el-table-column prop="recoveryEta" label="ηms/%" width="90" align="center" />
          <el-table-column prop="recoveryEpsilon" label="εc/%" width="90" align="center" />
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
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
        <h3 class="report-title">磁选效果评定报告表</h3>
        <div class="form-section">
          <div class="section-title">报告信息</div>
          <el-descriptions :column="3" border size="default">
            <el-descriptions-item label="型号规格">{{ currentRow.modelSpec }}</el-descriptions-item>
            <el-descriptions-item label="处理能力(m³/h)">{{ currentRow.capacity }}</el-descriptions-item>
            <el-descriptions-item label="入料固体含量(g/L)">{{ currentRow.feedSolidsContent }}</el-descriptions-item>
            <el-descriptions-item label="入料Ma">{{ currentRow.feedMa }}</el-descriptions-item>
            <el-descriptions-item label="磁选效率(%)">{{ currentRow.magneticEfficiency }}</el-descriptions-item>
            <el-descriptions-item label="磁性物回收率ηms(%)">{{ currentRow.recoveryEta }}</el-descriptions-item>
            <el-descriptions-item label="磁性物回收率εc(%)">{{ currentRow.recoveryEpsilon }}</el-descriptions-item>
            <el-descriptions-item label="备注" :span="2">{{ currentRow.remark || '-' }}</el-descriptions-item>
          </el-descriptions>
        </div>
        <div class="chart-section">
          <h4 class="chart-title">磁选效果指标对比</h4>
          <div ref="barChartRef" class="chart-container"></div>
        </div>
        <div class="chart-section">
          <h4 class="chart-title">磁选效率趋势（基于列表数据）</h4>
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
        modelSpec: 'HMDA-7048',
        capacity: 300,
        feedSolidsContent: 125,
        feedMa: 53,
        magneticEfficiency: 95.3,
        recoveryEta: 94.2563,
        recoveryEpsilon: 99.8069,
        remark: ''
      }
    ]
    pagination.total = 1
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
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '12%', right: '8%', top: '12%', bottom: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: ['磁选效率(%)', '磁性物回收率ηms(%)', '磁性物回收率εc(%)'],
      axisLabel: { fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      name: '百分比(%)',
      min: 0,
      max: 100,
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { color: '#f1f5f9' } }
    },
    series: [
      {
        type: 'bar',
        data: [
          Number(r.magneticEfficiency) || 0,
          Number(r.recoveryEta) || 0,
          Number(r.recoveryEpsilon) || 0
        ],
        itemStyle: {
          color: (params) => ['#2d5a87', '#3d7ab5', '#5b9bd5'][params.dataIndex]
        },
        barWidth: '50%'
      }
    ]
  })
}

function initLineChart() {
  if (!lineChartRef.value || !currentRow.value) return
  const base = Number(currentRow.value.magneticEfficiency) || 95
  const months = ['1月', '2月', '3月', '4月', '5月', '6月']
  const trend = months.map((_, i) => Number((base + (i - 2.5) * 0.8 + Math.sin(i) * 0.5).toFixed(2)))
  const chart = echarts.init(lineChartRef.value)
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '12%', right: '8%', top: '12%', bottom: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: months,
      name: '月份',
      axisLabel: { fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      name: '磁选效率(%)',
      min: 0,
      max: 100,
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { color: '#f1f5f9' } }
    },
    series: [
      {
        type: 'line',
        data: trend,
        symbol: 'circle',
        symbolSize: 8,
        smooth: true,
        itemStyle: { color: '#2d5a87' },
        lineStyle: { width: 2 }
      }
    ]
  })
}

function handleDelete() {
  ElMessage.warning('没有权限')
}

function handlePrintReport() {
  if (!currentRow.value) return
  
  // 在新窗口中渲染磁选报告，然后打印
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    ElMessage.error('浏览器拦截了打印窗口，请允许弹窗后重试')
    return
  }

  const doc = printWindow.document
  const title = '磁选效果评定报告表'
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
        <th>处理能力(m³/h)</th>
        <td>${r.capacity ?? ''}</td>
        <th>入料固体含量(g/L)</th>
        <td>${r.feedSolidsContent ?? ''}</td>
      </tr>
      <tr>
        <th>入料Ma</th>
        <td>${r.feedMa ?? ''}</td>
        <th>磁选效率(%)</th>
        <td>${r.magneticEfficiency ?? ''}</td>
        <th>磁性物回收率ηms(%)</th>
        <td>${r.recoveryEta ?? ''}</td>
      </tr>
      <tr>
        <th>磁性物回收率εc(%)</th>
        <td colspan="5">${r.recoveryEpsilon ?? ''}</td>
      </tr>
      <tr>
        <th>备注</th>
        <td colspan="5">${r.remark || '-'}</td>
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
.magnetic-effect { padding: 0; }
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
