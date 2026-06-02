<template>
  <el-drawer
    v-model="drawerVisible"
    :title="drawerTitle"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="defect-info-drawer"
    @closed="onDrawerClosed"
  >
    <div v-if="detail" class="defect-info-drawer__body">
      <el-scrollbar class="defect-info-drawer__scroll">
        <el-descriptions title="缺陷信息" :column="1" border size="small" class="mb-4">
          <el-descriptions-item label="缺陷编号">{{ detail.Code || detail.Id || '—' }}</el-descriptions-item>
          <el-descriptions-item label="设备名称">{{ detail.EquipmentName || '—' }}</el-descriptions-item>
          <el-descriptions-item label="部门">{{ detail.DepartmentName || '—' }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusTagType(detail.Status)">{{ detail.Status || '—' }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="缺陷描述">{{ detail.DefectInfo || '—' }}</el-descriptions-item>
          <el-descriptions-item label="处理建议">{{ detail.Suggest || '—' }}</el-descriptions-item>
          <el-descriptions-item label="登记人">{{ detail.RegisterUser || '—' }}</el-descriptions-item>
          <el-descriptions-item label="登记时间">{{ fmt(detail.RegisterTime) }}</el-descriptions-item>
          <el-descriptions-item label="现场图片">
            <div v-if="picList.length" class="pic-row">
              <el-image
                v-for="(src, i) in picList"
                :key="i"
                :src="baseUrl + src"
                :preview-src-list="picList.map((s) => baseUrl + s)"
                fit="cover"
                class="thumb"
                preview-teleported
              />
            </div>
            <span v-else>—</span>
          </el-descriptions-item>
        </el-descriptions>

        <el-descriptions title="整改信息" :column="1" border size="small" class="mb-4">
          <el-descriptions-item label="整改责任人">{{ detail.RectifyPersonName || detail.RectifyUser || '—' }}</el-descriptions-item>
          <el-descriptions-item label="整改说明">{{ detail.RectifyContent || '—' }}</el-descriptions-item>
          <el-descriptions-item label="整改完成时间">{{ fmt(detail.RectifyTime) }}</el-descriptions-item>
          <el-descriptions-item label="整改后图片">
            <div v-if="rectifyPicList.length" class="pic-row">
              <el-image
                v-for="(src, i) in rectifyPicList"
                :key="i"
                :src="baseUrl + src"
                :preview-src-list="rectifyPicList.map((s) => baseUrl + s)"
                fit="cover"
                class="thumb"
                preview-teleported
              />
            </div>
            <span v-else>—</span>
          </el-descriptions-item>
        </el-descriptions>

        <el-descriptions title="验收信息" :column="1" border size="small" class="mb-4">
          <el-descriptions-item label="验收意见">{{ detail.AcceptOpinion || detail.EliminateRemark || '—' }}</el-descriptions-item>
          <el-descriptions-item label="验收/消除操作人">{{ detail.EliminateUser || '—' }}</el-descriptions-item>
          <el-descriptions-item label="消除时间">{{ fmt(detail.EliminateTime) }}</el-descriptions-item>
        </el-descriptions>
      </el-scrollbar>
    </div>

    <template #footer>
      <div v-if="detail && hasWorkflowActions" class="defect-info-drawer__footer">
        <template v-if="canAssign">
          <el-button type="primary" @click="openAssignDlg">派发整改</el-button>
        </template>
        <template v-if="canRectify">
          <el-button type="primary" @click="openCompleteDlg">完成整改</el-button>
        </template>
        <template v-if="canAccept">
          <el-button type="success" @click="openAcceptPassDlg">验收通过</el-button>
          <el-button type="warning" @click="openRejectDlg">验收不通过</el-button>
        </template>
      </div>
    </template>

    <Dialog
      v-model="assignDlgVisible"
      title="派发整改"
      :width="assignDialogWidth"
      :max-height="workflowDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @open="loadRectifyCandidates"
    >
      <el-select
        v-model="assignUserId"
        filterable
        placeholder="选择整改人"
        class="defect-workflow-form__control"
        popper-class="defect-workflow-select-popper"
      >
        <el-option v-for="u in rectifyCandidates" :key="u.id" :label="u.userName || u.UserName" :value="u.id ?? u.Id" />
      </el-select>
      <template #footer>
        <el-button @click="assignDlgVisible = false">取消</el-button>
        <el-button type="primary" :loading="workflowLoading" @click="submitAssign">确定</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="completeDlgVisible"
      title="完成整改"
      :width="completeDialogWidth"
      :max-height="workflowDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      @closed="resetCompleteForm"
    >
      <el-form class="defect-workflow-form" :label-width="workflowFormLabelWidth">
        <el-form-item label="整改说明">
          <el-input v-model="completeRectifyContent" type="textarea" :rows="4" placeholder="请填写整改说明" />
        </el-form-item>
        <el-form-item label="整改后图片">
          <el-upload
            class="defect-workflow-uploader"
            :action="uploadAction"
            name="file"
            :headers="uploadHeaders"
            list-type="picture-card"
            :on-success="onRectifyUploadOk"
            :on-error="onRectifyUploadErr"
            :on-remove="onRectifyUploadRemove"
            accept="image/*"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="completeDlgVisible = false">取消</el-button>
        <el-button type="primary" :loading="workflowLoading" @click="submitComplete">提交</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="acceptPassDlgVisible"
      title="验收通过"
      :width="opinionDialogWidth"
      :max-height="workflowDialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <div class="defect-workflow-opinion">
        <el-input v-model="acceptOpinion" type="textarea" :rows="4" placeholder="填写验收意见" />
      </div>
      <template #footer>
        <el-button @click="acceptPassDlgVisible = false">取消</el-button>
        <el-button type="primary" :loading="workflowLoading" @click="submitAcceptPass">确认通过</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="rejectDlgVisible"
      title="验收不通过（退回整改）"
      :width="opinionDialogWidth"
      :max-height="workflowDialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <div class="defect-workflow-opinion">
        <el-input v-model="rejectOpinion" type="textarea" :rows="4" placeholder="填写退回原因 / 验收意见" />
      </div>
      <template #footer>
        <el-button @click="rejectDlgVisible = false">取消</el-button>
        <el-button type="warning" :loading="workflowLoading" @click="submitReject">退回整改中</el-button>
      </template>
    </Dialog>
  </el-drawer>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { ElMessage,ElDrawer,ElDescriptions,ElDescriptionsItem} from 'element-plus'
import moment from 'moment'
import { Dialog } from '@/components/Dialog'
import { GetDefectDetail, GetRectifyCandidates, SaveDefectWorkflow } from '@/api/defect'
import { useUserStore } from '@/store/modules/user'
import { hasDefectMenuJur, JUR } from '@/utils/menuJur'

const drawerSize = 'calc(800 * 100vw / var(--design-w))'
const assignDialogWidth = 'calc(420 * 100vw / var(--design-w))'
const completeDialogWidth = 'calc(520 * 100vw / var(--design-w))'
const opinionDialogWidth = 'calc(480 * 100vw / var(--design-w))'
const workflowDialogMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const workflowFormLabelWidth = 'calc(100 * 100vw / var(--design-w))'

const emit = defineEmits(['updated'])

const baseUrl = import.meta.env.VITE_API_BASE_PATH
const uploadAction = `${baseUrl}/api/Upload/Upload`

const userStore = useUserStore()
const drawerVisible = ref(false)
const detail = ref(null)

const assignDlgVisible = ref(false)
const assignUserId = ref()
const rectifyCandidates = ref([])
const completeDlgVisible = ref(false)
const completeRectifyContent = ref('')
const completeRectifyUrls = ref([])
const acceptPassDlgVisible = ref(false)
const acceptOpinion = ref('')
const rejectDlgVisible = ref(false)
const rejectOpinion = ref('')
const workflowLoading = ref(false)

const uploadHeaders = computed(() => {
  const token = userStore.getToken
  const key = userStore.getTokenKey || 'Authorization'
  if (!token) return {}
  return { [key]: `Bearer ${token}` }
})

const drawerTitle = computed(() => {
  const name = detail.value?.EquipmentName
  return name ? `缺陷详情 - ${name}` : '缺陷详情'
})

const picList = computed(() => splitUrls(detail.value?.ImageUrls))
const rectifyPicList = computed(() => splitUrls(detail.value?.RectifyImages))

const currentUserId = computed(() => {
  const u = userStore.getUserInfo?.userInfo ?? userStore.getUserInfo
  const id = u?.id ?? u?.Id
  return id != null ? Number(id) : undefined
})

const canAssign = computed(
  () =>
    detail.value?.Status === '新登记' &&
    hasDefectMenuJur(
      userStore.getJurKeys,
      JUR.EDIT,
      userStore.getRoleRouters,
      userStore.getUserInfo
    )
)

const canRectify = computed(() => {
  if (detail.value?.Status !== '整改中') return false
  const assignee = detail.value?.RectifyPersonId ?? detail.value?.rectifyPersonId
  return assignee != null && currentUserId.value != null && Number(assignee) === currentUserId.value
})

const canAccept = computed(
  () =>
    detail.value?.Status === '待验收' &&
    hasDefectMenuJur(
      userStore.getJurKeys,
      JUR.APPROVE,
      userStore.getRoleRouters,
      userStore.getUserInfo
    )
)

const hasWorkflowActions = computed(() => canAssign.value || canRectify.value || canAccept.value)

function splitUrls(raw) {
  if (!raw) return []
  return String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function fmt(v) {
  if (!v) return '—'
  return moment(v).isValid() ? moment(v).format('YYYY-MM-DD HH:mm:ss') : String(v)
}

function statusTagType(s) {
  if (s === '新登记') return 'info'
  if (s === '整改中') return 'warning'
  if (s === '待验收') return 'primary'
  if (s === '已消除') return 'success'
  return undefined
}

function unwrapApiData(data) {
  if (data == null || data === '') return null
  if (typeof data === 'string') {
    try {
      return JSON.parse(data)
    } catch {
      return null
    }
  }
  return data
}

function open(row) {
  const id = row?.Id ?? row?.id
  if (!id) {
    detail.value = row ? { ...row } : null
    drawerVisible.value = true
    return
  }
  GetDefectDetail(id)
    .then((res) => {
      if (res.code === 200) {
        const d = unwrapApiData(res.data)
        detail.value = d ?? { ...row }
        if (!d && res.msg) ElMessage.warning(res.msg)
      } else {
        detail.value = { ...row }
        if (res.msg) ElMessage.warning(res.msg)
      }
      drawerVisible.value = true
    })
    .catch(() => {
      detail.value = { ...row }
      drawerVisible.value = true
    })
}

function onDrawerClosed() {
  detail.value = null
}

function loadRectifyCandidates() {
  GetRectifyCandidates().then((res) => {
    if (res.code !== 200) return
    let rows = unwrapApiData(res.data)
    if (typeof rows === 'string') {
      try {
        rows = JSON.parse(rows)
      } catch {
        rows = []
      }
    }
    rectifyCandidates.value = Array.isArray(rows) ? rows : []
  })
}

function openAssignDlg() {
  assignUserId.value = undefined
  assignDlgVisible.value = true
}

function openCompleteDlg() {
  completeRectifyContent.value = ''
  completeRectifyUrls.value = []
  completeDlgVisible.value = true
}

function resetCompleteForm() {
  completeRectifyUrls.value = []
}

function openAcceptPassDlg() {
  acceptOpinion.value = ''
  acceptPassDlgVisible.value = true
}

function openRejectDlg() {
  rejectOpinion.value = ''
  rejectDlgVisible.value = true
}

function parseUploadFileUrl(response) {
  if (!response) return undefined
  let r = response
  if (typeof r === 'string') {
    try {
      r = JSON.parse(r)
    } catch {
      return undefined
    }
  }
  const url = r.data?.fileUrl ?? r.data?.FileUrl ?? r.fileUrl
  return typeof url === 'string' && url ? url : undefined
}

function onRectifyUploadOk(response) {
  const url = parseUploadFileUrl(response)
  if (url) {
    completeRectifyUrls.value.push(url)
    return
  }
  ElMessage.error(response?.msg || response?.message || '上传失败')
}

function onRectifyUploadErr() {
  ElMessage.error('上传失败，请检查网络或登录是否过期')
}

function onRectifyUploadRemove(file) {
  const url = file?.response?.data?.fileUrl
  if (url) {
    completeRectifyUrls.value = completeRectifyUrls.value.filter((u) => u !== url)
  }
}

function submitAssign() {
  const id = detail.value?.Id ?? detail.value?.id
  if (!id) return
  if (!assignUserId.value) {
    ElMessage.warning('请选择整改人')
    return
  }
  workflowLoading.value = true
  SaveDefectWorkflow({
    Id: id,
    WorkflowAction: 'AssignRectify',
    RectifyPersonId: assignUserId.value
  })
    .then((res) => {
      if (res.code === 200) {
        ElMessage.success('已派发整改')
        assignDlgVisible.value = false
        const d = unwrapApiData(res.data)
        if (d) detail.value = d
        emit('updated')
      } else if (res.msg) ElMessage.error(res.msg)
    })
    .finally(() => {
      workflowLoading.value = false
    })
}

function submitComplete() {
  const id = detail.value?.Id ?? detail.value?.id
  if (!id) return
  workflowLoading.value = true
  SaveDefectWorkflow({
    Id: id,
    WorkflowAction: 'CompleteRectify',
    RectifyContent: completeRectifyContent.value,
    RectifyImages: completeRectifyUrls.value.join(',')
  })
    .then((res) => {
      if (res.code === 200) {
        ElMessage.success('已提交整改，待验收')
        completeDlgVisible.value = false
        const d = unwrapApiData(res.data)
        if (d) detail.value = d
        emit('updated')
      } else if (res.msg) ElMessage.error(res.msg)
    })
    .finally(() => {
      workflowLoading.value = false
    })
}

function submitAcceptPass() {
  const id = detail.value?.Id ?? detail.value?.id
  if (!id) return
  workflowLoading.value = true
  SaveDefectWorkflow({
    Id: id,
    WorkflowAction: 'AcceptPass',
    AcceptOpinion: acceptOpinion.value
  })
    .then((res) => {
      if (res.code === 200) {
        ElMessage.success('验收通过，已消除')
        acceptPassDlgVisible.value = false
        const d = unwrapApiData(res.data)
        if (d) detail.value = d
        emit('updated')
      } else if (res.msg) ElMessage.error(res.msg)
    })
    .finally(() => {
      workflowLoading.value = false
    })
}

function submitReject() {
  const id = detail.value?.Id ?? detail.value?.id
  if (!id) return
  workflowLoading.value = true
  SaveDefectWorkflow({
    Id: id,
    WorkflowAction: 'AcceptReject',
    AcceptOpinion: rejectOpinion.value
  })
    .then((res) => {
      if (res.code === 200) {
        ElMessage.warning('已退回整改中')
        rejectDlgVisible.value = false
        const d = unwrapApiData(res.data)
        if (d) detail.value = d
        emit('updated')
      } else if (res.msg) ElMessage.error(res.msg)
    })
    .finally(() => {
      workflowLoading.value = false
    })
}

defineExpose({
  open
})
</script>

<style lang="less">
.defect-info-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.defect-info-drawer.el-drawer {
  .el-drawer__header,
  .el-drawer__body,
  .el-drawer__footer {
    background: transparent;
  }

  .el-drawer__header {
    margin-bottom: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(12 * 100vh / var(--design-h));
  }

  .el-drawer__title {
    font-size: max(17px, calc(19 * 100vw / var(--design-w)));
    line-height: max(24px, calc(26 * 100vh / var(--design-h)));
    font-weight: 600;
    color: #000000;
  }

  .el-drawer__body {
    display: flex;
    flex-direction: column;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow: hidden;
  }

  .el-drawer__footer {
    padding: calc(14 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    border-top: 1px solid rgba(219, 237, 247, 0.9);
  }

  .defect-info-drawer__footer .el-button {
    --defect-info-drawer-footer-btn-h: calc(38 * 100vh / var(--design-h));
    --defect-info-drawer-footer-btn-font: max(14px, calc(15 * 100vw / var(--design-w)));
    --defect-info-drawer-footer-btn-line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    --el-button-size: max(32px, var(--defect-info-drawer-footer-btn-h));
    min-height: max(32px, var(--defect-info-drawer-footer-btn-h)) !important;
    height: auto !important;
    padding: calc(8 * 100vh / var(--design-h)) calc(22 * 100vw / var(--design-w)) !important;
    font-size: var(--defect-info-drawer-footer-btn-font);
    line-height: var(--defect-info-drawer-footer-btn-line-height);
    border-radius: var(--app-filter-bar-radius);
  }
}

.defect-workflow-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(8 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(34px, calc(38 * 100vh / var(--design-h)));
    margin: calc(2 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    color: #333333;
    border-radius: calc(4 * 100vw / var(--design-w));

    &.is-selected {
      color: var(--el-color-primary);
      font-weight: 500;
      background-color: #eef4ff;
    }

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
    }
  }

  .el-select-dropdown__empty {
    box-sizing: border-box;
    min-height: max(34px, calc(38 * 100vh / var(--design-h)));
    margin: calc(2 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w))
      calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    color: #909399;
  }
}
</style>

<style scoped lang="less">
.defect-info-drawer__body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  --defect-info-desc-font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  --defect-info-desc-line-height: max(20px, calc(22 * 100vh / var(--design-h)));
  --defect-info-desc-title-font-size: max(13px, calc(13 * 100vw / var(--design-w)));
  --defect-info-desc-title-line-height: max(18px, calc(20 * 100vh / var(--design-h)));
  --defect-info-desc-label-width: max(104px, calc(132 * 100vw / var(--design-w)));
  --defect-info-desc-cell-py: calc(7 * 100vh / var(--design-h));
  --defect-info-desc-cell-px: calc(10 * 100vw / var(--design-w));
  --defect-info-desc-tag-font-size: max(13px, calc(13 * 100vw / var(--design-w)));
  --defect-info-desc-tag-line-height: max(18px, calc(20 * 100vh / var(--design-h)));
}

.defect-info-drawer__scroll {
  height: 100%;
}

.defect-info-drawer__footer {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w));
}

.mb-4 {
  margin-bottom: calc(16 * 100vh / var(--design-h));
}

:deep(.el-descriptions.el-descriptions--small) {
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.72);
  border-radius: calc(8 * 100vw / var(--design-w));
  box-sizing: border-box;
  font-size: var(--defect-info-desc-font-size);

  .el-descriptions__title {
    font-size: var(--defect-info-desc-title-font-size);
    line-height: var(--defect-info-desc-title-line-height);
    font-weight: var(--app-section-title-font-weight);
    color: var(--app-section-title-color);
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  .el-descriptions__label {
    width: var(--defect-info-desc-label-width);
    min-width: var(--defect-info-desc-label-width);
    font-size: var(--defect-info-desc-font-size) !important;
    line-height: var(--defect-info-desc-line-height);
    font-weight: 400;
    color: #333333;
    padding: var(--defect-info-desc-cell-py) calc(8 * 100vw / var(--design-w));
    background: #f5f8fc;
  }

  .el-descriptions__content {
    font-size: var(--defect-info-desc-font-size) !important;
    line-height: var(--defect-info-desc-line-height);
    color: #333333;
    padding: var(--defect-info-desc-cell-py) var(--defect-info-desc-cell-px);
    background: rgba(255, 255, 255, 0.85);
    word-break: break-all;
  }

  .el-descriptions__cell {
    padding: 0;
    font-size: var(--defect-info-desc-font-size);
    line-height: var(--defect-info-desc-line-height);
  }

  .el-descriptions__table {
    font-size: var(--defect-info-desc-font-size);
    line-height: var(--defect-info-desc-line-height);
    border-color: rgba(219, 237, 247, 0.9);
  }

  .el-tag {
    height: auto;
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    font-size: var(--defect-info-desc-tag-font-size) !important;
    line-height: var(--defect-info-desc-tag-line-height);
  }
}

.pic-row {
  display: flex;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
}

.thumb {
  width: calc(72 * 100vw / var(--design-w));
  height: calc(72 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
}

.defect-workflow-form__control {
  width: 100%;
}

.defect-workflow-form {
  :deep(.el-form-item) {
    align-items: flex-start;
    margin-bottom: calc(14 * 100vh / var(--design-h));
  }

  :deep(.el-form-item__label) {
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    color: #333333;
    padding-top: calc(6 * 100vh / var(--design-h));
  }

  :deep(.el-textarea__inner) {
    min-height: max(88px, calc(100 * 100vh / var(--design-h)));
    padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    border-radius: var(--app-filter-bar-radius);
  }
}

.defect-workflow-opinion {
  :deep(.el-textarea__inner) {
    min-height: max(88px, calc(100 * 100vh / var(--design-h)));
    padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    font-size: max(13px, calc(14 * 100vw / var(--design-w)));
    line-height: max(20px, calc(22 * 100vh / var(--design-h)));
    border-radius: var(--app-filter-bar-radius);
  }
}

.defect-workflow-uploader {
  :deep(.el-upload-list) {
    display: flex;
    flex-wrap: wrap;
    gap: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-upload-list--picture-card) {
    margin: 0;
  }

  :deep(.el-upload-list--picture-card .el-upload-list__item),
  :deep(.el-upload--picture-card) {
    width: calc(100 * 100vw / var(--design-w));
    height: calc(100 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
  }
}
</style>
