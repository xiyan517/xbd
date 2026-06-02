<template>
  <el-drawer
    v-model="drawerVisible"
    title="缺陷登记"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="defect-register-drawer"
    @closed="reset"
  >
    <div class="defect-register-drawer__body">
      <el-form
        ref="formRef"
        class="defect-register-form"
        :model="form"
        :rules="rules"
        :label-width="formLabelWidth"
      >
        <div class="BaseInfo">
          <div class="defect-register-form__section-title">基本信息</div>
          <el-form-item label="设备" prop="EquipmentId">
            <el-select
              v-model="form.EquipmentId"
              filterable
              placeholder="请选择设备（设备档案）"
              popper-class="defect-register-select-popper"
              @change="onEquipmentChange"
            >
              <el-option v-for="e in equipmentOptions" :key="e.value" :label="e.label" :value="e.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="部门" prop="DepartmentId">
            <el-select
              v-model="form.DepartmentId"
              filterable
              placeholder="请选择部门"
              popper-class="defect-register-select-popper"
              @change="onDeptChange"
            >
              <el-option v-for="d in deptOptions" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </el-form-item>
        </div>

        <div class="DefectSection">
          <div class="defect-register-form__section-title">缺陷详情</div>
          <el-form-item label="缺陷信息" prop="DefectInfo">
            <el-input v-model="form.DefectInfo" type="textarea" :rows="4" placeholder="请描述缺陷现象、位置等" />
          </el-form-item>
          <el-form-item label="处理建议" prop="Suggest">
            <el-input v-model="form.Suggest" type="textarea" :rows="3" placeholder="可选填处理建议" />
          </el-form-item>
        </div>

        <div class="UploadSection">
          <div class="defect-register-form__section-title">现场图片</div>
          <div class="defect-register-upload">
            <el-upload
              :key="uploadKey"
              class="defect-register-uploader"
              :action="uploadAction"
              name="file"
              :headers="uploadHeaders"
              list-type="picture-card"
              :on-success="onUploadSuccess"
              :on-error="onUploadError"
              :on-remove="onUploadRemove"
              accept="image/*"
            >
              <el-icon><Plus /></el-icon>
            </el-upload>
            <div class="defect-register-uploader__tip">支持上传缺陷现场照片，可多图</div>
          </div>
        </div>
        <div class="MetaSection">
          <div class="defect-register-form__section-title">登记信息</div>
          <el-descriptions class="defect-meta-descriptions" :column="1" border size="small">
            <el-descriptions-item label="登记人">{{ registerUserDisplay }}</el-descriptions-item>
            <el-descriptions-item label="登记时间">{{ registerTimeDisplay }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <span class="defect-status defect-status--info">
                <i class="defect-status__dot"></i>{{ form.Status || '新登记' }}
              </span>
            </el-descriptions-item>
            <el-descriptions-item label="消除时间">
              <span :class="{ 'defect-meta-descriptions__placeholder': !form.EliminateTime }">
                {{ eliminateTimeDisplay }}
              </span>
            </el-descriptions-item>
          </el-descriptions>
        </div>
       
      </el-form>
    </div>

    <template #footer>
      <div class="defect-register-drawer__footer">
        <el-button @click="drawerVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">提交登记</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { ElMessage,ElDrawer ,ElDescriptions,ElDescriptionsItem} from 'element-plus'
import moment from 'moment'
import http from '@/axios'
import { GetDeptLists } from '@/api/common'
import { SaveDefect } from '@/api/defect'
import { useUserStore } from '@/store/modules/user'

const drawerSize = 'calc(800 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(96 * 100vw / var(--design-w))'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'success'])

const drawerVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const baseUrl = import.meta.env.VITE_API_BASE_PATH
const uploadAction = `${baseUrl}/api/Upload/Upload`

const userStore = useUserStore()
const formRef = ref()
const saving = ref(false)
const equipmentOptions = ref([])
const deptOptions = ref([])
const uploadKey = ref(0)
const imageUrls = ref([])

const uploadHeaders = computed(() => {
  const token = userStore.getToken
  const key = userStore.getTokenKey || 'Authorization'
  if (!token) return {}
  return { [key]: `Bearer ${token}` }
})

const registerUser = computed(() => {
  const u = userStore.getUserInfo
  console.log(u)
  return u?.userInfo.username ?? u?.userInfo.userName ?? u?.userInfo.accountName ?? ''
})

const registerUserDisplay = computed(() => form.RegisterUser || registerUser.value || '—')
const registerTimeDisplay = computed(() => form.RegisterTime || '—')
const eliminateTimeDisplay = computed(() => form.EliminateTime || '消除后由缺陷管理环节填写')

const form = reactive({
  EquipmentId: undefined,
  EquipmentName: '',
  DepartmentId: undefined,
  DepartmentName: '',
  DefectInfo: '',
  Suggest: '',
  RegisterUser: '',
  RegisterTime: '',
  Status: '新登记',
  EliminateTime: '',
  ImageUrls: ''
})

const rules = {
  EquipmentId: [{ required: true, message: '请选择设备', trigger: 'change' }],
  DepartmentId: [{ required: true, message: '请选择部门', trigger: 'change' }],
  DefectInfo: [{ required: true, message: '请填写缺陷信息', trigger: 'blur' }]
}

function syncRegisterMeta() {
  form.RegisterUser = registerUser.value
  form.RegisterTime = moment().format('YYYY-MM-DD HH:mm:ss')
}

function applyEquipmentList(list) {
  equipmentOptions.value = (list || []).map((r) => {
    const name = r.Name ?? r.name ?? ''
    const code = r.Code ?? r.code ?? ''
    const id = r.Id ?? r.id
    return {
      label: `${name}${code ? ' (' + code + ')' : ''}`,
      value: id
    }
  })
}

function parseEquipmentListPayload(raw) {
  if (raw == null || raw === '') return []
  let obj = raw
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (Array.isArray(obj)) return obj
  const rows = obj?.Data ?? obj?.data
  return Array.isArray(rows) ? rows : []
}

function loadEquipment() {
  http
    .post({
      url: '/api/Equipment/GetEquipmentList',
      data: { pageIndex: 1, pageSize: 500, name: '', principalUser: '' }
    })
    .then((res) => {
      if (res.code !== 200) return
      applyEquipmentList(parseEquipmentListPayload(res.data))
    })
    .catch(() => {})
}

function flattenDeptTree(nodes) {
  const out = []
  function walk(arr) {
    for (const n of arr || []) {
      out.push(n)
      if (n.children?.length) walk(n.children)
    }
  }
  walk(nodes)
  return out
}

function loadDept() {
  GetDeptLists()
    .then((res) => {
      if (res.code !== 200 || res.data == null) return
      let rows = res.data
      if (typeof rows === 'string') {
        try {
          rows = JSON.parse(rows)
        } catch {
          return
        }
      }
      const flat = Array.isArray(rows) ? flattenDeptTree(rows) : []
      deptOptions.value = flat.map((item) => ({
        label: item.departName ?? item.DepartName ?? '',
        value: item.id ?? item.Id
      }))
    })
    .catch(() => {})
}

function onEquipmentChange(id) {
  const row = equipmentOptions.value.find((e) => e.value === id)
  form.EquipmentName = row?.label?.split(' (')[0] ?? ''
}

function onDeptChange(id) {
  const row = deptOptions.value.find((d) => d.value === id)
  form.DepartmentName = row?.label ?? ''
}

function parseUploadResponse(response) {
  if (!response) return undefined
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response)
    } catch {
      return undefined
    }
  }
  const url =
    response.data?.fileUrl ??
    response.data?.FileUrl ??
    response.fileUrl ??
    (response.code === 200 ? response.data?.fileUrl : undefined)
  return typeof url === 'string' && url ? url : undefined
}

function onUploadSuccess(response) {
  const url = parseUploadResponse(response)
  if (url) {
    imageUrls.value.push(url)
    form.ImageUrls = imageUrls.value.join(',')
    return
  }
  ElMessage.error(response?.msg || response?.message || '上传失败')
}

function onUploadError() {
  ElMessage.error('上传失败，请检查网络或登录是否过期')
}

function onUploadRemove(file) {
  const url = file?.response?.data?.fileUrl
  if (url) {
    imageUrls.value = imageUrls.value.filter((u) => u !== url)
  } else if (file?.url) {
    imageUrls.value = imageUrls.value.filter((u) => !file.url?.includes(u))
  }
  form.ImageUrls = imageUrls.value.join(',')
}

function submit() {
  formRef.value?.validate((valid) => {
    if (!valid) return
    saving.value = true
    syncRegisterMeta()
    const payload = {
      EquipmentId: form.EquipmentId,
      EquipmentName: form.EquipmentName,
      DepartmentId: form.DepartmentId,
      DepartmentName: form.DepartmentName,
      DefectInfo: form.DefectInfo,
      Suggest: form.Suggest,
      ImageUrls: form.ImageUrls,
      RegisterUser: form.RegisterUser,
      RegisterTime: form.RegisterTime,
      Status: form.Status
    }
    SaveDefect(payload)
      .then((res) => {
        if (res.code === 200) {
          ElMessage.success('登记成功')
          emit('success')
          drawerVisible.value = false
          reset()
        } else {
          ElMessage.error(res.msg || '保存失败')
        }
      })
      .finally(() => {
        saving.value = false
      })
  })
}

function reset() {
  imageUrls.value = []
  uploadKey.value += 1
  form.EquipmentId = undefined
  form.EquipmentName = ''
  form.DepartmentId = undefined
  form.DepartmentName = ''
  form.DefectInfo = ''
  form.Suggest = ''
  form.EliminateTime = ''
  form.ImageUrls = ''
  form.Status = '新登记'
  syncRegisterMeta()
  formRef.value?.resetFields()
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      syncRegisterMeta()
      loadEquipment()
      loadDept()
    }
  }
)

onMounted(() => {
  syncRegisterMeta()
})
</script>

<style lang="less">
.defect-register-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.defect-register-drawer.el-drawer {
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
    font-size: calc(18 * 100vw / var(--design-w));
    font-weight: 600;
    line-height: 1.4;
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

  .defect-register-drawer__footer .el-button {
    --defect-register-drawer-footer-btn-h: calc(38 * 100vh / var(--design-h));
    --defect-register-drawer-footer-btn-font: calc(14 * 100vw / var(--design-w));
    --el-button-size: max(32px, var(--defect-register-drawer-footer-btn-h));
    min-height: max(32px, var(--defect-register-drawer-footer-btn-h)) !important;
    height: auto !important;
    padding: calc(8 * 100vh / var(--design-h)) calc(22 * 100vw / var(--design-w)) !important;
    font-size: var(--defect-register-drawer-footer-btn-font);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);
  }
}

.defect-register-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(6 * 100vh / var(--design-h)) 0 calc(8 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(32px, calc(36 * 100vh / var(--design-h)));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #333333;

    &.is-selected {
      color: var(--el-color-primary);
      font-weight: 500;
      background-color: #eef4ff;
    }

    &.is-disabled {
      color: #c0c4cc;
      cursor: not-allowed;
    }

    &.hover:not(.is-disabled),
    &:hover:not(.is-disabled) {
      background-color: #f5f8fc;
    }
  }

  .el-select-dropdown__empty {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(32px, calc(36 * 100vh / var(--design-h)));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #909399;
  }
}
</style>

<style scoped lang="less">
.defect-register-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.defect-register-drawer__footer {
  display: flex;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));
}

.DefectSection,
.MetaSection,
.UploadSection {
  margin-top: calc(20 * 100vh / var(--design-h));
}

.defect-register-form {
  --defect-register-form-control-width: calc(280 * 100vw / var(--design-w));
  --defect-register-form-label-offset: calc(96 * 100vw / var(--design-w));
  --defect-register-form-font-size: calc(13 * 100vw / var(--design-w));
  --defect-register-form-control-height: calc(32 * 100vh / var(--design-h));
  --defect-register-form-control-min-h: 28px;
  --defect-register-form-input-px: calc(10 * 100vw / var(--design-w));
  --defect-register-form-input-py: calc(6 * 100vh / var(--design-h));

  max-width: calc(480 * 100vw / var(--design-w));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--defect-register-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--defect-register-form-control-width);
    max-width: 100%;
  }

  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 100%;
  }

  :deep(.el-select__wrapper),
  :deep(.el-input__wrapper) {
    min-height: max(var(--defect-register-form-control-min-h), var(--defect-register-form-control-height));
    padding: var(--defect-register-form-input-py) var(--defect-register-form-input-px);
    font-size: var(--defect-register-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item),
  :deep(.el-input__inner),
  :deep(.el-textarea__inner) {
    font-size: var(--defect-register-form-font-size);
    line-height: 1.4;
  }

  :deep(.el-textarea__inner) {
    padding: var(--defect-register-form-input-py) var(--defect-register-form-input-px);
    border-radius: var(--app-filter-bar-radius);
  }

  .MetaSection .defect-meta-descriptions {
    box-sizing: border-box;
    margin-top: calc(4 * 100vh / var(--design-h));
    margin-left: var(--defect-register-form-label-offset);
    margin-bottom: calc(4 * 100vh / var(--design-h));
    width: calc(100% - var(--defect-register-form-label-offset));
    max-width: calc(384 * 100vw / var(--design-w));
    padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    background: rgba(255, 255, 255, 0.72);
    border-radius: calc(8 * 100vw / var(--design-w));

    :deep(.el-descriptions__body) {
      background: transparent;
    }

    :deep(.el-descriptions__label) {
      width: calc(72 * 100vw / var(--design-w));
      min-width: calc(72 * 100vw / var(--design-w));
      font-size: var(--defect-register-form-font-size);
      font-weight: 400;
      line-height: 1.4;
      color: #333333;
      padding: var(--defect-register-form-input-py) calc(8 * 100vw / var(--design-w));
      background: #f5f8fc;
    }

    :deep(.el-descriptions__content) {
      font-size: var(--defect-register-form-font-size);
      line-height: 1.4;
      color: #333333;
      padding: var(--defect-register-form-input-py) var(--defect-register-form-input-px);
      background: rgba(255, 255, 255, 0.85);
      word-break: break-all;
    }

    :deep(.el-descriptions__cell) {
      // padding: 0;
    }

    :deep(.el-descriptions__table) {
      font-size: var(--defect-register-form-font-size);
      border-color: rgba(219, 237, 247, 0.9);
    }

    .defect-status {
      font-size: var(--defect-register-form-font-size);
    }
  }
}

.defect-meta-descriptions__placeholder {
  color: #909399;
}

.defect-status {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  line-height: 1.4;
  white-space: nowrap;

  &__dot {
    flex-shrink: 0;
    width: max(6px, calc(8 * 100vw / var(--design-w)));
    height: max(6px, calc(8 * 100vw / var(--design-w)));
    border-radius: 50%;
    background: currentColor;
    font-style: normal;
  }

  &--info {
    color: var(--el-color-info);
  }
}

.defect-register-form__section-title {
  position: relative;
  display: inline-block;
  padding-left: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(10 * 100vh / var(--design-h));
  font-size: calc(12 * 100vw / var(--design-w));
  font-weight: var(--app-section-title-font-weight);
  line-height: 1.4;
  color: var(--app-section-title-color);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-accent-width);
    height: 1em;
    transform: translateY(-50%);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }
}

.defect-register-upload {
  margin-left: var(--defect-register-form-label-offset, calc(96 * 100vw / var(--design-w)));
  max-width: var(--defect-register-form-control-width, calc(280 * 100vw / var(--design-w)));

  :deep(.el-upload-list) {
    display: flex;
    flex-wrap: wrap;
    gap: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-upload-list--picture-card) {
    margin: 0;
  }
}

.defect-register-uploader {
  :deep(.el-upload-list--picture-card .el-upload-list__item),
  :deep(.el-upload--picture-card) {
    width: calc(100 * 100vw / var(--design-w));
    height: calc(100 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
  }
}

.defect-register-uploader__tip {
  margin-top: calc(8 * 100vh / var(--design-h));
  font-size: calc(12 * 100vw / var(--design-w));
  line-height: 1.5;
  color: #909399;
}
</style>
