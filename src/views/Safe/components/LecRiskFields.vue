<template>
  <div class="lec-fields">
    <div class="lec-fields__guide">
      <div class="lec-fields__guide-title">LEC 风险评定（必填）</div>
      <div class="lec-fields__rules">
        <div
          v-for="r in LEC_LEVEL_RULES"
          :key="r.level"
          class="lec-fields__rule"
          :class="`lec-fields__rule--level-${r.level}`"
        >
          <span class="lec-fields__rule-range">{{ r.range }}</span>
          <span class="lec-fields__rule-label">{{ r.label }}</span>
        </div>
      </div>
    </div>

    <div class="lec-fields__params">
      <div
        v-for="(key, index) in paramKeys"
        :key="key"
        class="lec-fields__param"
        :class="[
          `lec-fields__param--${key}`,
          { 'lec-fields__param--last': index === paramKeys.length - 1 }
        ]"
      >
        <div class="lec-fields__param-head">
          <div class="lec-fields__param-label">
            <span class="lec-fields__param-badge">{{ key.toUpperCase() }}</span>
            <span class="lec-fields__param-title">{{ LEC_PARAM_HINTS[key].title }}</span>
          </div>
          <span class="lec-fields__param-current">{{ paramValues[key] }}</span>
        </div>
        <div class="lec-fields__param-body">
          <el-slider
            :model-value="paramValues[key]"
            :min="key === 'c' ? 1 : 0.5"
            :max="key === 'c' ? 15 : 10"
            :step="key === 'c' ? 1 : 0.5"
            :show-input-controls="false"
            class="lec-fields__slider"
            @update:model-value="onParamChange(key, $event)"
          />
          <div class="lec-fields__scale">
            <span class="lec-fields__scale-item lec-fields__scale-item--low">{{ LEC_PARAM_HINTS[key].low }}</span>
            <span class="lec-fields__scale-item lec-fields__scale-item--mid">{{ LEC_PARAM_HINTS[key].mid }}</span>
            <span class="lec-fields__scale-item lec-fields__scale-item--high">{{ LEC_PARAM_HINTS[key].high }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="lec-fields__preview" :class="previewClass">
      <div class="lec-fields__preview-main">
        <span class="lec-fields__preview-label">风险值 D</span>
        <strong class="lec-fields__d">{{ preview.d ?? '—' }}</strong>
      </div>
      <el-tag
        :type="riskTagType(preview.riskLevel)"
        size="small"
        effect="light"
        class="lec-fields__preview-tag"
      >
        {{ RISK_LABELS[preview.riskLevel] ?? '请调整 L/E/C' }}
      </el-tag>
    </div>
  </div>
</template>

<script setup>
import { ElSlider, ElTag,ElImage } from 'element-plus'
import { reactive, watch, onMounted, computed } from 'vue'
import { safeDangerCalcRisk } from '@/api/safeHealth'
import { RISK_LABELS, LEC_LEVEL_RULES, LEC_PARAM_HINTS, riskTagType } from '../_shared'

const props = defineProps({
  lValue: { type: Number, default: 3 },
  eValue: { type: Number, default: 6 },
  cValue: { type: Number, default: 5 }
})

const emit = defineEmits(['update:lValue', 'update:eValue', 'update:cValue'])

const paramKeys = ['l', 'e', 'c']
const preview = reactive({ d: null, riskLevel: null })

const paramValues = computed(() => ({
  l: props.lValue,
  e: props.eValue,
  c: props.cValue
}))

const previewClass = computed(() =>
  preview.riskLevel ? `lec-fields__preview--level-${preview.riskLevel}` : 'lec-fields__preview--empty'
)

const emitMap = {
  l: 'update:lValue',
  e: 'update:eValue',
  c: 'update:cValue'
}

const onParamChange = (key, value) => {
  emit(emitMap[key], value)
  calc()
}

const calc = async () => {
  const res = await safeDangerCalcRisk({
    l: props.lValue,
    e: props.eValue,
    c: props.cValue
  })
  preview.d = res.data?.d
  preview.riskLevel = res.data?.riskLevel
}

watch(
  () => [props.lValue, props.eValue, props.cValue],
  () => calc(),
  { immediate: false }
)

onMounted(() => calc())

defineExpose({ preview, calc })
</script>

<style scoped lang="less">
.lec-fields {
  --lec-font-size-xs: max(10px, calc(11 * 100vw / var(--design-w)));
  --lec-font-size-sm: max(11px, calc(12 * 100vw / var(--design-w)));
  --lec-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --lec-font-size-md: max(13px, calc(14 * 100vw / var(--design-w)));
  --lec-font-size-lg: max(14px, calc(15 * 100vw / var(--design-w)));
  --lec-font-size-xl: max(18px, calc(22 * 100vw / var(--design-w)));
  --lec-gap: calc(12 * 100vh / var(--design-h));
  --lec-radius: calc(6 * 100vw / var(--design-w));
  --el-font-size-base: var(--lec-font-size);

  display: flex;
  flex-direction: column;
  gap: var(--lec-gap);
  font-size: var(--lec-font-size);
  line-height: 1.5;
}

.lec-fields__guide {
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  background: var(--el-color-info-light-9);
  border: 1px solid var(--el-color-info-light-7);
  border-radius: var(--lec-radius);
}

.lec-fields__guide-title {
  font-size: var(--lec-font-size-lg);
  font-weight: 600;
  color: var(--el-color-info);
  margin-bottom: calc(8 * 100vh / var(--design-h));
}

.lec-fields__rules {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: calc(6 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
}

.lec-fields__rule {
  display: flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
  min-width: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.72);
}

.lec-fields__rule-range {
  flex-shrink: 0;
  font-size: var(--lec-font-size-sm);
  font-weight: 600;
  color: var(--el-color-primary);
}

.lec-fields__rule-label {
  min-width: 0;
  font-size: var(--lec-font-size-sm);
  color: var(--el-text-color-regular);
}

.lec-fields__rule--level-1 .lec-fields__rule-range {
  color: var(--el-color-success);
}

.lec-fields__rule--level-2 .lec-fields__rule-range {
  color: var(--el-color-warning);
}

.lec-fields__rule--level-4 .lec-fields__rule-range {
  color: var(--el-color-danger);
}

.lec-fields__params {
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--lec-radius);
  background: var(--el-fill-color-blank);
}

.lec-fields__param {
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-bottom: 1px solid var(--el-border-color-extra-light);

  &--last {
    border-bottom: none;
  }

  &--l .lec-fields__param-badge,
  &--l .lec-fields__param-current {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary-light-7);
  }

  &--e .lec-fields__param-badge,
  &--e .lec-fields__param-current {
    color: var(--el-color-warning);
    background: var(--el-color-warning-light-9);
    border-color: var(--el-color-warning-light-7);
  }

  &--c .lec-fields__param-badge,
  &--c .lec-fields__param-current {
    color: var(--el-color-danger);
    background: var(--el-color-danger-light-9);
    border-color: var(--el-color-danger-light-7);
  }
}

.lec-fields__param-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(10 * 100vw / var(--design-w));
  margin-bottom: calc(8 * 100vh / var(--design-h));
}

.lec-fields__param-label {
  display: flex;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
  min-width: 0;
  flex: 1;
}

.lec-fields__param-badge {
  flex-shrink: 0;
  min-width: calc(26 * 100vw / var(--design-w));
  padding: calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
  font-size: var(--lec-font-size-sm);
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  border: 1px solid transparent;
  border-radius: calc(4 * 100vw / var(--design-w));
}

.lec-fields__param-title {
  min-width: 0;
  font-size: var(--lec-font-size-md);
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.lec-fields__param-current {
  flex-shrink: 0;
  min-width: calc(36 * 100vw / var(--design-w));
  padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  font-size: var(--lec-font-size-md);
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  border: 1px solid transparent;
  border-radius: calc(999px);
}

.lec-fields__param-body {
  padding: 0 calc(2 * 100vw / var(--design-w));
}

.lec-fields__slider {
  :deep(.el-slider__runway) {
    height: max(4px, calc(4 * 100vh / var(--design-h)));
    margin: calc(8 * 100vh / var(--design-h)) 0 calc(4 * 100vh / var(--design-h));
  }

  :deep(.el-slider__bar) {
    height: max(4px, calc(4 * 100vh / var(--design-h)));
  }

  :deep(.el-slider__button) {
    width: calc(14 * 100vw / var(--design-w));
    height: calc(14 * 100vw / var(--design-w));
    border-width: calc(2 * 100vw / var(--design-w));
  }

  :deep(.el-slider__input) {
    width: calc(88 * 100vw / var(--design-w));
  }

  :deep(.el-input-number) {
    width: calc(88 * 100vw / var(--design-w));
    font-size: var(--lec-font-size);
  }

  :deep(.el-input-number .el-input__wrapper) {
    min-height: max(28px, calc(30 * 100vh / var(--design-h)));
    padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    font-size: var(--lec-font-size);
    border-radius: calc(4 * 100vw / var(--design-w));
  }

  :deep(.el-input-number .el-input__inner) {
    font-size: var(--lec-font-size);
  }
}

.lec-fields__scale {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: calc(6 * 100vw / var(--design-w));
  margin-top: calc(2 * 100vh / var(--design-h));
}

.lec-fields__scale-item {
  min-width: 0;
  padding: calc(4 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
  font-size: var(--lec-font-size-xs);
  line-height: 1.35;
  text-align: center;
  border: 1px solid transparent;
  border-radius: calc(4 * 100vw / var(--design-w));

  &--low {
    color: var(--el-color-success);
    background: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-7);
  }

  &--mid {
    color: var(--el-color-warning);
    background: var(--el-color-warning-light-9);
    border-color: var(--el-color-warning-light-7);
  }

  &--high {
    color: var(--el-color-danger);
    background: var(--el-color-danger-light-9);
    border-color: var(--el-color-danger-light-7);
  }
}

.lec-fields__preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: var(--lec-radius);
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-light);
}

.lec-fields__preview-main {
  display: flex;
  align-items: baseline;
  gap: calc(8 * 100vw / var(--design-w));
}

.lec-fields__preview-label {
  font-size: var(--lec-font-size);
  color: var(--el-text-color-regular);
}

.lec-fields__d {
  font-size: var(--lec-font-size-xl);
  font-weight: 700;
  line-height: 1.2;
  color: var(--el-color-primary);
}

.lec-fields__preview-tag {
  flex-shrink: 0;

  :deep(.el-tag__content) {
    font-size: var(--lec-font-size-sm);
  }
}

.lec-fields__preview--level-1 {
  border-color: var(--el-color-success-light-7);
  background: var(--el-color-success-light-9);

  .lec-fields__d {
    color: var(--el-color-success);
  }
}

.lec-fields__preview--level-2 {
  border-color: var(--el-color-warning-light-7);
  background: var(--el-color-warning-light-9);

  .lec-fields__d {
    color: var(--el-color-warning);
  }
}

.lec-fields__preview--level-3 {
  border-color: var(--el-color-primary-light-7);
  background: var(--el-color-primary-light-9);

  .lec-fields__d {
    color: var(--el-color-primary);
  }
}

.lec-fields__preview--level-4 {
  border-color: var(--el-color-danger-light-7);
  background: var(--el-color-danger-light-9);

  .lec-fields__d {
    color: var(--el-color-danger);
  }
}

.lec-fields__preview--empty {
  .lec-fields__d {
    color: var(--el-text-color-placeholder);
  }
}
</style>
