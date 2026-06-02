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

    <DangerAddDrawer
      v-model="addDlg"
      :area-options="areaOptions"
      :user-options="userOptions"
      :default-area-id="defaultAreaId()"
      @success="reloadTable"
    />

    <!-- 编辑（新登记） -->
    <Dialog
      v-model="editDlg"
      title="编辑隐患"
      :width="dialogWidthSm"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-form
        ref="editFormRef"
        class="si-form"
        :model="editForm"
        :rules="editRules"
        :label-width="formLabelWidth"
      >
        <el-form-item label="名称" prop="name">
          <el-input v-model="editForm.name" />
        </el-form-item>
        <el-form-item label="责任人" prop="principal">
          <el-select
            v-model="editForm.principal"
            filterable
            class="si-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="整改期限" prop="rectifyDeadline">
          <el-date-picker
            v-model="editForm.rectifyDeadline"
            type="date"
            value-format="YYYY-MM-DD"
            class="si-form__control"
            :popper-class="datePopperClass"
          />
        </el-form-item>
        <el-form-item label="现场照片" class="si-form__item--top">
          <SafeImageUpload v-model="editForm.images" tip="可补充或更新登记现场照片" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitEdit">保存</el-button>
      </template>
    </Dialog>

    <!-- 重评风险（新登记） -->
    <Dialog
      v-model="reassessDlg"
      title="重评风险（LEC）"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <LecRiskFields
        v-model:l-value="reassessForm.lValue"
        v-model:e-value="reassessForm.eValue"
        v-model:c-value="reassessForm.cValue"
      />
      <template #footer>
        <el-button @click="reassessDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitReassess">确定</el-button>
      </template>
    </Dialog>

    <!-- 派发 -->
    <Dialog
      v-model="dispatchDlg"
      title="派发隐患"
      :width="dialogWidthSm"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-form class="si-form" :label-width="formLabelWidthSm">
        <el-form-item label="责任人" required>
          <el-select
            v-model="dispatchPrincipal"
            filterable
            class="si-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.label" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dispatchDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitDispatch">派发</el-button>
      </template>
    </Dialog>

    <!-- 改派 -->
    <Dialog
      v-model="reassignDlg"
      title="改派责任人"
      :width="dialogWidthSm"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-form class="si-form" :label-width="formLabelWidthSm">
        <el-form-item label="新责任人" required>
          <el-select
            v-model="reassignPrincipal"
            filterable
            class="si-form__control"
            :popper-class="selectPopperClass"
          >
            <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.label" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reassignDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitReassign">确定</el-button>
      </template>
    </Dialog>

    <!-- 提交验收 -->
    <Dialog
      v-model="submitDlg"
      title="提交验收"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetSubmitForm"
    >
      <el-form class="si-form" :label-width="formLabelWidth">
        <el-form-item label="整改内容" required class="si-form__item--top">
          <el-input v-model="submitContent" type="textarea" :rows="4" placeholder="请填写整改措施与结果" />
        </el-form-item>
        <el-form-item label="整改后照片" required class="si-form__item--top">
          <SafeImageUpload
            ref="submitImageRef"
            v-model="submitRectifyImages"
            tip="整改完成后的现场照片，作为验收依据（必填至少 1 张）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="submitDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitVerifyRequest">提交</el-button>
      </template>
    </Dialog>

    <!-- 验收 -->
    <Dialog
      v-model="verifyDlg"
      title="隐患验收"
      :width="dialogWidth"
      :max-height="dialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-form class="si-form" :label-width="formLabelWidth">
        <el-form-item v-if="currentRow?.images?.length" label="整改前" class="si-form__item--top">
          <SafeImageUpload :model-value="currentRow.images" readonly />
        </el-form-item>
        <el-form-item v-if="currentRow?.rectifyImages?.length" label="整改后" class="si-form__item--top">
          <SafeImageUpload :model-value="currentRow.rectifyImages" readonly />
        </el-form-item>
        <el-form-item v-if="currentRow?.rectifyContent" label="整改说明" class="si-form__item--top">
          <div class="detail-text">{{ currentRow.rectifyContent }}</div>
        </el-form-item>
        <el-form-item label="结果">
          <el-radio-group v-model="verifyForm.result">
            <el-radio :value="1">通过（已关闭）</el-radio>
            <el-radio :value="2">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="意见" class="si-form__item--top">
          <el-input v-model="verifyForm.opinion" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="verifyDlg = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitVerify">确定</el-button>
      </template>
    </Dialog>

    <DangerDetailDrawer v-model="detailDlg" :row="detailRow" />
  </el-card>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { Dialog } from '@/components/Dialog'
import { mergeSearchIntoQuery } from '../_searchSchemas'
import { GetUserLists } from '@/api/common'
import {
  safeDangerUpdate,
  safeDangerDispatch,
  safeDangerStartRectify,
  safeDangerSubmitVerify,
  safeDangerVerify,
  safeDangerReRectify,
  safeDangerReassign,
  safeConfigAreaList
} from '@/api/safeHealth'
import { RISK_LABELS, DANGER_STATUS, riskTagType, flattenAreas } from '../_shared'
import LecRiskFields from '../components/LecRiskFields.vue'
import SafeImageUpload from '../components/SafeImageUpload.vue'
import DangerDetailDrawer from './DangerDetailDrawer.vue'
import DangerAddDrawer from './DangerAddDrawer.vue'

const route = useRoute()

const dialogWidth = 'calc(640 * 100vw / var(--design-w))'
const dialogWidthSm = 'calc(480 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(640 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'
const formLabelWidthSm = 'calc(88 * 100vw / var(--design-w))'
const selectPopperClass = 'v-searchbox-select-popper'
const datePopperClass = 'v-searchbox-datepicker-popper'

const tablepage = ref()
const submitting = ref(false)
const areaOptions = ref([])
const userOptions = ref([])
const currentRow = ref(null)

const addDlg = ref(false)
const editDlg = ref(false)
const reassessDlg = ref(false)
const dispatchDlg = ref(false)
const reassignDlg = ref(false)
const submitDlg = ref(false)
const verifyDlg = ref(false)
const detailDlg = ref(false)
const detailRow = ref(null)
const submitImageRef = ref()

const editFormRef = ref()
const dispatchPrincipal = ref('')
const reassignPrincipal = ref('')
const submitContent = ref('')
const submitRectifyImages = ref([])

const SEARCH_FIELDS = ['status', 'areaId', 'riskLevel']
const defaultAreaId = () => (route.query.areaId ? Number(route.query.areaId) : null)
const SEARCH_DEFAULTS = () => ({
  status: null,
  areaId: defaultAreaId(),
  riskLevel: null
})

function riskLevelCell(row) {
  if (!row.riskLevel) return '<span class="si-muted">—</span>'
  const type = riskTagType(row.riskLevel) || 'info'
  return `<span class="si-tag si-tag--${type}">${RISK_LABELS[row.riskLevel]}</span>`
}

function statusCell(row) {
  const typeMap = { 0: 'info', 1: 'warning', 2: 'warning', 3: 'warning', 4: 'success', 5: 'danger' }
  const type = typeMap[row.status] ?? 'info'
  return `<span class="si-tag si-tag--${type}">${DANGER_STATUS[row.status] ?? '—'}</span>`
}

const tableParams = ref({
  url: '/api/safety/danger/list',
  requestMethod: 'get',
  pageParam: 'page',
  pageSizeParam: 'size',
  initialPageSize: 20,
  pageList: [10, 20, 50, 100],
  rowNumber: false,
  listQuery: {
    status: null,
    areaId: defaultAreaId(),
    riskLevel: null
  },
  /** 操作列宽度按各状态下实际可见按钮估算（见 TablePage toolbarWidth） */
  toolbarWidthSampleRows: [
    { status: 0 },
    { status: 1 },
    { status: 2 },
    { status: 3 },
    { status: 4 },
    { status: 5 }
  ],
  toolbar: [
    { methods: 'openDetail', name: '详情', type: 'primary' },
    { methods: 'dispatch', name: '派发', type: 'primary', visible: (row) => row.status === 0 },
    { methods: 'openEdit', name: '编辑', type: 'warning', visible: (row) => row.status === 0 },
    { methods: 'openReassess', name: '重评', type: 'warning', visible: (row) => row.status === 0 },
    { methods: 'startRectify', name: '开始整改', type: 'success', visible: (row) => row.status === 1 },
    { methods: 'openReassign', name: '改派', type: 'info', visible: (row) => [1, 2, 5].includes(row.status) },
    { methods: 'openSubmit', name: '提交验收', type: 'success', visible: (row) => row.status === 2 },
    { methods: 'openVerify', name: '验收', type: 'success', visible: (row) => row.status === 3 },
    { methods: 'reRectify', name: '重新整改', type: 'danger', visible: (row) => row.status === 5 }
  ],
  columns: [
    { name: '编号', key: 'dangerNo', width: '' },
    { name: '名称', key: 'name', width: '' },
    { name: '区域', key: 'areaName', width: '' },
    { name: '设备编号', key: 'deviceCode', width: '' },
    { name: '风险值 D', key: 'dValue', width: '' },
    { name: '风险等级', key: 'riskLevel', width: '', formatter: riskLevelCell },
    { name: '责任人', key: 'principal', width: '' },
    { name: '整改期限', key: 'rectifyDeadline', width: '' },
    { name: '状态', key: 'status', width: '', formatter: statusCell }
  ]
})

const searchList = computed(() => ({
  quck: [
    {
      type: 'select',
      label: '状态',
      key: 'status',
      placeholder: '全部',
      isclarable: true,
      options: Object.entries(DANGER_STATUS).map(([value, label]) => ({
        label,
        value: Number(value)
      })),
      default: null
    },
    {
      type: 'select',
      label: '区域',
      key: 'areaId',
      placeholder: '全部',
      isclarable: true,
      options: areaOptions.value.map((a) => ({ label: a.name, value: a.id })),
      default: defaultAreaId()
    },
    {
      type: 'select',
      label: '风险等级',
      key: 'riskLevel',
      placeholder: '全部',
      isclarable: true,
      options: Object.entries(RISK_LABELS).map(([value, label]) => ({
        label,
        value: Number(value)
      })),
      default: null
    }
  ]
}))

const editForm = reactive({ id: null, name: '', principal: '', rectifyDeadline: '', images: [] })
const reassessForm = reactive({ id: null, lValue: 3, eValue: 6, cValue: 5 })
const verifyForm = reactive({ result: 1, opinion: '' })

const editRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  principal: [{ required: true, message: '请选择责任人', trigger: 'change' }],
  rectifyDeadline: [{ required: true, message: '请选择整改期限', trigger: 'change' }]
}

const reloadTable = () => {
  nextTick(() => tablepage.value?.reloadTable())
}

const handleButtonEvent = (row, method) => {
  if (method === 'openDetail') openDetail(row)
  else if (method === 'dispatch') dispatch(row)
  else if (method === 'openEdit') openEdit(row)
  else if (method === 'openReassess') openReassess(row)
  else if (method === 'startRectify') startRectify(row)
  else if (method === 'openReassign') openReassign(row)
  else if (method === 'openSubmit') openSubmit(row)
  else if (method === 'openVerify') openVerify(row)
  else if (method === 'reRectify') reRectify(row)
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
  mergeSearchIntoQuery(tableParams.value.listQuery, data, SEARCH_FIELDS, SEARCH_DEFAULTS())
  reloadTable()
}
const onReset = (data) => {
  mergeSearchIntoQuery(tableParams.value.listQuery, data ?? {}, SEARCH_FIELDS, SEARCH_DEFAULTS())
  reloadTable()
}

const openAdd = () => {
  addDlg.value = true
}

const resetSubmitForm = () => {
  submitContent.value = ''
  submitRectifyImages.value = []
  submitImageRef.value?.reset()
}

const openDetail = (row) => {
  detailRow.value = row
  detailDlg.value = true
}

const openEdit = (row) => {
  Object.assign(editForm, {
    id: row.id,
    name: row.name,
    principal: row.principal,
    rectifyDeadline: row.rectifyDeadline,
    images: Array.isArray(row.images) ? [...row.images] : []
  })
  editDlg.value = true
}

const submitEdit = async () => {
  const ok = await editFormRef.value?.validate().catch(() => false)
  if (!ok) return
  submitting.value = true
  try {
    await safeDangerUpdate(editForm.id, {
      name: editForm.name,
      principal: editForm.principal,
      rectifyDeadline: editForm.rectifyDeadline,
      images: editForm.images
    })
    ElMessage.success('已保存')
    editDlg.value = false
    reloadTable()
  } finally {
    submitting.value = false
  }
}

const openReassess = (row) => {
  currentRow.value = row
  Object.assign(reassessForm, {
    id: row.id,
    lValue: row.lValue ?? 3,
    eValue: row.eValue ?? 6,
    cValue: row.cValue ?? 5
  })
  reassessDlg.value = true
}

const submitReassess = async () => {
  submitting.value = true
  try {
    await safeDangerUpdate(reassessForm.id, {
      lValue: reassessForm.lValue,
      eValue: reassessForm.eValue,
      cValue: reassessForm.cValue
    })
    ElMessage.success('风险已重评')
    reassessDlg.value = false
    reloadTable()
  } finally {
    submitting.value = false
  }
}

const dispatch = (row) => {
  currentRow.value = row
  dispatchPrincipal.value = row.principal || ''
  dispatchDlg.value = true
}

const submitDispatch = async () => {
  if (!dispatchPrincipal.value) {
    ElMessage.warning('请选择责任人')
    return
  }
  submitting.value = true
  try {
    await safeDangerDispatch(currentRow.value.id, { principal: dispatchPrincipal.value })
    ElMessage.success('已派发')
    dispatchDlg.value = false
    reloadTable()
  } finally {
    submitting.value = false
  }
}

const startRectify = async (row) => {
  await ElMessageBox.confirm('确认开始整改？', '提示', { type: 'info' })
  await safeDangerStartRectify(row.id)
  ElMessage.success('已进入整改中')
  reloadTable()
}

const openReassign = (row) => {
  currentRow.value = row
  reassignPrincipal.value = row.principal || ''
  reassignDlg.value = true
}

const submitReassign = async () => {
  if (!reassignPrincipal.value) {
    ElMessage.warning('请选择新责任人')
    return
  }
  submitting.value = true
  try {
    await safeDangerReassign(currentRow.value.id, { principal: reassignPrincipal.value })
    ElMessage.success('已改派')
    reassignDlg.value = false
    reloadTable()
  } finally {
    submitting.value = false
  }
}

const openSubmit = (row) => {
  currentRow.value = row
  resetSubmitForm()
  submitDlg.value = true
}

const submitVerifyRequest = async () => {
  if (!submitContent.value.trim()) {
    ElMessage.warning('请填写整改内容')
    return
  }
  if (!submitRectifyImages.value.length) {
    ElMessage.warning('请上传至少一张整改后照片')
    return
  }
  submitting.value = true
  try {
    await safeDangerSubmitVerify(currentRow.value.id, {
      rectifyContent: submitContent.value.trim(),
      rectifyImages: submitRectifyImages.value
    })
    ElMessage.success('已提交验收')
    submitDlg.value = false
    reloadTable()
  } finally {
    submitting.value = false
  }
}

const openVerify = (row) => {
  currentRow.value = row
  verifyForm.result = 1
  verifyForm.opinion = ''
  verifyDlg.value = true
}

const submitVerify = async () => {
  submitting.value = true
  try {
    await safeDangerVerify(currentRow.value.id, { ...verifyForm })
    verifyDlg.value = false
    ElMessage.success(verifyForm.result === 1 ? '验收通过，隐患已关闭' : '已驳回，请重新整改')
    reloadTable()
  } finally {
    submitting.value = false
  }
}

const reRectify = async (row) => {
  await ElMessageBox.confirm('确认重新进入整改？', '提示', { type: 'warning' })
  await safeDangerReRectify(row.id)
  ElMessage.success('已重新整改')
  reloadTable()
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

.detail-text {
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  line-height: 1.6;
  color: var(--el-text-color-regular);
  white-space: pre-wrap;
}
</style>
