<template>
  <div class="screening-effect">
    <p class="panel-desc">
      以筛分效率和分级粒度为主要指标，限下率和限上率为辅助指标，评价筛分设备（分级筛、脱泥筛、脱水筛、脱介筛、高频筛、弧形筛、滚轴筛）的运行效果。
    </p>
    <div class="toolbar">
      <el-button type="primary" :icon="Plus" @click="handleAdd">添加</el-button>
      <el-date-picker
        v-model="filters.month"
        type="month"
        value-format="YYYY-MM"
        placeholder="选择月份"
        class="toolbar-date"
        clearable
      />
      <el-select v-model="filters.deviceType" placeholder="设备类型" class="toolbar-select" clearable>
        <el-option label="全部" value="" />
        <el-option v-for="t in deviceTypeOptions" :key="t" :label="t" :value="t" />
      </el-select>
      <el-select v-model="filters.deviceName" placeholder="设备名称" class="toolbar-select" clearable>
        <el-option label="全部" value="" />
        <el-option v-for="d in deviceOptions" :key="d" :label="d" :value="d" />
      </el-select>
      <el-button type="primary" @click="handleQuery">查询</el-button>
      <el-button type="success" plain @click="handleExport">导出报告</el-button>
    </div>

    <el-table
      :data="tableData"
      v-loading="loading"
      :header-cell-style="{ background: '#f8fafc', color: '#0f172a', fontWeight: '600', fontSize: '13px' }"
      class="eval-table"
      border
    >
      <el-table-column type="index" label="序号" width="60" align="center" />
      <el-table-column prop="modelSpec" label="型号规格" min-width="110" show-overflow-tooltip />
      <el-table-column prop="deviceName" label="设备名称" min-width="120" show-overflow-tooltip />
      <el-table-column prop="deviceType" label="设备类型" width="100" align="center">
        <template #default="{ row }">
          <el-tag size="small">{{ row.deviceType }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="screeningEfficiency" label="筛分效率(%)" width="110" align="center">
        <template #default="{ row }">
          <span :class="getEfficiencyClass(row.screeningEfficiency)">{{ row.screeningEfficiency }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="gradingSize" label="分级粒度(mm)" width="110" align="center" />
      <el-table-column prop="underLimitRate" label="限下率(%)" width="95" align="center">
        <template #default="{ row }">
          <span :class="getLimitRateClass(row.underLimitRate)">{{ row.underLimitRate }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="overLimitRate" label="限上率(%)" width="95" align="center">
        <template #default="{ row }">
          <span :class="getLimitRateClass(row.overLimitRate)">{{ row.overLimitRate }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="evaluation" label="评价结果" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="getEvaluationType(row.evaluation)" size="small">{{ row.evaluation }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
      <el-table-column label="操作" width="120" align="center" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" size="small" link @click="handleEdit(row)">编辑</el-button>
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

    <!-- 添加/编辑弹窗 -->
    <Dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑筛分效果评定' : '添加筛分效果评定'"
      width="600px"
      destroy-on-close
      @close="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="型号规格" prop="modelSpec">
          <el-input v-model="form.modelSpec" placeholder="请输入型号规格" />
        </el-form-item>
        <el-form-item label="设备类型" prop="deviceType">
          <el-select v-model="form.deviceType" placeholder="请选择设备类型" style="width: 100%">
            <el-option v-for="t in deviceTypeOptions" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="设备名称" prop="deviceName">
          <el-input v-model="form.deviceName" placeholder="请输入设备名称" />
        </el-form-item>
        <el-form-item label="筛分效率(%)" prop="screeningEfficiency">
          <el-input-number v-model="form.screeningEfficiency" :min="0" :max="100" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="分级粒度(mm)" prop="gradingSize">
          <el-input-number v-model="form.gradingSize" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="限下率(%)" prop="underLimitRate">
          <el-input-number v-model="form.underLimitRate" :min="0" :max="100" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="限上率(%)" prop="overLimitRate">
          <el-input-number v-model="form.overLimitRate" :min="0" :max="100" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="评价结果" prop="evaluation">
          <el-select v-model="form.evaluation" placeholder="请选择" style="width: 100%">
            <el-option label="优秀" value="优秀" />
            <el-option label="良好" value="良好" />
            <el-option label="需改进" value="需改进" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

const deviceTypeOptions = ['分级筛', '脱泥筛', '脱水筛', '脱介筛', '高频筛', '弧形筛', '滚轴筛']

const filters = ref({
  month: '',
  deviceType: '',
  deviceName: ''
})
const loading = ref(false)
const tableData = ref([])
const deviceOptions = ref(['分级筛A', '脱泥筛A', '脱水筛A', '脱介筛A', '高频筛A', '弧形筛A', '滚轴筛A'])
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const dialogVisible = ref(false)
const isEdit = ref(false)
const submitLoading = ref(false)
const formRef = ref(null)
const form = reactive({
  id: null,
  modelSpec: '',
  deviceType: '',
  deviceName: '',
  screeningEfficiency: null,
  gradingSize: null,
  underLimitRate: null,
  overLimitRate: null,
  evaluation: '',
  remark: ''
})
const rules = {
  deviceType: [{ required: true, message: '请选择设备类型', trigger: 'change' }],
  deviceName: [{ required: true, message: '请输入设备名称', trigger: 'blur' }],
  screeningEfficiency: [{ required: true, message: '请输入筛分效率', trigger: 'blur' }],
  gradingSize: [{ required: true, message: '请输入分级粒度', trigger: 'blur' }],
  evaluation: [{ required: true, message: '请选择评价结果', trigger: 'change' }]
}

function getEfficiencyClass(val) {
  if (val == null) return ''
  if (val >= 85) return 'efficiency-excellent'
  if (val >= 75) return 'efficiency-good'
  return 'efficiency-poor'
}
function getLimitRateClass(val) {
  if (val == null) return ''
  if (val <= 5) return 'limit-excellent'
  if (val <= 7) return 'limit-good'
  return 'limit-poor'
}
function getEvaluationType(evaluation) {
  if (evaluation === '优秀') return 'success'
  if (evaluation === '良好') return 'info'
  return 'warning'
}

function fetchList() {
  loading.value = true
  // 模拟接口：实际替换为 API 请求
  setTimeout(() => {
    tableData.value = [
      {
        id: 1,
        modelSpec: 'ZKX-2460',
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
        id: 2,
        modelSpec: 'WZ-12',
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
        id: 3,
        modelSpec: 'GFS-1536',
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
        id: 4,
        modelSpec: 'FX850-GT',
        deviceName: '脱介筛A',
        deviceType: '脱介筛',
        screeningEfficiency: 90.2,
        gradingSize: 0.35,
        underLimitRate: 4.5,
        overLimitRate: 2.8,
        evaluation: '优秀',
        remark: '筛分效率优秀，分级粒度准确，各项指标均在优秀范围内。'
      },
      {
        id: 5,
        modelSpec: 'GPS-1025',
        deviceName: '高频筛A',
        deviceType: '高频筛',
        screeningEfficiency: 86.5,
        gradingSize: 0.2,
        underLimitRate: 5.8,
        overLimitRate: 3.5,
        evaluation: '良好',
        remark: '筛分效率良好，运行稳定，各项指标正常。'
      }
    ]
    pagination.total = 5
    loading.value = false
  }, 300)
}

function handleQuery() {
  pagination.page = 1
  fetchList()
}

function handleAdd() {
  isEdit.value = false
  dialogVisible.value = true
}

function handleEdit() {
  ElMessage.warning('没有权限')
}

function handleDelete() {
  ElMessage.warning('没有权限')
}

function resetForm() {
  form.id = null
  form.modelSpec = ''
  form.deviceType = ''
  form.deviceName = ''
  form.screeningEfficiency = null
  form.gradingSize = null
  form.underLimitRate = null
  form.overLimitRate = null
  form.evaluation = ''
  form.remark = ''
  formRef.value?.resetFields()
}

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    submitLoading.value = true
    setTimeout(() => {
      submitLoading.value = false
      dialogVisible.value = false
      ElMessage.success(isEdit.value ? '修改成功' : '添加成功')
      fetchList()
    }, 300)
  })
}

function handleExport() {
  ElMessage.warning('权限不够，无法导出')
}

onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.screening-effect {
  padding: 0;
}
.panel-desc {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 16px 0;
  line-height: 1.5;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.toolbar-date,
.toolbar-select {
  width: 160px;
}
.eval-table {
  border-radius: 8px;
  overflow: hidden;
}
.pagination-wrap {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.efficiency-excellent { color: #16a34a; font-weight: 600; }
.efficiency-good { color: #d97706; font-weight: 600; }
.efficiency-poor { color: #dc2626; font-weight: 600; }
.limit-excellent { color: #16a34a; font-weight: 600; }
.limit-good { color: #d97706; font-weight: 600; }
.limit-poor { color: #dc2626; font-weight: 600; }
</style>
