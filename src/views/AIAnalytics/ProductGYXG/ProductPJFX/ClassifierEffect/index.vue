<template>
  <div class="classifier-effect">
    <!-- 页面1：报告列表 -->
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
        <el-table-column prop="experimentName" label="实验名称" min-width="220" show-overflow-tooltip />
        <el-table-column prop="reporter" label="实验人" width="90" align="center" />
        <el-table-column prop="equipmentName" label="设备名称" width="120" align="center" show-overflow-tooltip />
        <el-table-column prop="specifiedSize" label="规定粒度" width="95" align="center" />
        <el-table-column prop="experimentDate" label="实验日期" width="115" align="center" />
        <el-table-column prop="status" label="状态" width="95" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '数据完整' ? 'success' : 'info'" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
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

    <!-- 页面2：报告详情 -->
    <template v-else>
      <div class="detail-toolbar">
        <el-button text :icon="ArrowLeft" @click="handleBack">&lt; 返回</el-button>
      </div>
      <div class="report-steps">
        <span class="step done">基本信息</span>
        <span class="step done">原始记录</span>
        <span class="step done">分配率计算</span>
        <span class="step active">效果评定</span>
      </div>
      <div class="report-card">
        <h3 class="report-title">水力分级设备工艺性能报告表</h3>

        <div class="report-metrics">
          <div class="metric-item">
            <span class="metric-label">底流产率E,%</span>
            <span class="metric-value">{{ detailForm.overflowYield }}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">规定粒度(δd),mm</span>
            <span class="metric-value">{{ detailForm.specifiedSize }}</span>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">实验与设备信息</div>
          <el-descriptions :column="3" border size="default">
            <el-descriptions-item label="实验编号">{{ detailForm.experimentNo }}</el-descriptions-item>
            <el-descriptions-item label="设备编号">{{ detailForm.equipmentNo }}</el-descriptions-item>
            <el-descriptions-item label="实验地点">{{ detailForm.experimentPlace }}</el-descriptions-item>
            <el-descriptions-item label="实验日期">{{ detailForm.experimentDate }}</el-descriptions-item>
            <el-descriptions-item label="设备名称">{{ detailForm.equipmentName }}</el-descriptions-item>
            <el-descriptions-item label="型号规格">{{ detailForm.modelSpec }}</el-descriptions-item>
            <el-descriptions-item label="处理能力 m³/(h·m²)" :span="2">{{ detailForm.capacity }}</el-descriptions-item>
            <el-descriptions-item label="入料名称">{{ detailForm.feedName }}</el-descriptions-item>
            <el-descriptions-item label="入料浓度 g/L">{{ detailForm.feedConcentration }}</el-descriptions-item>
            <el-descriptions-item label="入料量(Q),m³/h">{{ detailForm.feedVolume }}</el-descriptions-item>
            <el-descriptions-item label="入料灰分(Ad),%">{{ detailForm.feedAsh }}</el-descriptions-item>
            <el-descriptions-item label="溢流产率,%">{{ detailForm.overflowYield }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="form-section">
          <div class="section-title">评定指标计算参数</div>
          <el-descriptions :column="3" border size="default">
            <el-descriptions-item label="分级效率(%)">{{ detailForm.classificationEfficiency }}</el-descriptions-item>
            <el-descriptions-item label="平均分级密度(ρ50),mm">{{ detailForm.avgClassificationDensity }}</el-descriptions-item>
            <el-descriptions-item label="通过粒度(d95),mm">{{ detailForm.passingSize }}</el-descriptions-item>
            <el-descriptions-item label="分级粒度(d50),mm">{{ detailForm.classificationSize }}</el-descriptions-item>
            <el-descriptions-item label="规定粒度(δd),mm">{{ detailForm.specifiedSize }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="chart-section">
          <h4 class="chart-title">底流粒度分配曲线</h4>
          <div ref="chartRef" class="chart-container"></div>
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
const reportStep = ref('record')
const loading = ref(false)
const submitLoading = ref(false)
const chartRef = ref(null)
const tableData = ref([])
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

const detailForm = reactive({
  experimentNo: '',
  equipmentNo: '3351',
  experimentPlace: '',
  experimentDate: '2023-03-21',
  equipmentName: 'Fx850-GT*2',
  modelSpec: '',
  capacity: '650-1800m³/h',
  feedName: '脱泥筛下咖',
  feedConcentration: '110.63',
  feedVolume: '0',
  feedAsh: '25.975',
  overflowYield: '74.025',
  classificationEfficiency: '63.397',
  avgClassificationDensity: '1.547',
  passingSize: '0.799',
  classificationSize: '0.449',
  specifiedSize: '0.35'
})

function fetchList() {
  loading.value = true
  setTimeout(() => {
    tableData.value = [
      {
        id: 1,
        experimentName: '水力分级旋流器工艺效果评定',
        reporter: '技检',
        equipmentName: 'Fx850-GT*2',
        specifiedSize: '0.35',
        experimentDate: '2026-01-25',
        status: '数据完整'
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
  loadDetail(row)
  currentView.value = 'detail'
  nextTick(() => initChart())
}

function handleEdit() {
  ElMessage.warning('没有权限')
}

function loadDetail(row) {
  detailForm.experimentDate = row.experimentDate || '2023-03-21'
  detailForm.equipmentName = row.equipmentName || 'Fx850-GT*2'
  detailForm.specifiedSize = row.specifiedSize || '0.35'
  detailForm.overflowYield = '74.025'
}

function handleBack() {
  currentView.value = 'list'
}

function handlePrintReport() {
  // 在新窗口中渲染分级报告，然后打印
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    ElMessage.error('浏览器拦截了打印窗口，请允许弹窗后重试')
    return
  }

  const doc = printWindow.document
  const title = '水力分级设备工艺性能报告表'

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

    <div class="section-title">关键指标</div>
    <table>
      <tr>
        <th>底流产率E,%</th>
        <td>${detailForm.overflowYield || ''}</td>
        <th>规定粒度(δd),mm</th>
        <td>${detailForm.specifiedSize || ''}</td>
      </tr>
    </table>

    <div class="section-title">一、实验与设备信息</div>
    <table>
      <tr>
        <th>实验编号</th>
        <td>${detailForm.experimentNo || ''}</td>
        <th>设备编号</th>
        <td>${detailForm.equipmentNo || ''}</td>
        <th>实验地点</th>
        <td>${detailForm.experimentPlace || ''}</td>
      </tr>
      <tr>
        <th>实验日期</th>
        <td>${detailForm.experimentDate || ''}</td>
        <th>设备名称</th>
        <td>${detailForm.equipmentName || ''}</td>
        <th>型号规格</th>
        <td>${detailForm.modelSpec || ''}</td>
      </tr>
      <tr>
        <th>处理能力 m³/(h·m²)</th>
        <td colspan="5">${detailForm.capacity || ''}</td>
      </tr>
      <tr>
        <th>入料名称</th>
        <td>${detailForm.feedName || ''}</td>
        <th>入料浓度 g/L</th>
        <td>${detailForm.feedConcentration || ''}</td>
        <th>入料量(Q),m³/h</th>
        <td>${detailForm.feedVolume || ''}</td>
      </tr>
      <tr>
        <th>入料灰分(Ad),%</th>
        <td>${detailForm.feedAsh || ''}</td>
        <th>溢流产率,%</th>
        <td colspan="3">${detailForm.overflowYield || ''}</td>
      </tr>
    </table>

    <div class="section-title">二、评定指标计算参数</div>
    <table>
      <tr>
        <th>分级效率(%)</th>
        <td>${detailForm.classificationEfficiency || ''}</td>
        <th>平均分级密度(ρ50),mm</th>
        <td>${detailForm.avgClassificationDensity || ''}</td>
        <th>通过粒度(d95),mm</th>
        <td>${detailForm.passingSize || ''}</td>
      </tr>
      <tr>
        <th>分级粒度(d50),mm</th>
        <td>${detailForm.classificationSize || ''}</td>
        <th>规定粒度(δd),mm</th>
        <td colspan="3">${detailForm.specifiedSize || ''}</td>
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

function handleDelete() {
  ElMessage.warning('没有权限')
}

function initChart() {
  if (!chartRef.value) return
  const chart = echarts.init(chartRef.value)
  const xData = [0, 0.1, 0.2, 0.27, 0.35, 0.45, 0.55, 0.65, 0.8, 1.0, 1.2, 1.5]
  const yData = [0, 5, 12, 25, 50, 75, 88, 92, 96, 98, 99, 100]
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '12%', right: '8%', top: '12%', bottom: '15%', containLabel: true },
    xAxis: {
      type: 'value',
      name: '几何平均粒度, mm',
      min: 0,
      max: 1.5,
      axisLabel: { fontSize: 11 },
      splitLine: { show: false }
    },
    yAxis: {
      type: 'value',
      name: '分配率 E, %',
      min: 0,
      max: 100,
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { color: '#f1f5f9' } }
    },
    series: [
      {
        type: 'line',
        data: xData.map((x, i) => [x, yData[i]]),
        symbol: 'circle',
        symbolSize: 6,
        smooth: true,
        itemStyle: { color: '#1e3a5f' },
        lineStyle: { width: 2 }
      }
    ]
  })
}

watch(currentView, (val) => {
  if (val === 'detail') nextTick(() => initChart())
})

onMounted(() => fetchList())
</script>

<style scoped>
.classifier-effect { padding: 0; }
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
.report-title { margin: 0 0 20px 0; font-size: 18px; font-weight: 600; color: #0f172a; text-align: center; }

.report-metrics {
  display: flex;
  gap: 32px;
  margin-bottom: 24px;
  padding: 16px 20px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}
.metric-item { display: flex; align-items: center; gap: 8px; }
.metric-label { font-size: 14px; color: #64748b; }
.metric-value { font-size: 16px; font-weight: 600; color: #0f172a; }

.form-section { margin-bottom: 24px; }
.section-title { font-size: 14px; font-weight: 600; color: #1e3a5f; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
.chart-section { margin-bottom: 24px; }
.chart-title { margin: 0 0 12px 0; font-size: 15px; font-weight: 600; color: #0f172a; }
.chart-container { height: 380px; width: 100%; }
.report-actions { padding-top: 16px; border-top: 1px solid #e2e8f0; }
.btn-view-report { font-weight: 600; }
</style>
