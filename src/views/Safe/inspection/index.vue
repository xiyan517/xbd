<template>
  <el-card shadow="never" class="page-card">
    <div class="si-header">
      <SearchBox
        class="si-header__search"
        :search-list="searchList"
        @search="onSearch"
        @reset="onReset"
      />
      <div class="si-header__actions">
        <el-button type="primary" class="si-add-btn" :icon="Plus" @click="openAdd" />
      </div>
    </div>

    <TablePage
      ref="tablepage"
      class="page-card__table"
      :tableParams="tableParams"
      @button-handle="handleButtonEvent"
    />

    <Dialog
      v-model="dlg"
      title="新增检查记录"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        class="si-form"
        :model="form"
        :rules="formRules"
        :label-width="formLabelWidth"
      >
        <el-form-item label="区域" prop="areaId">
          <el-select
            v-model="form.areaId"
            placeholder="请选择区域"
            class="si-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option v-for="a in areaOptions" :key="a.id" :label="a.name" :value="a.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="检查时间" prop="checkTime">
          <el-date-picker
            v-model="form.checkTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            format="YYYY-MM-DD HH:mm"
            class="si-form__control"
            :popper-class="datePopperClass"
          />
        </el-form-item>
        <el-form-item label="检查人" prop="checker">
          <el-select
            v-model="form.checker"
            filterable
            clearable
            placeholder="请选择检查人"
            class="si-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option
              v-for="u in userOptions"
              :key="u.value"
              :label="u.label"
              :value="u.label"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="检查结果" prop="result">
          <el-select
            v-model="form.result"
            class="si-form__control"
            :popper-class="selectPopperClass"
            @change="onResultChange"
          >
            <el-option label="正常" :value="0" />
            <el-option label="异常" :value="1" />
          </el-select>
          <div v-if="form.result !== 1" class="field-hint">选择「异常」后可上传现场照片并评定风险</div>
        </el-form-item>
        <el-form-item v-if="form.result === 1" label="现场照片" class="si-form__item--top">
          <SafeImageUpload
            ref="addImageRef"
            :model-value="form.images"
            tip="异常问题的现场影像凭证（建议上传）"
            @update:model-value="(v) => (form.images = v)"
          />
        </el-form-item>
        <el-form-item label="问题描述" prop="problemDesc" class="si-form__item--top">
          <el-input
            v-model="form.problemDesc"
            type="textarea"
            :rows="3"
            :placeholder="form.result === 1 ? '请描述检查发现的具体问题（必填）' : '正常检查可留空'"
          />
        </el-form-item>

        <template v-if="form.result === 1">
          <div class="app-dialog__section-title">异常项风险评定</div>
          <LecRiskFields
            v-model:l-value="form.lValue"
            v-model:e-value="form.eValue"
            v-model:c-value="form.cValue"
          />
        </template>
      </el-form>
      <template #footer>
        <el-button @click="dlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确认</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="toDangerDlg"
      title="检查转隐患"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetToDangerForm"
    >
      <el-descriptions v-if="toDangerRow" :column="1" border size="small" class="si-to-danger__desc">
        <el-descriptions-item label="区域">{{ toDangerRow.areaName }}</el-descriptions-item>
        <el-descriptions-item label="问题描述">{{ toDangerRow.problemDesc || '—' }}</el-descriptions-item>
        <el-descriptions-item label="检查人">{{ toDangerRow.checker }}</el-descriptions-item>
      </el-descriptions>
      <template v-if="toDangerRow?.images?.length">
        <div class="app-dialog__section-title">检查现场照片（将作为隐患整改前照片）</div>
        <SafeImageUpload :model-value="toDangerRow.images" readonly />
      </template>
      <div class="app-dialog__section-title">隐患等级评定</div>
      <LecRiskFields
        v-model:l-value="toDangerForm.lValue"
        v-model:e-value="toDangerForm.eValue"
        v-model:c-value="toDangerForm.cValue"
      />
      <el-form :model="toDangerForm" :label-width="formLabelWidth" class="si-form si-to-danger__form">
        <el-form-item label="隐患类型">
          <el-select
            v-model="toDangerForm.dangerType"
            class="si-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option v-for="t in DANGER_TYPES" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="责任人">
          <el-select
            v-model="toDangerForm.principal"
            filterable
            clearable
            placeholder="请选择责任人"
            class="si-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option
              v-for="u in userOptions"
              :key="u.value"
              :label="u.label"
              :value="u.label"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="整改期限">
          <el-date-picker
            v-model="toDangerForm.rectifyDeadline"
            type="date"
            value-format="YYYY-MM-DD"
            class="si-form__control"
            :popper-class="datePopperClass"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="toDangerDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitToDanger">确认转隐患</el-button>
      </template>
    </Dialog>

    <InspectionDetailDrawer v-model="imageDetailDlg" :row="imageDetailRow" />
  </el-card>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { Dialog } from '@/components/Dialog'
import { mergeSearchIntoQuery } from '../_searchSchemas'
import { GetUserLists } from '@/api/common'
import {
  safeInspectionAdd,
  safeInspectionToDanger,
  safeConfigAreaList
} from '@/api/safeHealth'
import { flattenAreas, INSPECTION_STATUS, RISK_LABELS, DANGER_TYPES, riskTagType } from '../_shared'
import LecRiskFields from '../components/LecRiskFields.vue'
import SafeImageUpload from '../components/SafeImageUpload.vue'
import InspectionDetailDrawer from './InspectionDetailDrawer.vue'

const dialogWidth = 'calc(640 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(640 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'
const selectPopperClass = 'v-searchbox-select-popper'
const datePopperClass = 'v-searchbox-datepicker-popper'

const tablepage = ref()
const submitting = ref(false)
const areaOptions = ref([])
const userOptions = ref([])
const dlg = ref(false)
const toDangerDlg = ref(false)
const toDangerRow = ref(null)
const imageDetailDlg = ref(false)
const imageDetailRow = ref(null)
const formRef = ref()
const addImageRef = ref()

const defaultDeadline = () => {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const toDangerForm = reactive({
  lValue: 3,
  eValue: 6,
  cValue: 5,
  dangerType: '其他',
  principal: '',
  rectifyDeadline: defaultDeadline()
})

const SEARCH_FIELDS = ['areaId', 'startDate', 'endDate', 'result']
const SEARCH_DEFAULTS = { areaId: null, startDate: '', endDate: '', result: null }

function resultCell(row) {
  const ok = row.result === 0
  return `<span class="si-tag si-tag--${ok ? 'success' : 'danger'}">${ok ? '正常' : '异常'}</span>`
}

function riskLevelCell(row) {
  if (row.result !== 1 || !row.riskLevel) return '<span class="si-muted">—</span>'
  const type = riskTagType(row.riskLevel)
  return `<span class="si-tag si-tag--${type}">${RISK_LABELS[row.riskLevel]}</span>`
}

function statusCell(row) {
  const type = row.status === 1 ? 'success' : 'warning'
  return `<span class="si-tag si-tag--${type}">${INSPECTION_STATUS[row.status] ?? '—'}</span>`
}

function dangerTrackCell(row) {
  if (row.dangerId) return '<span class="si-done">已转隐患</span>'
  if (row.result === 1) return '<span class="si-muted">待转</span>'
  return '<span class="si-muted">—</span>'
}

const tableParams = ref({
  url: '/api/safety/inspection/list',
  requestMethod: 'get',
  pageParam: 'page',
  pageSizeParam: 'size',
  initialPageSize: 20,
  pageList: [10, 20, 50, 100],
  rowNumber: false,
  listQuery: {
    areaId: null,
    startDate: '',
    endDate: '',
    result: null
  },
  toolbar: [
    {
      methods: 'openImageDetail',
      name: '详情',
      type: 'primary'
    },
    {
      methods: 'toDanger',
      name: '转隐患',
      type: 'danger',
      visible: (row) => row.result === 1 && !row.dangerId
    }
  ],
  columns: [
    { name: '检查时间', key: 'checkTime', width: '' },
    { name: '区域', key: 'areaName', width: '' },
    { name: '检查人', key: 'checker', width: '' },
    { name: '检查结果', key: 'result', width: '', formatter: resultCell },
    { name: '风险等级', key: 'riskLevel', width: '', formatter: riskLevelCell },
    {
      name: '问题描述',
      key: 'problemDesc',
      width: '',
      formatter: (row) => row.problemDesc || '—'
    },
    { name: '状态', key: 'status', width: '', formatter: statusCell },
    { name: '隐患', key: 'dangerId', width: '', formatter: dangerTrackCell }
  ]
})

const reloadTable = () => {
  nextTick(() => tablepage.value?.reloadTable())
}

const handleButtonEvent = (row, method) => {
  if (method === 'openImageDetail') openImageDetail(row)
  else if (method === 'toDanger') toDanger(row)
}

const searchList = computed(() => ({
  quck: [
    {
      type: 'select',
      label: '区域',
      key: 'areaId',
      placeholder: '全部',
      isclarable: true,
      options: areaOptions.value.map((a) => ({ label: a.name, value: a.id })),
      default: null
    },
    {
      type: 'date',
      label: '日期起',
      key: 'startDate',
      isclarable: true,
      default: ''
    },
    {
      type: 'date',
      label: '日期止',
      key: 'endDate',
      isclarable: true,
      default: ''
    },
    {
      type: 'select',
      label: '结果',
      key: 'result',
      placeholder: '全部',
      isclarable: true,
      options: [
        { label: '正常', value: 0 },
        { label: '异常', value: 1 }
      ],
      default: null
    }
  ]
}))

const form = reactive({
  planName: '临时检查',
  areaId: null,
  checkTime: '',
  checker: '',
  result: 0,
  problemDesc: '',
  images: [],
  lValue: 3,
  eValue: 6,
  cValue: 5
})

const formRules = {
  areaId: [{ required: true, message: '请选择区域', trigger: 'change' }],
  checkTime: [{ required: true, message: '请选择检查时间', trigger: 'change' }],
  checker: [{ required: true, message: '请选择检查人', trigger: 'change' }],
  result: [{ required: true, message: '请选择检查结果', trigger: 'change' }],
  problemDesc: [
    {
      validator: (_r, v, cb) => {
        if (form.result === 1 && !String(v || '').trim()) cb(new Error('异常时必须填写问题描述'))
        else cb()
      },
      trigger: 'blur'
    }
  ]
}

const onResultChange = () => {
  if (form.result === 0) {
    form.problemDesc = ''
    form.images = []
  }
}

const loadAreas = async () => {
  const res = await safeConfigAreaList()
  areaOptions.value = flattenAreas(res.data || [])
}

const loadUsers = async () => {
  try {
    const res = await GetUserLists(0)
    userOptions.value = Array.isArray(res.data) ? res.data.filter((u) => u.label) : []
  } catch {
    userOptions.value = []
  }
}

const onSearch = (data) => {
  mergeSearchIntoQuery(tableParams.value.listQuery, data, SEARCH_FIELDS, SEARCH_DEFAULTS)
  reloadTable()
}
const onReset = (data) => {
  mergeSearchIntoQuery(tableParams.value.listQuery, data ?? {}, SEARCH_FIELDS, SEARCH_DEFAULTS)
  reloadTable()
}

const nowStr = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

const resetForm = () => {
  Object.assign(form, {
    planName: '临时检查',
    areaId: areaOptions.value[0]?.id ?? null,
    checkTime: nowStr(),
    checker: '',
    result: 0,
    problemDesc: '',
    images: [],
    lValue: 3,
    eValue: 6,
    cValue: 5
  })
  formRef.value?.clearValidate()
  addImageRef.value?.reset()
}

const openAdd = () => {
  resetForm()
  dlg.value = true
}

const submit = async () => {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  if (form.result === 1 && (!form.lValue || !form.eValue || !form.cValue)) {
    ElMessage.warning('异常检查须完成 L/E/C 风险评定')
    return
  }
  submitting.value = true
  try {
    const payload = {
      planName: form.planName,
      areaId: form.areaId,
      checkTime: form.checkTime,
      checker: form.checker,
      result: form.result,
      problemDesc: form.result === 1 ? form.problemDesc.trim() : ''
    }
    if (form.result === 1) {
      payload.lValue = form.lValue
      payload.eValue = form.eValue
      payload.cValue = form.cValue
      payload.images = Array.isArray(form.images) ? [...form.images] : []
    }
    await safeInspectionAdd(payload)
    ElMessage.success('保存成功')
    dlg.value = false
    reloadTable()
  } finally {
    submitting.value = false
  }
}

const resetToDangerForm = () => {
  toDangerRow.value = null
  Object.assign(toDangerForm, {
    lValue: 3,
    eValue: 6,
    cValue: 5,
    dangerType: '其他',
    principal: '',
    rectifyDeadline: defaultDeadline()
  })
}

const openImageDetail = (row) => {
  imageDetailRow.value = row
  imageDetailDlg.value = true
}

const toDanger = (row) => {
  toDangerRow.value = row
  Object.assign(toDangerForm, {
    lValue: row.lValue ?? 3,
    eValue: row.eValue ?? 6,
    cValue: row.cValue ?? 5,
    dangerType: '其他',
    principal: row.checker || '',
    rectifyDeadline: defaultDeadline()
  })
  toDangerDlg.value = true
}

const submitToDanger = async () => {
  if (!toDangerRow.value) return
  if (!toDangerForm.lValue || !toDangerForm.eValue || !toDangerForm.cValue) {
    ElMessage.warning('请完成 L/E/C 隐患等级评定')
    return
  }
  if (!toDangerForm.principal?.trim()) {
    ElMessage.warning('请选择责任人')
    return
  }
  if (!toDangerForm.rectifyDeadline) {
    ElMessage.warning('请选择整改期限')
    return
  }
  submitting.value = true
  try {
    await safeInspectionToDanger(toDangerRow.value.id, {
      lValue: toDangerForm.lValue,
      eValue: toDangerForm.eValue,
      cValue: toDangerForm.cValue,
      dangerType: toDangerForm.dangerType,
      principal: toDangerForm.principal,
      rectifyDeadline: toDangerForm.rectifyDeadline
    })
    ElMessage.success('已转隐患')
    toDangerDlg.value = false
    reloadTable()
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadAreas(), loadUsers()])
})
</script>

<style scoped lang="less">
.page-card {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    border-radius: inherit;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
  }

  :deep(.si-tag) {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(18px, calc(20 * 100vh / var(--design-h)));
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    line-height: 1.2;
    border-radius: calc(4 * 100vw / var(--design-w));
    border: 1px solid transparent;
    white-space: nowrap;
  }

  :deep(.si-tag--success) {
    color: var(--el-color-success);
    background-color: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-8);
  }

  :deep(.si-tag--danger) {
    color: var(--el-color-danger);
    background-color: var(--el-color-danger-light-9);
    border-color: var(--el-color-danger-light-8);
  }

  :deep(.si-tag--warning) {
    color: var(--el-color-warning);
    background-color: var(--el-color-warning-light-9);
    border-color: var(--el-color-warning-light-8);
  }

  :deep(.si-tag--info) {
    color: var(--el-color-info);
    background-color: var(--el-color-info-light-9);
    border-color: var(--el-color-info-light-8);
  }

  :deep(.si-muted) {
    color: var(--el-text-color-placeholder);
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  }

  :deep(.si-done) {
    font-size: max(12px, calc(12 * 100vw / var(--design-w)));
    color: var(--el-color-success);
  }
}

.si-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }

  &__actions {
    display: flex;
    align-items: center;
    margin-top: calc(12 * 100vh / var(--design-h));
  }
}

.si-add-btn {
  --si-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --si-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--si-add-btn-size) !important;
  height: var(--si-add-btn-size) !important;
  min-width: var(--si-add-btn-size) !important;
  padding: var(--si-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}

.field-hint {
  margin-top: calc(4 * 100vh / var(--design-h));
  font-size: max(12px, calc(12 * 100vw / var(--design-w)));
  color: var(--el-color-warning);
  line-height: 1.4;
}

.si-form {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
  --app-control-input-icon-size: calc(14 * 100vw / var(--design-w));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--app-filter-control-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
  }

  :deep(.si-form__control),
  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: var(--app-control-input-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }

  :deep(.el-date-editor.el-input) {
    height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));

    .el-input__wrapper {
      min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
      padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
      border-radius: var(--app-filter-bar-radius);
    }
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item),
  :deep(.el-textarea__inner) {
    font-size: var(--app-control-input-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.el-select__selection) {
    line-height: 1.5;
  }

  :deep(.el-select__caret),
  :deep(.el-select__clear),
  :deep(.el-input__prefix),
  :deep(.el-input__suffix) {
    font-size: var(--app-control-input-icon-size);
    color: #909399;
  }

  :deep(.el-textarea__inner) {
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.si-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }
}

.si-to-danger__desc {
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.si-to-danger__form {
  margin-top: calc(8 * 100vh / var(--design-h));
}
</style>
