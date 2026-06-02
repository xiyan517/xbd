<template>
  <div class="gravity-effect">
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
        <el-table-column prop="reportName" label="报告名称" min-width="280" show-overflow-tooltip />
        <el-table-column prop="reporter" label="报告人" width="100" align="center" />
        <el-table-column prop="processType" label="工艺类型" width="120" align="center" />
        <el-table-column prop="reportDate" label="日期" width="120" align="center" />
        <el-table-column prop="status" label="状态" width="100" align="center">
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

    <!-- 页面2：报告详情（只读） -->
    <template v-else>
      <div class="detail-toolbar">
        <el-button text :icon="ArrowLeft" @click="handleBack">&lt; 返回</el-button>
      </div>
      <div class="report-steps">
        <span class="step done">基本信息</span>
        <span class="step done">筛分</span>
        <span class="step done">评级</span>
        <span class="step done">错配物曲线</span>
        <span class="step active">效果评定</span>
      </div>
      <div class="report-card">
        <h3 class="report-title">重选设备工艺性能评定报告表</h3>

        <el-form ref="formRef" :model="reportForm" label-width="140px" class="report-form">
          <div class="form-section">
            <div class="section-title">试验信息</div>
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item label="试验编号">
                  <el-input v-model="reportForm.testNo" placeholder="系统自动生成" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="试验地点">
                  <el-input v-model="reportForm.testPlace" placeholder="如一系统主、再洗旋流器" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="概况">
                  <el-input v-model="reportForm.summary" type="textarea" :rows="2" placeholder="设备概况说明" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="试验日期">
                  <el-date-picker v-model="reportForm.testDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="form-section">
            <div class="section-title">设备及入料</div>
            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item label="设备型号及规格">
                  <el-input v-model="reportForm.equipmentSpec" placeholder="如 FZJ1450 φ-550-650t/h 台 再洗旋流器 FZJ130" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="入料煤种">
                  <el-input v-model="reportForm.coalType" placeholder="如虚度9#、5#原煤" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="入料粒度(mm)">
                  <el-input v-model="reportForm.feedSize" placeholder="如 50-1mm" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="作业性质">
                  <el-input v-model="reportForm.workType" placeholder="如重介分选" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="入料灰分(%)">
                  <el-input-number v-model="reportForm.feedAsh" :min="0" :max="100" :precision="2" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="处理能力(t/h)">
                  <el-input-number v-model="reportForm.capacity" :min="0" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="form-section">
            <div class="section-title">分选产品产率</div>
            <el-row :gutter="24">
              <el-col :span="8">
                <el-form-item label="精煤产率">
                  <el-input-number v-model="reportForm.cleanCoalYield" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="精煤灰分">
                  <el-input-number v-model="reportForm.cleanCoalAsh" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8" />
              <el-col :span="8">
                <el-form-item label="中煤产率">
                  <el-input-number v-model="reportForm.middlingYield" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="中煤灰分">
                  <el-input-number v-model="reportForm.middlingAsh" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8" />
              <el-col :span="8">
                <el-form-item label="矸石产率">
                  <el-input-number v-model="reportForm.gangueYield" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="矸石灰分">
                  <el-input-number v-model="reportForm.gangueAsh" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="form-section">
            <div class="section-title">分选密度与理论指标</div>
            <el-row :gutter="24">
              <el-col :span="8">
                <el-form-item label="一段分选密度(g/cm³)">
                  <el-input-number v-model="reportForm.densityStage1" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="二段分选密度(g/cm³)">
                  <el-input-number v-model="reportForm.densityStage2" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="理论精煤产率(%)">
                  <el-input-number v-model="reportForm.theoryCleanCoalYield" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="理论分选密度(g/cm³)">
                  <el-input-number v-model="reportForm.theoryDensity" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="落料速度(m/s)">
                  <el-input-number v-model="reportForm.feedSpeed" :min="0" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="form-section">
            <div class="section-title">工艺性能评定结果</div>
            <el-row :gutter="24">
              <el-col :span="8">
                <el-form-item label="可能偏距E一段(g/cm²)">
                  <el-input-number v-model="reportForm.errorE1" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="可能偏距E二段(g/cm²)">
                  <el-input-number v-model="reportForm.errorE2" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="不完善度I一段">
                  <el-input-number v-model="reportForm.imperfection1" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="不完善度I二段">
                  <el-input-number v-model="reportForm.imperfection2" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="数量效率ηe(%)">
                  <el-input-number v-model="reportForm.quantityEfficiency" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="灰分调控Ae(%)">
                  <el-input-number v-model="reportForm.ashControl" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="总搭配物含量Mo%一段">
                  <el-input-number v-model="reportForm.entrained1" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="总搭配物含量Mo%二段">
                  <el-input-number v-model="reportForm.entrained2" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="错选密度一段(g/cm³)">
                  <el-input-number v-model="reportForm.misplaceDensity1" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="错选密度二段(g/cm³)">
                  <el-input-number v-model="reportForm.misplaceDensity2" :min="0" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="邻近密度物含量(±0.1)(%)">
                  <el-input-number v-model="reportForm.adjacentDensity" :min="0" :max="100" :precision="3" style="width: 100%" disabled />
                </el-form-item>
              </el-col>
              <el-col :span="24">
                <el-form-item label="注">
                  <el-input v-model="reportForm.remark" type="textarea" :rows="2" placeholder="备注说明" disabled />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="form-actions">
            <el-button type="primary" @click="handlePrintReport">打印报告</el-button>
          </div>
        </el-form>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, ArrowLeft, View } from '@element-plus/icons-vue'

const currentView = ref('list') // 'list' | 'detail'
const currentReportId = ref(null)
const isEditMode = ref(false)
const loading = ref(false)
const saveLoading = ref(false)
const tableData = ref([])
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })
const formRef = ref(null)

const reportForm = reactive({
  testNo: '',
  testPlace: '一系统主、再洗旋流器',
  summary: '',
  testDate: '2026-01-07',
  equipmentSpec: '主洗旋流器:FZJ1450 φ-550-650t/h 台 再洗旋流器:FZJ130 φ-150-550t/h 台',
  coalType: '虚度9#、5#原煤',
  feedSize: '50-1mm',
  workType: '重介分选',
  feedAsh: 35.932,
  capacity: 48,
  cleanCoalYield: 51.179,
  cleanCoalAsh: 10.122,
  middlingYield: 16.48,
  middlingAsh: 30.851,
  gangueYield: 32.341,
  gangueAsh: 76.217,
  densityStage1: 1.507,
  densityStage2: 1.87,
  theoryCleanCoalYield: 52.93,
  theoryDensity: 1.528,
  feedSpeed: 600,
  errorE1: 0.03,
  errorE2: 0.053,
  imperfection1: 0.06,
  imperfection2: 0.061,
  quantityEfficiency: 96.681,
  ashControl: 0.002,
  entrained1: 0.336,
  entrained2: 0.592,
  misplaceDensity1: 1.507,
  misplaceDensity2: 1.828,
  adjacentDensity: 15.355,
  remark: ''
})

function fetchList() {
  loading.value = true
  setTimeout(() => {
    tableData.value = [
      {
        id: 1,
        reportName: '一系统主、再洗旋流器单击检测试验',
        reporter: '技检',
        processType: '两段产品',
        reportDate: '2026-01-07',
        status: '数据完整'
      }
    ]
    pagination.total = 1
    loading.value = false
  }, 300)
}

function handleAdd() {
  // 上传报告：仅按钮，实际功能不实现
  ElMessage.warning('权限不够，无法上传报告')
}

function handleView(row) {
  currentReportId.value = row.id
  isEditMode.value = false
  loadReportDetail(row.id)
  currentView.value = 'detail'
}

function handleEdit() {
  ElMessage.warning('没有权限')
}

function loadReportDetail(id) {
  // 模拟加载：实际请求接口获取报告详情并填入 reportForm
  Object.assign(reportForm, {
    testNo: 'GRAV-' + id,
    testPlace: '一系统主、再洗旋流器',
    testDate: '2026-01-07',
    equipmentSpec: '主洗旋流器:FZJ1450 φ-550-650t/h 台 再洗旋流器:FZJ130 φ-150-550t/h 台',
    coalType: '虚度9#、5#原煤',
    feedSize: '50-1mm',
    workType: '重介分选',
    feedAsh: 35.932,
    capacity: 48,
    cleanCoalYield: 51.179,
    cleanCoalAsh: 10.122,
    middlingYield: 16.48,
    middlingAsh: 30.851,
    gangueYield: 32.341,
    gangueAsh: 76.217,
    densityStage1: 1.507,
    densityStage2: 1.87,
    theoryCleanCoalYield: 52.93,
    theoryDensity: 1.528,
    feedSpeed: 600,
    errorE1: 0.03,
    errorE2: 0.053,
    imperfection1: 0.06,
    imperfection2: 0.061,
    quantityEfficiency: 96.681,
    ashControl: 0.002,
    entrained1: 0.336,
    entrained2: 0.592,
    misplaceDensity1: 1.507,
    misplaceDensity2: 1.828,
    adjacentDensity: 15.355
  })
}

function handleBack() {
  currentView.value = 'list'
  currentReportId.value = null
}

function handlePrintReport() {
  // 在新窗口中渲染一个只包含报告标题 + 表格内容的简化页面，然后打印
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    ElMessage.error('浏览器拦截了打印窗口，请允许弹窗后重试')
    return
  }

  const doc = printWindow.document
  const title = '重选设备工艺性能评定报告表'

  // 为了简单维护，这里将重要字段按区块输出为多张表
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
        margin-bottom: 8px;
      }
      th, td {
        border: 1px solid #000;
        padding: 4px 6px;
        word-break: break-all;
      }
      th {
        background: #f5f5f5;
        text-align: center;
      }
    </style>
  </head>
  <body>
    <h1>${title}</h1>

    <div class="section-title">一、试验信息</div>
    <table>
      <tr>
        <th>试验编号</th>
        <td>${reportForm.testNo || ''}</td>
        <th>试验日期</th>
        <td>${reportForm.testDate || ''}</td>
      </tr>
      <tr>
        <th>试验地点</th>
        <td colspan="3">${reportForm.testPlace || ''}</td>
      </tr>
      <tr>
        <th>概况</th>
        <td colspan="3">${reportForm.summary || ''}</td>
      </tr>
    </table>

    <div class="section-title">二、设备及入料</div>
    <table>
      <tr>
        <th>设备型号及规格</th>
        <td colspan="3">${reportForm.equipmentSpec || ''}</td>
      </tr>
      <tr>
        <th>入料煤种</th>
        <td>${reportForm.coalType || ''}</td>
        <th>入料粒度(mm)</th>
        <td>${reportForm.feedSize || ''}</td>
      </tr>
      <tr>
        <th>作业性质</th>
        <td>${reportForm.workType || ''}</td>
        <th>入料灰分(%)</th>
        <td>${reportForm.feedAsh ?? ''}</td>
      </tr>
      <tr>
        <th>处理能力(t/h)</th>
        <td colspan="3">${reportForm.capacity ?? ''}</td>
      </tr>
    </table>

    <div class="section-title">三、分选产品产率</div>
    <table>
      <tr>
        <th>项目</th>
        <th>产率(%)</th>
        <th>灰分(%)</th>
      </tr>
      <tr>
        <th>精煤</th>
        <td>${reportForm.cleanCoalYield ?? ''}</td>
        <td>${reportForm.cleanCoalAsh ?? ''}</td>
      </tr>
      <tr>
        <th>中煤</th>
        <td>${reportForm.middlingYield ?? ''}</td>
        <td>${reportForm.middlingAsh ?? ''}</td>
      </tr>
      <tr>
        <th>矸石</th>
        <td>${reportForm.gangueYield ?? ''}</td>
        <td>${reportForm.gangueAsh ?? ''}</td>
      </tr>
    </table>

    <div class="section-title">四、分选密度与理论指标</div>
    <table>
      <tr>
        <th>一段分选密度(g/cm³)</th>
        <td>${reportForm.densityStage1 ?? ''}</td>
        <th>二段分选密度(g/cm³)</th>
        <td>${reportForm.densityStage2 ?? ''}</td>
      </tr>
      <tr>
        <th>理论精煤产率(%)</th>
        <td>${reportForm.theoryCleanCoalYield ?? ''}</td>
        <th>理论分选密度(g/cm³)</th>
        <td>${reportForm.theoryDensity ?? ''}</td>
      </tr>
      <tr>
        <th>落料速度(m/s)</th>
        <td colspan="3">${reportForm.feedSpeed ?? ''}</td>
      </tr>
    </table>

    <div class="section-title">五、工艺性能评定结果</div>
    <table>
      <tr>
        <th>可能偏距E一段(g/cm³)</th>
        <td>${reportForm.errorE1 ?? ''}</td>
        <th>可能偏距E二段(g/cm³)</th>
        <td>${reportForm.errorE2 ?? ''}</td>
      </tr>
      <tr>
        <th>不完善度I一段</th>
        <td>${reportForm.imperfection1 ?? ''}</td>
        <th>不完善度I二段</th>
        <td>${reportForm.imperfection2 ?? ''}</td>
      </tr>
      <tr>
        <th>数量效率ηe(%)</th>
        <td>${reportForm.quantityEfficiency ?? ''}</td>
        <th>灰分调控Ae(%)</th>
        <td>${reportForm.ashControl ?? ''}</td>
      </tr>
      <tr>
        <th>总搭配物含量Mo%一段</th>
        <td>${reportForm.entrained1 ?? ''}</td>
        <th>总搭配物含量Mo%二段</th>
        <td>${reportForm.entrained2 ?? ''}</td>
      </tr>
      <tr>
        <th>错选密度一段(g/cm³)</th>
        <td>${reportForm.misplaceDensity1 ?? ''}</td>
        <th>错选密度二段(g/cm³)</th>
        <td>${reportForm.misplaceDensity2 ?? ''}</td>
      </tr>
      <tr>
        <th>邻近密度物含量(±0.1)(%)</th>
        <td colspan="3">${reportForm.adjacentDensity ?? ''}</td>
      </tr>
      <tr>
        <th>备注</th>
        <td colspan="3">${reportForm.remark || ''}</td>
      </tr>
    </table>
  </body>
</html>
`

  doc.open()
  doc.write(html)
  doc.close()

  // 等新窗口内容渲染完成后再触发打印
  printWindow.onload = () => {
    printWindow.focus()
    printWindow.print()
    printWindow.close()
  }
}

function handleDelete() {
  ElMessage.warning('没有权限')
}

onMounted(() => {
  if (currentView.value === 'list') fetchList()
})
</script>

<style scoped>
.gravity-effect { padding: 0; }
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
.report-title {
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 600;
  color: #0f172a;
  text-align: center;
}
.report-form :deep(.el-form-item) { margin-bottom: 16px; }
.form-section { margin-bottom: 28px; }
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #1e3a5f;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e2e8f0;
}
.form-actions { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
.btn-view-report { font-weight: 600; }

</style>

<!-- 打印逻辑已经通过新窗口实现，这里不再额外控制全局打印样式 -->
