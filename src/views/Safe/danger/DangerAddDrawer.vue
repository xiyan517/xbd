<template>
  <el-drawer
    v-model="visible"
    title="新增隐患（需评估风险）"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="sd-detail-drawer"
    @open="resetForm"
    @closed="resetForm"
  >
    <div class="sd-detail-drawer__body">
      <div class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">隐患信息</div>
        <el-form
          ref="formRef"
          class="sd-add-form"
          :model="form"
          :rules="rules"
          :label-width="formLabelWidth"
        >
          <el-form-item label="名称" prop="name">
            <el-input v-model="form.name" placeholder="例如：皮带滚筒异响" />
          </el-form-item>
          <el-form-item label="区域" prop="areaId">
            <el-select
              v-model="form.areaId"
              placeholder="请选择区域"
              class="sd-add-form__control"
              :popper-class="selectPopperClass"
            >
              <el-option v-for="a in areaOptions" :key="a.id" :label="a.name" :value="a.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="设备编号">
            <el-input v-model="form.deviceCode" placeholder="如 M-101，无则填 N/A" />
          </el-form-item>
          <el-form-item label="隐患类型" prop="dangerType">
            <el-select
              v-model="form.dangerType"
              class="sd-add-form__control"
              :popper-class="selectPopperClass"
            >
              <el-option v-for="t in DANGER_TYPES" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item>
          <el-form-item label="描述" prop="description" class="sd-add-form__item--top">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="3"
              placeholder="描述隐患具体情况"
            />
          </el-form-item>
          <el-form-item label="现场照片" class="sd-add-form__item--top">
            <SafeImageUpload v-model="form.images" tip="登记时的现场影像（整改前）" />
          </el-form-item>
          <el-form-item label="整改期限" prop="rectifyDeadline">
            <el-date-picker
              v-model="form.rectifyDeadline"
              type="date"
              value-format="YYYY-MM-DD"
              class="sd-add-form__control"
              :popper-class="datePopperClass"
            />
          </el-form-item>
          <el-form-item label="责任人" prop="principal">
            <el-select
              v-model="form.principal"
              filterable
              clearable
              placeholder="请选择责任人"
              class="sd-add-form__control"
              :popper-class="selectPopperClass"
            >
              <el-option v-for="u in userOptions" :key="u.value" :label="u.label" :value="u.label" />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <div class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">风险评定</div>
        <LecRiskFields
          v-model:l-value="form.lValue"
          v-model:e-value="form.eValue"
          v-model:c-value="form.cValue"
        />
      </div>
    </div>

    <template #footer>
      <div class="sd-detail-drawer__footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">提交</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
import {
  ElButton,
  ElDatePicker,
  ElDrawer,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElOption,
  ElSelect
} from 'element-plus'
import { ref, reactive, computed } from 'vue'
import { safeDangerAdd } from '@/api/safeHealth'
import { DANGER_TYPES } from '../_shared'
import LecRiskFields from '../components/LecRiskFields.vue'
import SafeImageUpload from '../components/SafeImageUpload.vue'

const drawerSize = 'calc(640 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'
const selectPopperClass = 'v-searchbox-select-popper'
const datePopperClass = 'v-searchbox-datepicker-popper'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  areaOptions: { type: Array, default: () => [] },
  userOptions: { type: Array, default: () => [] },
  defaultAreaId: { type: Number, default: null }
})

const emit = defineEmits(['update:modelValue', 'success'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const formRef = ref()
const submitting = ref(false)

const form = reactive({
  name: '',
  areaId: null,
  deviceCode: 'N/A',
  dangerType: '机械伤害',
  description: '',
  images: [],
  lValue: 3,
  eValue: 6,
  cValue: 5,
  rectifyDeadline: '',
  principal: ''
})

const rules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  areaId: [{ required: true, message: '请选择区域', trigger: 'change' }],
  dangerType: [{ required: true, message: '请选择隐患类型', trigger: 'change' }],
  description: [{ required: true, message: '请输入描述', trigger: 'blur' }],
  rectifyDeadline: [{ required: true, message: '请选择整改期限', trigger: 'change' }],
  principal: [{ required: true, message: '请选择责任人', trigger: 'change' }]
}

const resetForm = () => {
  Object.assign(form, {
    name: '',
    areaId: props.defaultAreaId ?? props.areaOptions[0]?.id ?? null,
    deviceCode: 'N/A',
    dangerType: '机械伤害',
    description: '',
    images: [],
    lValue: 3,
    eValue: 6,
    cValue: 5,
    rectifyDeadline: '',
    principal: ''
  })
  formRef.value?.clearValidate()
}

const submit = async () => {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  submitting.value = true
  try {
    await safeDangerAdd({
      ...form,
      images: Array.isArray(form.images) ? [...form.images] : []
    })
    ElMessage.success('隐患已登记')
    visible.value = false
    emit('success')
  } finally {
    submitting.value = false
  }
}
</script>

<style lang="less">
.sd-detail-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.sd-detail-drawer.el-drawer {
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
    color: #000;
  }

  .el-drawer__body {
    display: flex;
    flex-direction: column;
    padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    overflow: hidden;
  }

  .el-drawer__footer {
    padding: calc(12 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    border-top: 1px solid var(--el-border-color-lighter);
  }
}
</style>

<style scoped lang="less">
.sd-detail-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(64, 158, 255, 0.35) transparent;

  &::-webkit-scrollbar {
    width: calc(6 * 100vw / var(--design-w));
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background-color: rgba(64, 158, 255, 0.3);
    border-radius: calc(4 * 100vw / var(--design-w));
  }

  &::-webkit-scrollbar-thumb:hover {
    background-color: rgba(64, 158, 255, 0.5);
  }
}

.sd-detail-drawer__section + .sd-detail-drawer__section {
  margin-top: calc(20 * 100vh / var(--design-h));
}

.sd-detail-drawer__section-title {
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

.sd-detail-drawer__footer {
  display: flex;
  justify-content: flex-end;
  gap: calc(8 * 100vw / var(--design-w));
}

.sd-add-form {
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

  :deep(.sd-add-form__control),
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

  :deep(.el-textarea__inner) {
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.sd-add-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }
}
</style>
