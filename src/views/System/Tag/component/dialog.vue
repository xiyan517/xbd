<template>
  <Dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    class="tag-dialog"
    :width="dialogWidth"
    align-center
    destroy-on-close
    append-to-body
    @closed="onClosed"
  >
    <el-form
      ref="formRef"
      class="tag-dialog-form"
      :model="form"
      :label-width="formLabelWidth"
      :rules="rules"
    >
      <el-form-item label="标签名称" prop="tagName">
        <el-input v-model="form.tagName" placeholder="请输入标签名称" />
      </el-form-item>
      <el-form-item label="存储地址" prop="address">
        <el-input v-model="form.address" placeholder="请输入存储地址" />
      </el-form-item>
      <el-form-item label="说明" class="tag-dialog-form__item--top">
        <el-radio-group v-model="form.explain" class="tag-dialog-form__radio-group">
          <el-radio value="摘牌/挂牌">摘牌/挂牌</el-radio>
          <el-radio value="运行信号">运行信号</el-radio>
          <el-radio value="报警标签">报警标签</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="权限" class="tag-dialog-form__item--top">
        <el-radio-group v-model="form.purview" class="tag-dialog-form__radio-group">
          <el-radio value="只读">只读</el-radio>
          <el-radio value="读写">读写</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="数据类型" prop="dataType">
        <el-select
          v-model="form.dataType"
          class="tag-dialog-form__control"
          :popper-class="selectPopperClass"
          filterable
          allow-create
          placeholder="请选择或输入数据类型"
        >
          <el-option v-for="item in dataTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="标签类型" class="tag-dialog-form__item--top">
        <el-radio-group v-model="form.type" class="tag-dialog-form__radio-group">
          <el-radio value="正常">正常</el-radio>
          <el-radio value="正反转">正反转</el-radio>
          <el-radio value="软起">软起</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="标签值" prop="value">
        <el-input v-model="form.value" placeholder="请输入标签值" />
      </el-form-item>
      <el-form-item label="IP地址" prop="ipAddress">
        <el-input v-model="form.ipAddress" placeholder="请输入 IP 地址" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="form.remark" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="tag-dialog__footer">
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
import { AddPlcTags, EditPlcTags } from '@/api/plcTag'

const dialogWidth = 'calc(560 * 100vw / var(--design-w))'
const dialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'
const dialogBodyMaxHeight = 'calc(600 * 100vh / var(--design-h))'
const formLabelWidth = 'calc(88 * 100vw / var(--design-w))'
const selectPopperClass = 'tag-dialog-select-popper'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  dialogTitle: { type: String, default: '', required: true },
  dialogTableVal: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:modelValue', 'initPlcTagList'])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const formRef = ref(null)
const submitting = ref(false)

const defaultForm = () => ({
  tagName: '',
  address: '',
  explain: '运行信号',
  purview: '只读',
  dataType: '',
  type: '正常',
  value: '',
  ipAddress: '',
  remark: ''
})

const form = ref(defaultForm())

const rules = {
  tagName: [{ required: true, message: '请输入标签名称', trigger: 'blur' }],
  address: [{ required: true, message: '请输入存储地址', trigger: 'blur' }],
  dataType: [{ required: true, message: '请选择数据类型', trigger: 'change' }],
  value: [{ required: true, message: '请输入标签值', trigger: 'blur' }],
  ipAddress: [{ required: true, message: '请输入 IP 地址', trigger: 'blur' }]
}

const dataTypeOptions = [
  { value: 'bool', label: '布尔类型 bool' },
  { value: 'byte', label: '字节类型 byte' },
  { value: 'word', label: '字类型 word' },
  { value: 'double word', label: '双字类型 double word' },
  { value: 'int', label: '整数类型 int' },
  { value: 'dint', label: '双整类型 dint' },
  { value: 'real', label: '实数类型 real' },
  { value: 'string', label: '字符串类型 string' },
  { value: 'date、time、date-time', label: '日期时间类型 date、time、date-time' },
  { value: 'array', label: '数组类型 array' },
  { value: 'struct', label: '结构类型 Struct' },
  { value: 'pointe', label: '指针 pointe' },
  { value: 'UDT', label: '用户自定义类型 UDT' }
]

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
    const isCreate = props.dialogTitle === '添加标签'
    const request = isCreate ? AddPlcTags : EditPlcTags
    const actionText = isCreate ? '添加' : '修改'
    submitting.value = true
    try {
      const res = await request(form.value)
      if (res.code === 200) {
        ElMessage.success(`${actionText}成功`)
        emit('initPlcTagList')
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
.tag-dialog.el-dialog {
  --tag-dialog-max-height: v-bind(dialogMaxHeight);
  --tag-dialog-body-max-height: v-bind(dialogBodyMaxHeight);

  display: flex;
  flex-direction: column;
  max-height: min(var(--tag-dialog-max-height), 90vh);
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
    max-height: min(var(--tag-dialog-body-max-height), calc(90vh - 120px));
  }

  .el-dialog__footer {
    flex-shrink: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  .tag-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: calc(10 * 100vw / var(--design-w));

    .el-button {
      --tag-dialog-btn-h: calc(30 * 100vh / var(--design-h));
      --tag-dialog-btn-font: calc(13 * 100vw / var(--design-w));
      --el-button-size: max(26px, var(--tag-dialog-btn-h));
      min-height: max(26px, var(--tag-dialog-btn-h)) !important;
      height: max(26px, var(--tag-dialog-btn-h)) !important;
      padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
      font-size: var(--tag-dialog-btn-font);
      border-radius: var(--app-filter-bar-radius);
    }
  }
}

.tag-dialog-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__item {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.4;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }
}
</style>

<style scoped lang="less">
.tag-dialog-form {
  --tag-form-control-width: calc(320 * 100vw / var(--design-w));
  --tag-form-font-size: calc(13 * 100vw / var(--design-w));
  --tag-form-control-height: calc(32 * 100vh / var(--design-h));
  --tag-form-control-min-h: 28px;
  --tag-form-input-px: calc(10 * 100vw / var(--design-w));
  --tag-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(14 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--tag-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--tag-form-control-width);
    max-width: 100%;
  }

  :deep(.tag-dialog-form__control),
  :deep(.el-input),
  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--tag-form-control-min-h), var(--tag-form-control-height));
    padding: var(--tag-form-input-py) var(--tag-form-input-px);
    font-size: var(--tag-form-font-size);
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
    font-size: var(--tag-form-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.el-select__placeholder) {
    color: #a8abb2;
  }

  :deep(.tag-dialog-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  &__radio-group {
    display: flex;
    flex-wrap: wrap;
    gap: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    width: 100%;

    :deep(.el-radio) {
      height: auto;
      margin-right: 0;
    }

    :deep(.el-radio__label) {
      font-size: var(--tag-form-font-size);
      line-height: 1.4;
      color: #333;
      padding-left: calc(6 * 100vw / var(--design-w));
    }

    :deep(.el-radio__inner) {
      width: max(14px, calc(14 * 100vw / var(--design-w)));
      height: max(14px, calc(14 * 100vw / var(--design-w)));
    }
  }
}
</style>
