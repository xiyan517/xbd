<template>
  <Dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    class="dept-dialog"
    :width="dialogWidth"
    align-center
    destroy-on-close
    append-to-body
    @closed="onClosed"
  >
    <el-form
      ref="formRef"
      class="dept-dialog-form"
      :model="form"
      :label-width="formLabelWidth"
      :rules="rules"
    >
      <el-form-item label="部门名称" prop="departName">
        <el-input v-model="form.departName" placeholder="请输入部门名称" />
      </el-form-item>
      <el-form-item label="地址" prop="address">
        <el-input v-model="form.address" placeholder="请输入地址" />
      </el-form-item>
      <el-form-item label="手机号" prop="telphone">
        <el-input v-model="form.telphone" placeholder="请输入手机号" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dept-dialog__footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleConfirm">确认</el-button>
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { addDepartment, editDepartment } from '@/api/department'

const dialogWidth = 'calc(480 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(420 * 100vh / var(--design-h))'
const dialogBodyMaxHeight = 'calc(300 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(88 * 100vw / var(--design-w))'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  dialogTitle: {
    type: String,
    default: '',
    required: true
  },
  dialogTableVal: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['update:modelValue', 'initUserList'])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const formRef = ref(null)
const submitting = ref(false)

const defaultForm = () => ({
  id: null,
  departName: '',
  address: '',
  telphone: ''
})

const form = ref(defaultForm())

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

const rules = {
  departName: [{ required: true, message: '请输入部门名称', trigger: 'blur' }]
}

const onClosed = () => {
  formRef.value?.clearValidate()
}

const handleConfirm = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return
    const isCreate = props.dialogTitle === '添加部门'
    const request = isCreate ? addDepartment : editDepartment
    const actionText = isCreate ? '添加' : '修改'
    submitting.value = true
    try {
      const res = await request(form.value)
      if (res.code === 200) {
        ElMessage.success(`${actionText}成功`)
        emit('initUserList')
        dialogVisible.value = false
      } else {
        ElMessage.error(`${actionText}失败${res.msg ? `: ${res.msg}` : ''}`)
      }
    } finally {
      submitting.value = false
    }
  })
}
</script>

<style lang="less">
.dept-dialog.el-dialog {
  --dept-dialog-max-height: v-bind(dialogMaxHeight);
  --dept-dialog-body-max-height: v-bind(dialogBodyMaxHeight);

  display: flex;
  flex-direction: column;
  max-height: min(var(--dept-dialog-max-height), 90vh);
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
    max-height: min(var(--dept-dialog-body-max-height), calc(90vh - 120px));
  }

  .el-dialog__footer {
    flex-shrink: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .dept-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --dept-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --dept-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--dept-dialog-btn-h));
      min-height: max(26px, var(--dept-dialog-btn-h)) !important;
      height: max(26px, var(--dept-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--dept-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}
</style>

<style scoped lang="less">
.dept-dialog-form {
  --dept-form-control-width: calc(280 * 100vw / var(--design-w));
  --dept-form-font-size: calc(13 * 100vw / var(--design-w));
  --dept-form-control-height: calc(32 * 100vh / var(--design-h));
  --dept-form-control-min-h: 28px;
  --dept-form-input-px: calc(10 * 100vw / var(--design-w));
  --dept-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--dept-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--dept-form-control-width);
    max-width: 100%;
  }

  :deep(.el-input) {
    width: 100%;
  }

  :deep(.el-input__wrapper) {
    min-height: max(var(--dept-form-control-min-h), var(--dept-form-control-height));
    padding: var(--dept-form-input-py) var(--dept-form-input-px);
    font-size: var(--dept-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-input__inner) {
    font-size: var(--dept-form-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.el-input__inner::placeholder) {
    color: #a8abb2;
  }
}
</style>
