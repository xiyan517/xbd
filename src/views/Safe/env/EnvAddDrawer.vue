<template>
  <el-drawer
    v-model="visible"
    title="录入监测"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="sd-detail-drawer"
    @open="resetForm"
    @closed="resetForm"
  >
    <div class="sd-detail-drawer__body">
      <div class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">监测数据</div>
        <el-form
          ref="formRef"
          class="sd-add-form"
          :model="form"
          :rules="rules"
          :label-width="formLabelWidth"
        >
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
            <el-input v-model="form.deviceCode" />
          </el-form-item>
          <el-form-item label="粉尘">
            <el-input-number v-model="form.dust" :precision="2" class="sd-add-form__number" />
          </el-form-item>
          <el-form-item label="噪声">
            <el-input-number v-model="form.noise" :precision="2" class="sd-add-form__number" />
          </el-form-item>
          <el-form-item label="温度">
            <el-input-number v-model="form.temperature" :precision="2" class="sd-add-form__number" />
          </el-form-item>
          <el-form-item label="湿度">
            <el-input-number v-model="form.humidity" :precision="2" class="sd-add-form__number" />
          </el-form-item>
          <el-form-item label="采集时间" prop="collectTime">
            <el-date-picker
              v-model="form.collectTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              class="sd-add-form__control"
              :popper-class="datePopperClass"
            />
          </el-form-item>
          <el-form-item label="点位照片" class="sd-add-form__item--top">
            <SafeImageUpload v-model="form.images" tip="监测点位现场照片，辅助定位与复核" />
          </el-form-item>
          <el-form-item>
            <span class="sd-add-form__hint">
              限值：粉尘≤{{ threshold.dustLimit }} mg/m³，噪声≤{{ threshold.noiseLimit }} dB；
              超标分级：≤{{ threshold.exceedHintPct }}% 提示，≤{{ threshold.exceedWarnPct }}% 警告，&gt;{{ threshold.exceedWarnPct }}% 严重
            </span>
          </el-form-item>
        </el-form>
      </div>
    </div>

    <template #footer>
      <div class="sd-detail-drawer__footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">保存</el-button>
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
  ElInputNumber,
  ElMessage,
  ElOption,
  ElSelect
} from 'element-plus'
import { ref, reactive, computed } from 'vue'
import { safeEnvAdd } from '@/api/safeHealth'
import SafeImageUpload from '../components/SafeImageUpload.vue'

const drawerSize = 'calc(560 * 100vw / var(--design-w))'
const formLabelWidth = 'calc(100 * 100vw / var(--design-w))'
const selectPopperClass = 'v-searchbox-select-popper'
const datePopperClass = 'v-searchbox-datepicker-popper'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  areaOptions: { type: Array, default: () => [] },
  threshold: {
    type: Object,
    default: () => ({ dustLimit: 4, noiseLimit: 85, exceedHintPct: 10, exceedWarnPct: 50 })
  }
})

const emit = defineEmits(['update:modelValue', 'success'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const formRef = ref()
const submitting = ref(false)

const form = reactive({
  areaId: null,
  deviceCode: '',
  dust: 0,
  noise: 0,
  temperature: 24,
  humidity: 55,
  collectTime: '',
  images: []
})

const rules = {
  areaId: [{ required: true, message: '请选择区域', trigger: 'change' }],
  collectTime: [{ required: true, message: '请选择采集时间', trigger: 'change' }]
}

const resetForm = () => {
  Object.assign(form, {
    areaId: props.areaOptions[0]?.id ?? null,
    deviceCode: '',
    dust: 0,
    noise: 0,
    temperature: 24,
    humidity: 55,
    collectTime: new Date().toISOString().slice(0, 19).replace('T', ' '),
    images: []
  })
  formRef.value?.clearValidate()
}

const submit = async () => {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  submitting.value = true
  try {
    const res = await safeEnvAdd({ ...form })
    ElMessage.success(res.data?.isCompliant === 0 ? '已保存（超标，已生成报警）' : '保存成功')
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
  :deep(.el-date-editor),
  :deep(.sd-add-form__number) {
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

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--app-control-input-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.sd-add-form__item--top.el-form-item) {
    align-items: flex-start;

    .el-form-item__label {
      padding-top: calc(6 * 100vh / var(--design-h));
    }
  }

  &__hint {
    font-size: max(11px, calc(12 * 100vw / var(--design-w)));
    line-height: 1.5;
    color: var(--el-text-color-secondary);
  }
}
</style>
