<template>
  <div v-loading="metaLoading" class="standard-indicator">
    <div class="standard-indicator__search">
      <SearchBox :search-list="searchList" @search="onSearch" @reset="onReset" />
    </div>

    <TablePage
      ref="tablepage"
      class="standard-indicator__table"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />

    <el-drawer
      v-model="detailVisible"
      v-loading="detailLoading"
      :title="detailRow?.indicatorName || '指标详情'"
      size="560px"
      destroy-on-close
      append-to-body
    >
      <el-descriptions v-if="detailRow" :column="1" border class="standard-indicator__detail">
        <el-descriptions-item label="工艺环节">{{ detailRow.processStage || '—' }}</el-descriptions-item>
        <el-descriptions-item label="指标编码">{{ detailRow.indicatorCode || '—' }}</el-descriptions-item>
        <el-descriptions-item label="指标名称">{{ detailRow.indicatorName || '—' }}</el-descriptions-item>
        <el-descriptions-item label="指标类型">
          <span v-html="formatIndicatorType(detailRow)"></span>
        </el-descriptions-item>
        <el-descriptions-item label="计算公式">{{ detailRow.formulaDesc || '—' }}</el-descriptions-item>
        <el-descriptions-item label="所需数据">{{ detailRow.requiredData || '—' }}</el-descriptions-item>
        <el-descriptions-item label="数据来源">{{ detailRow.dataSource || '—' }}</el-descriptions-item>
        <el-descriptions-item label="标准依据">{{ detailRow.standardBasis || '—' }}</el-descriptions-item>
        <el-descriptions-item label="目标值">{{ detailRow.targetValue || '—' }}</el-descriptions-item>
        <el-descriptions-item label="判断规则">{{ detailRow.judgeRule || '—' }}</el-descriptions-item>
        <el-descriptions-item label="指标说明">{{ detailRow.description || '—' }}</el-descriptions-item>
        <el-descriptions-item label="排序号">{{ detailRow.sortNo ?? '—' }}</el-descriptions-item>
        <el-descriptions-item label="启用状态">
          <span v-html="formatEnabled(detailRow)"></span>
        </el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </div>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { ElMessage,ElDrawer,ElDescriptions,ElDescriptionsItem } from 'element-plus'
import { GetStandardIndicatorById, GetStandardIndicatorMeta } from '@/api/productPjfx'

defineProps({
  tabVisible: { type: Boolean, default: true },
})

const TYPE_TAG_MAP = {
  主要指标: 'primary',
  基础参数: 'info',
  辅助指标: 'warning',
  运行指标: 'success',
  运行诊断指标: 'info',
  曲线指标: 'info',
  精度指标: 'primary',
  精度辅助指标: 'warning',
  正配效率指标: 'success',
  错配物指标: 'warning',
  综合错配指标: 'warning',
  筛分难度指标: 'info',
  厂控辅助指标: 'warning',
  数据校验指标: 'info',
  产品指标: 'success',
}

const STAGE_TAG_MAP = {
  破碎: 'warning',
  筛分: 'primary',
  脱水: 'success',
  脱介: 'info',
}

const tablepage = ref()
const metaLoading = ref(false)
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailRow = ref(null)

const searchList = ref({
  quck: [
    {
      label: '工艺环节',
      key: 'ProcessStage',
      type: 'select',
      placeholder: '全部',
      isclarable: true,
      width: '120px',
      options: [],
    },
    {
      label: '指标类型',
      key: 'IndicatorType',
      type: 'select',
      placeholder: '全部',
      isclarable: true,
      width: '140px',
      options: [],
    },
    {
      label: '指标名称',
      key: 'Keyword',
      type: 'input',
      placeholder: '名称或编码',
      isclarable: true,
      width: '180px',
    },
  ],
})

function formatProcessStage(row) {
  const val = row.processStage
  if (!val) return '—'
  const type = STAGE_TAG_MAP[val] || 'info'
  return `<span class="si-tag si-tag--${type}">${val}</span>`
}

function formatIndicatorType(row) {
  const val = row.indicatorType
  if (!val) return '—'
  const type = TYPE_TAG_MAP[val] || 'info'
  return `<span class="si-tag si-tag--${type}">${val}</span>`
}

function formatEnabled(row) {
  if (row.enabled === true) return '<span class="si-tag si-tag--success">启用</span>'
  if (row.enabled === false) return '<span class="si-tag si-tag--danger">停用</span>'
  return '—'
}

const tableParams = ref({
  url: '/api/ProductPJFX/GetStandardIndicatorPage',
  initialPageSize: 15,
  listQuery: {
    ProcessStage: '',
    IndicatorType: '',
    Keyword: '',
  },
  toolbar: [
    { methods: 'handleView', name: '查看', type: 'primary' },
  ],
  columns: [
    { name: '工艺环节', key: 'processStage', width: '', formatter: formatProcessStage },
    { name: '指标编码', key: 'indicatorCode', width: '' },
    { name: '指标名称', key: 'indicatorName', width: '' },
    { name: '指标类型', key: 'indicatorType', width: '', formatter: formatIndicatorType },
    { name: '标准依据', key: 'standardBasis', width: '' },
    { name: '目标值', key: 'targetValue', width: '' },
    { name: '判断规则', key: 'judgeRule', width: '' },
    { name: '状态', key: 'enabled', width: '', formatter: formatEnabled },
  ],
})

function reloadTable() {
  nextTick(() => tablepage.value?.reloadTable())
}

function onSearch(data = {}) {
  tableParams.value.listQuery = {
    ProcessStage: data.ProcessStage || '',
    IndicatorType: data.IndicatorType || '',
    Keyword: (data.Keyword || '').trim(),
  }
  reloadTable()
}

function onReset() {
  onSearch({ ProcessStage: '', IndicatorType: '', Keyword: '' })
}

function resolveRecordId(row) {
  const id = row?.id ?? row?.Id
  return id != null && id !== '' ? Number(id) : 0
}

async function loadMeta() {
  metaLoading.value = true
  try {
    const res = await GetStandardIndicatorMeta()
    if (res.code !== 200) {
      ElMessage.error(res.msg || '加载筛选项失败')
      return
    }
    const stages = res.data?.processStages ?? res.data?.ProcessStages ?? []
    const types = res.data?.indicatorTypes ?? res.data?.IndicatorTypes ?? []
    searchList.value.quck[0].options = stages.map((v) => ({ label: v, value: v }))
    searchList.value.quck[1].options = types.map((v) => ({ label: v, value: v }))
  } catch {
    ElMessage.error('加载筛选项失败')
  } finally {
    metaLoading.value = false
  }
}

async function openDetail(row) {
  const id = resolveRecordId(row)
  if (!id) {
    ElMessage.error('记录 ID 无效')
    return
  }

  detailVisible.value = true
  detailRow.value = null
  detailLoading.value = true

  try {
    const res = await GetStandardIndicatorById(id)
    if (res.code !== 200) {
      ElMessage.error(res.msg || '加载详情失败')
      detailVisible.value = false
      return
    }
    detailRow.value = res.data
  } catch {
    ElMessage.error('加载详情失败')
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

function handleButtonEvent(row, methods) {
  if (methods === 'handleView') {
    openDetail(row)
  }
}

onMounted(() => {
  loadMeta()
})
</script>

<style scoped lang="less">
.standard-indicator {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: calc(12 * 100vh / var(--design-h));
}

.standard-indicator__search {
  flex-shrink: 0;
}

.standard-indicator__table,
:deep(.v-tablepage) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

:deep(.v-tablepage__table) {
  flex: 1;
  min-height: 0;
}

:deep(.si-tag) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 calc(8 * 100vw / var(--design-w));
  height: calc(22 * 100vh / var(--design-h));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  line-height: 1;
  white-space: nowrap;
}

:deep(.si-tag--primary) {
  color: #096dd9;
  background: rgba(24, 144, 255, 0.12);
}

:deep(.si-tag--success) {
  color: #389e0d;
  background: rgba(82, 196, 26, 0.12);
}

:deep(.si-tag--warning) {
  color: #d48806;
  background: rgba(250, 173, 20, 0.14);
}

:deep(.si-tag--danger) {
  color: #cf1322;
  background: rgba(245, 34, 45, 0.1);
}

:deep(.si-tag--info) {
  color: #595959;
  background: rgba(140, 140, 140, 0.12);
}

.standard-indicator__detail {
  :deep(.el-descriptions__label) {
    width: 100px;
    font-weight: 500;
  }

  :deep(.el-descriptions__content) {
    word-break: break-word;
  }
}
</style>
