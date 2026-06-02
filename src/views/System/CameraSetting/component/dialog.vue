<template>
  <Dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    class="camera-dialog"
    :width="dialogWidth"
    align-center
    destroy-on-close
    append-to-body
    @closed="onClosed"
  >
    <el-form
      ref="formRef"
      class="camera-dialog-form"
      :model="form"
      :label-width="formLabelWidth"
      :rules="rules"
    >
      <el-form-item label="名称" prop="cameraName">
        <el-input v-model="form.cameraName" placeholder="请输入摄像头名称" />
      </el-form-item>
      <el-form-item label="机型" prop="cameraModel">
        <el-input v-model="form.cameraModel" placeholder="厂家/型号，可选" />
      </el-form-item>
      <el-form-item label="分组" prop="cameraGroup">
        <el-input v-model="form.cameraGroup" placeholder="请输入分组，可选" />
      </el-form-item>
      <el-form-item label="地点" prop="location">
        <el-input v-model="form.location" placeholder="请输入地点，可选" />
      </el-form-item>
      <el-form-item label="IP" prop="ip">
        <el-input v-model="form.ip" placeholder="请输入摄像机 IP" />
      </el-form-item>
      <el-form-item label="端口" prop="port">
        <el-input-number
          v-model="form.port"
          class="camera-dialog-form__number"
          :min="1"
          :max="65535"
          controls-position="right"
        />
      </el-form-item>
      <el-form-item label="用户名" prop="username">
        <el-input v-model="form.username" placeholder="请输入用户名" autocomplete="off" />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          placeholder="请输入密码"
          autocomplete="new-password"
        />
      </el-form-item>
      <el-form-item label="RTSP Path" prop="rtspPath">
        <el-input v-model="form.rtspPath" placeholder="如 /Streaming/Channels/101" />
      </el-form-item>
      <el-form-item label="流标识" prop="streamKey">
        <el-input v-model="form.streamKey" placeholder="SRS 流名，唯一" />
      </el-form-item>
      <el-form-item label="启用">
        <el-switch v-model="form.isEnable" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="camera-dialog__footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { Dialog } from '@/components/Dialog'
import type { FormInstance, FormRules } from 'element-plus'
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { cameraManageSave, type CameraManageSavePayload } from '@/api/cameraManage'

const dialogWidth = 'calc(560 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'
const dialogBodyMaxHeight = 'calc(600 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  dialogTitle: { type: String, default: '', required: true },
  dialogTableVal: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:modelValue', 'initCameraList'])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const formRef = ref<FormInstance>()
const submitting = ref(false)

const defaultForm = (): CameraManageSavePayload => ({
  id: 0,
  cameraName: '',
  cameraModel: '',
  ip: '',
  port: 554,
  username: '',
  password: '',
  rtspPath: '',
  location: '',
  cameraGroup: '',
  isEnable: true,
  streamKey: ''
})

const form = ref<CameraManageSavePayload>(defaultForm())

const rules: FormRules = {
  streamKey: [{ required: true, message: '请输入流标识', trigger: 'blur' }],
  ip: [{ required: true, message: '请输入 IP', trigger: 'blur' }],
  port: [{ required: true, message: '请输入端口', trigger: 'change' }]
}

watch(
  () => props.dialogTableVal,
  () => {
    form.value = {
      ...defaultForm(),
      ...props.dialogTableVal
    }
  },
  { deep: true, immediate: true }
)

const onClosed = () => {
  formRef.value?.clearValidate()
}

const handleConfirm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return
    const isCreate = props.dialogTitle === '新增摄像头'
    const actionText = isCreate ? '新增' : '修改'
    submitting.value = true
    try {
      const res: any = await cameraManageSave({ ...form.value })
      if (res.code === 200) {
        ElMessage.success(`${actionText}成功`)
        emit('initCameraList')
        dialogVisible.value = false
      } else {
        ElMessage.error(`${actionText}失败${res.msg ? `: ${res.msg}` : ''}`)
      }
    } catch (e: any) {
      ElMessage.error(e?.message || `${actionText}失败`)
    } finally {
      submitting.value = false
    }
  })
}
</script>

<style lang="less">
.camera-dialog.el-dialog {
  --camera-dialog-max-height: v-bind(dialogMaxHeight);
  --camera-dialog-body-max-height: v-bind(dialogBodyMaxHeight);

  display: flex;
  flex-direction: column;
  max-height: min(var(--camera-dialog-max-height), 90vh);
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
    max-height: min(var(--camera-dialog-body-max-height), calc(90vh - 120px));
  }

  .el-dialog__footer {
    flex-shrink: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .camera-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --camera-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --camera-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--camera-dialog-btn-h));
      min-height: max(26px, var(--camera-dialog-btn-h)) !important;
      height: max(26px, var(--camera-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--camera-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}
</style>

<style scoped lang="less">
.camera-dialog-form {
  --camera-form-control-width: calc(320 * 100vw / var(--design-w));
  --camera-form-font-size: calc(13 * 100vw / var(--design-w));
  --camera-form-control-height: calc(32 * 100vh / var(--design-h));
  --camera-form-control-min-h: 28px;
  --camera-form-input-px: calc(10 * 100vw / var(--design-w));
  --camera-form-input-py: min(calc(6 * 100vh / var(--design-h)), 0.5vh);
  --camera-form-input-inner-height: max(16px, min(calc(20 * 100vh / var(--design-h)), 2vh));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--camera-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--camera-form-control-width);
    max-width: 100%;
  }

  :deep(.camera-dialog-form__number),
  :deep(.el-input),
  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-input-number .el-input__wrapper) {
    --el-input-inner-height: var(--camera-form-input-inner-height);
    min-height: max(var(--camera-form-control-min-h), var(--camera-form-control-height));
    padding: var(--camera-form-input-py) var(--camera-form-input-px);
    font-size: var(--camera-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-input__inner) {
    height: var(--camera-form-input-inner-height);
    font-size: var(--camera-form-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.el-input__inner::placeholder) {
    color: #a8abb2;
  }

  :deep(.el-switch) {
    --el-switch-on-color: var(--el-color-primary);
  }
}
</style>
