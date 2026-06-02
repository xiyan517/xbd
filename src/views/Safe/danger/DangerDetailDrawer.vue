<template>
  <el-drawer
    v-model="visible"
    title="隐患详情"
    direction="rtl"
    :size="drawerSize"
    destroy-on-close
    class="sd-detail-drawer"
  >
    <div v-if="row" class="sd-detail-drawer__body">
      <div class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">基本信息</div>
        <el-form
          class="sd-detail-form sd-detail-form--detail"
          label-position="left"
          :label-width="formDetailLabelWidth"
        >
          <el-form-item label="编号：">
            <span class="sd-detail-form__text">{{ row.dangerNo || '—' }}</span>
          </el-form-item>
          <el-form-item label="名称：">
            <span class="sd-detail-form__text">{{ row.name || '—' }}</span>
          </el-form-item>
          <el-form-item label="状态：">
            <el-tag size="small" effect="light">{{ DANGER_STATUS[row.status] ?? '—' }}</el-tag>
          </el-form-item>
          <el-form-item label="区域：">
            <span class="sd-detail-form__text">{{ row.areaName || '—' }}</span>
          </el-form-item>
          <el-form-item label="设备编号：">
            <span class="sd-detail-form__text">{{ row.deviceCode || '—' }}</span>
          </el-form-item>
          <el-form-item label="隐患类型：">
            <span class="sd-detail-form__text">{{ row.dangerType || '—' }}</span>
          </el-form-item>
          <el-form-item label="风险值 D：">
            <span class="sd-detail-form__text">{{ row.dValue ?? '—' }}</span>
          </el-form-item>
          <el-form-item label="风险等级：">
            <el-tag v-if="row.riskLevel" :type="riskTagType(row.riskLevel)" size="small" effect="light">
              {{ RISK_LABELS[row.riskLevel] }}
            </el-tag>
            <span v-else class="sd-detail-form__text">—</span>
          </el-form-item>
          <el-form-item label="责任人：">
            <span class="sd-detail-form__text">{{ row.principal || '—' }}</span>
          </el-form-item>
          <el-form-item label="整改期限：">
            <span class="sd-detail-form__text">{{ row.rectifyDeadline || '—' }}</span>
          </el-form-item>
          <el-form-item label="描述：" class="sd-detail-form__item--top">
            <span class="sd-detail-form__text">{{ row.description || '—' }}</span>
          </el-form-item>
        </el-form>
      </div>

      <div class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">整改前（登记现场）</div>
        <SafeImageUpload :model-value="row.images || []" readonly />
      </div>

      <div class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">整改后（验收依据）</div>
        <SafeImageUpload :model-value="row.rectifyImages || []" readonly />
      </div>

      <div v-if="row.rectifyContent" class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">整改说明</div>
        <div class="sd-detail-form__text sd-detail-form__text--block">{{ row.rectifyContent }}</div>
      </div>

      <div v-if="row.verifyOpinion" class="sd-detail-drawer__section">
        <div class="sd-detail-drawer__section-title">验收意见</div>
        <div class="sd-detail-form__text sd-detail-form__text--block">{{ row.verifyOpinion }}</div>
      </div>
    </div>
  </el-drawer>
</template>

<script setup>
import { ElDrawer, ElForm, ElFormItem, ElTag } from 'element-plus'
import { computed } from 'vue'
import { DANGER_STATUS, RISK_LABELS, riskTagType } from '../_shared'
import SafeImageUpload from '../components/SafeImageUpload.vue'

const drawerSize = 'calc(600 * 100vw / var(--design-w))'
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
}
</style>

<style scoped lang="less">
.sd-detail-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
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

.sd-detail-form {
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

    &--block {
      display: block;
      white-space: pre-wrap;
    }
  }
}
</style>
