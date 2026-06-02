<template>
  <el-drawer
    v-model="visible"
    title="检查详情"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="si-detail-drawer"
  >
    <div v-if="row" class="si-detail-drawer__body">
      <div class="si-detail-drawer__section">
        <div class="si-detail-drawer__section-title">基本信息</div>
        <el-form
          class="si-detail-form si-detail-form--detail"
          label-position="left"
          :label-width="formDetailLabelWidth"
        >
          <el-form-item label="检查时间：">
            <span class="si-detail-form__text">{{ row.checkTime || '—' }}</span>
          </el-form-item>
          <el-form-item label="区域：">
            <span class="si-detail-form__text">{{ row.areaName || '—' }}</span>
          </el-form-item>
          <el-form-item label="检查人：">
            <span class="si-detail-form__text">{{ row.checker || '—' }}</span>
          </el-form-item>
          <el-form-item label="检查结果：">
            <el-tag :type="row.result === 0 ? 'success' : 'danger'" size="small" effect="light">
              {{ row.result === 0 ? '正常' : '异常' }}
            </el-tag>
          </el-form-item>
          <el-form-item v-if="row.result === 1" label="风险等级：">
            <el-tag
              v-if="row.riskLevel"
              :type="riskTagType(row.riskLevel)"
              size="small"
              effect="light"
            >
              {{ RISK_LABELS[row.riskLevel] }}
            </el-tag>
            <span v-else class="si-detail-form__text">—</span>
          </el-form-item>
          <el-form-item label="处理状态：">
            <el-tag :type="row.status === 1 ? 'success' : 'warning'" size="small" effect="light">
              {{ INSPECTION_STATUS[row.status] ?? '—' }}
            </el-tag>
          </el-form-item>
          <el-form-item label="隐患跟踪：">
            <span v-if="row.dangerId" class="si-detail-form__text si-detail-form__text--success">已转隐患</span>
            <span v-else-if="row.result === 1" class="si-detail-form__text si-detail-form__text--warning">待转隐患</span>
            <span v-else class="si-detail-form__text">—</span>
          </el-form-item>
          <el-form-item label="问题描述：" class="si-detail-form__item--top">
            <span class="si-detail-form__text">{{ row.problemDesc || '—' }}</span>
          </el-form-item>
          <template v-if="row.result === 1 && hasLecValues">
            <el-form-item label="L/E/C 评定：">
              <span class="si-detail-form__text">
                L={{ row.lValue ?? '—' }} / E={{ row.eValue ?? '—' }} / C={{ row.cValue ?? '—' }}
              </span>
            </el-form-item>
          </template>
        </el-form>
      </div>

      <div class="si-detail-drawer__section">
        <div class="si-detail-drawer__section-title">现场照片</div>
        <SafeImageUpload :model-value="row.images || []" readonly />
      </div>
    </div>
  </el-drawer>
</template>

<script setup>
import { ElDrawer, ElForm, ElFormItem, ElTag } from 'element-plus'
import { computed } from 'vue'
import { INSPECTION_STATUS, RISK_LABELS, riskTagType } from '../_shared'
import SafeImageUpload from '../components/SafeImageUpload.vue'

const drawerSize = 'calc(560 * 100vw / var(--design-w))'
const formDetailLabelWidth = 'calc(108 * 100vw / var(--design-w))'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  row: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const hasLecValues = computed(() =>
  [props.row?.lValue, props.row?.eValue, props.row?.cValue].some((v) => v != null && v !== '')
)
</script>

<style lang="less">
.si-detail-drawer.el-drawer.rtl {
  border-top-left-radius: calc(16 * 100vw / var(--design-w));
  border-bottom-left-radius: calc(16 * 100vw / var(--design-w));
  overflow: hidden;
  background: linear-gradient(180deg, #dbedf7 0%, #fff 20%) !important;
}

.si-detail-drawer.el-drawer {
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
}
</style>

<style scoped lang="less">
.si-detail-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.si-detail-drawer__section + .si-detail-drawer__section {
  margin-top: calc(20 * 100vh / var(--design-h));
}

.si-detail-drawer__section-title {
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

.si-detail-form {
  &--detail {
    :deep(.el-form-item) {
      align-items: flex-start;
      margin-bottom: calc(10 * 100vh / var(--design-h));
    }

    :deep(.el-form-item__label) {
      height: auto;
      line-height: 1.5;
      font-size: calc(13 * 100vw / var(--design-w));
      font-weight: 500;
      color: #666;
    }

    :deep(.el-form-item__content) {
      flex: 1;
      min-width: 0;
      line-height: 1.5;
    }
  }

  &__item--top {
    :deep(.el-form-item__label) {
      padding-top: calc(2 * 100vh / var(--design-h));
    }
  }

  &__text {
    display: inline-block;
    font-size: calc(14 * 100vw / var(--design-w));
    line-height: 1.5;
    color: #000;
    word-break: break-all;

    &--success {
      color: var(--el-color-success);
      font-weight: 500;
    }

    &--warning {
      color: var(--el-color-warning);
      font-weight: 500;
    }
  }
}
</style>
