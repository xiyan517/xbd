<template>
  <div class="crushing-effect">
    <p class="panel-desc">
      采用破碎效率为主要指标，并以细粒增量为辅助指标，综合评定破碎设备的工艺效果。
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
      <el-table-column prop="modelSpec" label="型号规格" min-width="120" show-overflow-tooltip />
      <el-table-column prop="deviceName" label="设备名称" min-width="140" show-overflow-tooltip />
      <el-table-column prop="crushingEfficiency" label="破碎效率(%)" width="120" align="center">
        <template #default="{ row }">
          <span :class="getEfficiencyClass(row.crushingEfficiency)">{{ row.crushingEfficiency }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="fineGrainIncrement" label="细粒增量(%)" width="120" align="center">
        <template #default="{ row }">
          <span :class="getIncrementClass(row.fineGrainIncrement)">{{ row.fineGrainIncrement }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="evaluation" label="评价结果" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="getEvaluationType(row.evaluation)" size="small">{{ row.evaluation }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="180" show-overflow-tooltip />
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
      :title="isEdit ? '编辑破碎效果评定' : '添加破碎效果评定'"
      width="560px"
      destroy-on-close
      @close="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="型号规格" prop="modelSpec">
          <el-input v-model="form.modelSpec" placeholder="请输入型号规格" />
        </el-form-item>
        <el-form-item label="设备名称" prop="deviceName">
          <el-input v-model="form.deviceName" placeholder="请输入设备名称" />
        </el-form-item>
        <el-form-item label="破碎效率(%)" prop="crushingEfficiency">
          <el-input-number v-model="form.crushingEfficiency" :min="0" :max="100" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="细粒增量(%)" prop="fineGrainIncrement">
          <el-input-number v-model="form.fineGrainIncrement" :min="0" :max="100" :precision="2" style="width: 100%" />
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

const filters = ref({
  month: '',
  deviceName: ''
})
const loading = ref(false)
const tableData = ref([])
const deviceOptions = ref(['破碎机A', '破碎机B', '破碎机C'])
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
  deviceName: '',
  crushingEfficiency: null,
  fineGrainIncrement: null,
  evaluation: '',
  remark: ''
})
const rules = {
  deviceName: [{ required: true, message: '请输入设备名称', trigger: 'blur' }],
  crushingEfficiency: [{ required: true, message: '请输入破碎效率', trigger: 'blur' }],
  fineGrainIncrement: [{ required: true, message: '请输入细粒增量', trigger: 'blur' }],
  evaluation: [{ required: true, message: '请选择评价结果', trigger: 'change' }]
}

function getEfficiencyClass(val) {
  if (val == null) return ''
  if (val >= 85) return 'efficiency-excellent'
  if (val >= 75) return 'efficiency-good'
  return 'efficiency-poor'
}
function getIncrementClass(val) {
  if (val == null) return ''
  if (val <= 12) return 'increment-excellent'
  if (val <= 16) return 'increment-good'
  return 'increment-poor'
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
        modelSpec: '2PGC-750×500',
        deviceName: '破碎机A',
        crushingEfficiency: 85.6,
        fineGrainIncrement: 12.3,
        evaluation: '优秀',
        remark: '破碎效率良好，细粒增量在合理范围内，设备运行稳定。'
      },
      {
        id: 2,
        modelSpec: '2PGC-600×400',
        deviceName: '破碎机B',
        crushingEfficiency: 78.2,
        fineGrainIncrement: 15.8,
        evaluation: '良好',
        remark: '破碎效率正常，细粒增量略高，建议关注设备磨损情况。'
      },
      {
        id: 3,
        modelSpec: '2PGC-500×350',
        deviceName: '破碎机C',
        crushingEfficiency: 72.5,
        fineGrainIncrement: 18.5,
        evaluation: '需改进',
        remark: '破碎效率偏低，细粒增量偏高，建议检查设备参数设置和磨损情况。'
      }
    ]
    pagination.total = 3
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
  form.deviceName = ''
  form.crushingEfficiency = null
  form.fineGrainIncrement = null
  form.evaluation = ''
  form.remark = ''
  formRef.value?.resetFields()
}

function handleSubmit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    submitLoading.value = true
    // 实际调用保存接口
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
.crushing-effect {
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
.increment-excellent { color: #16a34a; font-weight: 600; }
.increment-good { color: #d97706; font-weight: 600; }
.increment-poor { color: #dc2626; font-weight: 600; }
</style>
