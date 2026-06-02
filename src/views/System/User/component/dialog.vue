<template>
  <Dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    class="user-dialog"
    :width="dialogWidth"
    align-center
    destroy-on-close
    append-to-body
    @closed="onClosed"
  >
    <el-form
      ref="formRef"
      class="user-dialog-form"
      :model="form"
      :label-width="formLabelWidth"
      :rules="rules"
    >
      <el-form-item label="账户" prop="accountName">
        <el-input v-model="form.accountName" placeholder="请输入账号" />
      </el-form-item>
      <el-form-item label="密码" prop="pwd">
        <el-input
          v-model="form.pwd"
          type="password"
          show-password
          :placeholder="isCreate ? '请输入密码' : '留空则不修改'"
        />
      </el-form-item>
      <el-form-item label="角色" prop="roleId">
        <el-select
          v-model="form.roleId"
          class="user-dialog-form__control"
          :popper-class="selectPopperClass"
          placeholder="请选择角色"
          @change="handleRoleChange"
        >
          <el-option v-for="item in roleOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="真实名称" prop="userName">
        <el-input v-model="form.userName" placeholder="请输入真实名称" />
      </el-form-item>
      <el-form-item label="部门" prop="departId">
        <el-select
          v-model="form.departId"
          class="user-dialog-form__control"
          :popper-class="selectPopperClass"
          placeholder="请选择部门"
        >
          <el-option v-for="item in deptOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="form.phone" placeholder="请输入手机号" />
      </el-form-item>
      <el-form-item label="岗位" prop="postId">
        <el-select
          v-model="form.postId"
          class="user-dialog-form__control"
          :popper-class="selectPopperClass"
          placeholder="请选择岗位"
        >
          <el-option v-for="item in postOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="职务" prop="officeId">
        <el-select
          v-model="form.officeId"
          class="user-dialog-form__control"
          :popper-class="selectPopperClass"
          placeholder="请选择职务"
        >
          <el-option v-for="item in jobOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="照片" prop="photo" class="user-dialog-form__item--top">
        <div class="user-dialog-form__upload">
          <el-upload
            ref="uploadRef"
            class="user-dialog-form__uploader"
            :action="uploadAction"
            :show-file-list="true"
            :limit="1"
            :auto-upload="false"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            :before-upload="beforeAvatarUpload"
            :on-exceed="handleExceed"
          >
            <div class="user-dialog-form__upload-trigger">
              <el-icon><Plus /></el-icon>
              <span>选择图片</span>
            </div>
          </el-upload>
          <el-button plain size="small" @click="handleUpload">上传</el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="user-dialog__footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确认</el-button>
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { Plus } from '@element-plus/icons-vue'
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { addUser, editUser } from '@/api/user'
import { GetDeptLists, GetRoleList, GetTypeLists } from '@/api/common'

const dialogWidth = 'calc(520 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(680 * 100vh / var(--design-h))'
const dialogBodyMaxHeight = 'calc(560 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(88 * 100vw / var(--design-w))'
const selectPopperClass = 'user-dialog-select-popper'
const baseUrl = import.meta.env.VITE_API_BASE_PATH
const uploadAction = `${baseUrl}/api/Upload/Upload`

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  dialogTitle: { type: String, default: '', required: true },
  dialogTableVal: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:modelValue', 'initUserList'])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const isCreate = computed(() => props.dialogTitle === '添加用户')

const formRef = ref(null)
const uploadRef = ref(null)
const submitting = ref(false)
const uploadSuccess = ref(false)

const deptOptions = ref([])
const roleOptions = ref([])
const postOptions = ref([])
const jobOptions = ref([])

const defaultForm = () => ({
  id: null,
  accountName: '',
  pwd: '',
  roleId: '',
  roleName: '',
  userName: '',
  departId: '',
  phone: '',
  photo: '',
  postId: '',
  officeId: ''
})

const form = ref(defaultForm())

const rules = computed(() => ({
  accountName: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  pwd: isCreate.value
    ? [{ required: true, message: '请输入密码', trigger: 'blur' }]
    : [],
  roleId: [{ required: true, message: '请选择角色', trigger: 'change' }],
  userName: [{ required: true, message: '请输入真实名称', trigger: 'blur' }],
  departId: [{ required: true, message: '请选择部门', trigger: 'change' }],
  postId: [{ required: true, message: '请选择岗位', trigger: 'change' }],
  officeId: [{ required: true, message: '请选择职务', trigger: 'change' }]
}))

watch(
  () => props.dialogTableVal,
  () => {
    form.value = {
      ...defaultForm(),
      ...props.dialogTableVal,
      pwd: ''
    }
  },
  { deep: true, immediate: true }
)

const onClosed = () => {
  formRef.value?.clearValidate()
  uploadRef.value?.clearFiles()
  uploadSuccess.value = false
}

const handleExceed = (files) => {
  uploadRef.value?.clearFiles()
  uploadRef.value?.handleStart(files[0])
}

const beforeAvatarUpload = (file) => {
  const isImage = file.type === 'image/jpeg' || file.type === 'image/png'
  if (!isImage) {
    ElMessage.warning('只能上传 JPG 或 PNG 格式的图片')
    return false
  }
  if (file.size / 1024 / 1024 > 5) {
    ElMessage.warning('图片大小不能超过 5MB')
    return false
  }
  return true
}

const handleUploadSuccess = (file) => {
  form.value.photo = file.data?.fileUrl || ''
  uploadSuccess.value = true
}

const handleUploadError = () => {
  uploadSuccess.value = false
  ElMessage.error('文件上传失败')
}

const handleUpload = () => {
  uploadRef.value?.submit()
}

const handleSubmit = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return
    const request = isCreate.value ? addUser : editUser
    const actionText = isCreate.value ? '添加' : '修改'
    submitting.value = true
    try {
      const payload = { ...form.value }
      if (!isCreate.value && !payload.pwd) {
        delete payload.pwd
      }
      const res = await request(payload).catch(() => null)
      if (!res) {
        ElMessage.error(`${actionText}失败`)
        return
      }
      if (res.code === 200) {
        ElMessage.success(`${actionText}成功`)
        emit('initUserList')
        dialogVisible.value = false
      } else {
        ElMessage.error(`${actionText}失败 ${res.msg || ''}`)
      }
    } finally {
      submitting.value = false
    }
  })
}

const handleRoleChange = (roleId) => {
  const selectedRole = roleOptions.value.find((item) => item.value === roleId)
  form.value.roleName = selectedRole?.label || ''
}

const loadDeptOptions = async () => {
  try {
    const res = await GetDeptLists()
    if (res.code === 200) {
      deptOptions.value = res.data.map((item) => ({
        label: item.departName,
        value: item.id
      }))
    }
  } catch {
    deptOptions.value = []
  }
}

const loadRoleOptions = async () => {
  try {
    const res = await GetRoleList()
    if (res.code === 200) {
      roleOptions.value = res.data.map((item) => ({
        label: item.label,
        value: Number(item.value)
      }))
    }
  } catch {
    roleOptions.value = []
  }
}

const loadPostOptions = async () => {
  try {
    const res = await GetTypeLists('post')
    if (res.code === 200) {
      postOptions.value = res.data.map((item) => ({
        label: item.typeName,
        value: item.id
      }))
    }
  } catch {
    postOptions.value = []
  }
}

const loadJobOptions = async () => {
  try {
    const res = await GetTypeLists('job')
    if (res.code === 200) {
      jobOptions.value = res.data.map((item) => ({
        label: item.typeName,
        value: item.id
      }))
    }
  } catch {
    jobOptions.value = []
  }
}

onMounted(() => {
  loadDeptOptions()
  loadRoleOptions()
  loadPostOptions()
  loadJobOptions()
})
</script>

<style lang="less">
.user-dialog.el-dialog {
  --user-dialog-max-height: v-bind(dialogMaxHeight);
  --user-dialog-body-max-height: v-bind(dialogBodyMaxHeight);

  display: flex;
  flex-direction: column;
  max-height: min(var(--user-dialog-max-height), 90vh);
  margin: auto !important;
  border-radius: calc(8 * 100vw / var(--design-w));
  overflow: hidden;

  .el-dialog__header {
    flex-shrink: 0;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    padding-bottom: calc(10 * 100vh / var(--design-h));
  }

  .el-dialog__title {
    font-size: calc(16 * 100vw / var(--design-w));
    font-weight: 500;
    line-height: 1.4;
    color: #000;
  }

  .el-dialog__body {
    flex: 1;
    min-height: 0;
    padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow-x: hidden;
    overflow-y: auto;
    max-height: min(var(--user-dialog-body-max-height), calc(90vh - 120px));
  }

  .el-dialog__footer {
    flex-shrink: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .user-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --user-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --user-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--user-dialog-btn-h));
      min-height: max(26px, var(--user-dialog-btn-h)) !important;
      height: max(26px, var(--user-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--user-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}

.user-dialog-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__item {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.4;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }
}
</style>

<style scoped lang="less">
.user-dialog-form {
  --user-form-control-width: calc(300 * 100vw / var(--design-w));
  --user-form-font-size: calc(13 * 100vw / var(--design-w));
  --user-form-control-height: calc(32 * 100vh / var(--design-h));
  --user-form-control-min-h: 28px;
  --user-form-input-px: calc(10 * 100vw / var(--design-w));
  --user-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--user-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--user-form-control-width);
    max-width: 100%;
  }

  :deep(.user-dialog-form__control),
  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--user-form-control-min-h), var(--user-form-control-height));
    padding: var(--user-form-input-py) var(--user-form-input-px);
    font-size: var(--user-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-select__wrapper.is-focused) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--user-form-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.user-dialog-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  &__upload {
    display: flex;
    align-items: flex-start;
    gap: calc(10 * 100vw / var(--design-w));
    width: 100%;
  }

  &__uploader {
    :deep(.el-upload-list) {
      margin-top: calc(6 * 100vh / var(--design-h));
    }
  }

  &__upload-trigger {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: calc(4 * 100vh / var(--design-h));
    width: calc(100 * 100vw / var(--design-w));
    height: calc(72 * 100vh / var(--design-h));
    border: 1px dashed var(--el-border-color);
    border-radius: var(--app-filter-bar-radius);
    color: #909399;
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease;

    &:hover {
      border-color: var(--el-color-primary);
      color: var(--el-color-primary);
    }

    .el-icon {
      font-size: calc(18 * 100vw / var(--design-w));
    }
  }
}
</style>
