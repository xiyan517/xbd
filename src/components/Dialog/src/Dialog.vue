<script setup lang="ts">
import { ElDialog } from 'element-plus'
import { propTypes } from '@/utils/propTypes'
import { computed, useAttrs, ref, unref, useSlots, watch, nextTick, defineComponent } from 'vue'
import { isNumber } from '@/utils/is'

const slots = useSlots()

/** 用渲染函数透传插槽，避免模板里写 <slot> 触发 vue/html-self-closing */
const DialogDefaultSlot = defineComponent({
  name: 'DialogDefaultSlot',
  setup() {
    return () => slots.default?.() ?? null
  }
})

const DialogFooterSlot = defineComponent({
  name: 'DialogFooterSlot',
  setup() {
    return () => slots.footer?.() ?? null
  }
})

const props = defineProps({
  modelValue: propTypes.bool.def(false),
  title: propTypes.string.def('Dialog'),
  fullscreen: propTypes.bool.def(true),
  minHeight: propTypes.oneOfType([String, Number]).def('120px'),
  maxHeight: propTypes.oneOfType([String, Number]).def('65vh')
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const getBindValue = computed(() => {
  const delArr: string[] = [
    'fullscreen',
    'title',
    'minHeight',
    'maxHeight',
    'modelValue',
    'onUpdate:modelValue'
  ]
  const attrs = useAttrs()
  const obj = { ...attrs, ...props }
  for (const key in obj) {
    if (delArr.indexOf(key) !== -1) {
      delete obj[key]
    }
  }
  return obj
})

const isFullscreen = ref(false)

const toggleFull = () => {
  isFullscreen.value = !unref(isFullscreen)
}

const headerHeightPx = 54
const footerHeightPx = 63

/** 内容区最大高度（非全屏：仅作上限，随内容收缩；全屏：固定可视高度） */
const scrollbarMaxHeight = computed(() => {
  const h = props.maxHeight
  return isNumber(h) ? `${h}px` : String(h)
})

const bodyMinHeight = computed(() => {
  const h = props.minHeight
  return isNumber(h) ? `${h}px` : String(h)
})

const fullscreenBodyHeight = ref('')

watch(
  () => [isFullscreen.value, props.maxHeight] as const,
  async ([fullscreen]) => {
    await nextTick()
    if (fullscreen) {
      const windowHeight = document.documentElement.offsetHeight
      const footerH = slots.footer ? footerHeightPx : 0
      fullscreenBodyHeight.value = `${windowHeight - headerHeightPx - 60 - footerH}px`
    } else {
      fullscreenBodyHeight.value = ''
    }
  },
  { immediate: true }
)

/** 传给 el-dialog 的 CSS 变量：内容区 max-height（设计稿像素 → vh） */
const dialogRootStyle = computed(() => {
  const style: Record<string, string> = {
    '--app-dialog-body-min-height': unref(bodyMinHeight),
    '--app-dialog-body-max-height': unref(scrollbarMaxHeight)
  }
  if (unref(isFullscreen) && unref(fullscreenBodyHeight)) {
    style['--app-dialog-body-fixed-height'] = unref(fullscreenBodyHeight)
  }
  return style
})
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    v-bind="getBindValue"
    class="app-dialog"
    :style="dialogRootStyle"
    :fullscreen="isFullscreen"
    align-center
    destroy-on-close
    lock-scroll
    draggable
    :close-on-click-modal="false"
    :show-close="false"
  >
    <template #header="{ close }">
      <div class="app-dialog__header">
        <div class="app-dialog__header-title">
          <slot name="title">
            {{ title }}
          </slot>
        </div>
        <div class="app-dialog__header-actions">
          <Icon
            v-if="fullscreen"
            class="app-dialog__header-icon"
            :icon="isFullscreen ? 'radix-icons:exit-full-screen' : 'radix-icons:enter-full-screen'"
            color="var(--el-color-info)"
            hover-color="var(--el-color-primary)"
            @click="toggleFull"
          />
          <Icon
            class="app-dialog__header-icon"
            icon="ep:close"
            hover-color="var(--el-color-primary)"
            color="var(--el-color-info)"
            @click="close"
          />
        </div>
      </div>
    </template>

    <div class="app-dialog__body">
      <DialogDefaultSlot />
    </div>

    <template v-if="slots.footer" #footer>
      <div class="app-dialog__footer">
        <DialogFooterSlot />
      </div>
    </template>
  </ElDialog>
</template>

<style lang="less">
/* 非全屏时弹窗在视口水平、垂直居中 */
.el-overlay-dialog {
  display: flex;
  justify-content: center;
  align-items: center;
  box-sizing: border-box;
  padding: calc(16 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
}

.el-dialog.app-dialog.is-align-center {
  margin: auto !important;
}

/* 通用弹窗：字号 / 表单 / 按钮随 --design-w / --design-h 缩放 */
.el-dialog.app-dialog {
  --app-dialog-header-h: var(--app-dialog-header-height);
  --app-dialog-body-pad-x: var(--app-dialog-body-padding-x);
  --app-dialog-body-pad-y: var(--app-dialog-body-padding-y);
  --app-dialog-footer-pad-x: var(--app-dialog-footer-padding-x);
  --app-dialog-footer-pad-y: var(--app-dialog-footer-padding-y);

  box-sizing: border-box;
  max-width: calc(100vw - 32px);
  font-size: var(--app-dialog-font-size);
  line-height: 1.4;
  color: var(--app-dialog-text-color) !important;
  background-color: var(--app-dialog-bg-color) !important;
  border: 1px solid var(--app-dialog-border-color) !important;
  border-radius: max(var(--app-dialog-min-radius-px), var(--app-dialog-radius)) !important;
  box-shadow: var(--app-dialog-box-shadow) !important;
  overflow: hidden !important;
  max-height: calc(100vh - 32px) !important;
  display: flex !important;
  flex-direction: column !important;
  --el-font-size-base: var(--app-dialog-font-size);
  --el-form-label-font-size: var(--app-dialog-font-size);

  .el-dialog__header {
    padding: 0 !important;
    margin-right: 0 !important;
    background-color: var(--app-dialog-bg-color) !important;
    border-bottom: 1px solid var(--app-dialog-border-color) !important;
  }

  .el-dialog__body {
    padding: 0 !important;
    flex: 1 1 auto !important;
    min-height: var(--app-dialog-body-min-height) !important;
    overflow-x: hidden !important;
    overflow-y: auto !important;
    max-height: var(--app-dialog-body-max-height) !important;
    background-color: var(--app-dialog-bg-color) !important;
    scrollbar-gutter: stable;
  }

  &.is-fullscreen .el-dialog__body {
    height: var(--app-dialog-body-fixed-height) !important;
    max-height: var(--app-dialog-body-fixed-height) !important;
  }

  .el-dialog__footer {
    padding: 0 !important;
    background-color: var(--app-dialog-footer-bg-color) !important;
    border-top: 1px solid var(--app-dialog-border-color) !important;
  }

  &.is-fullscreen {
    max-width: none;
    border: none;
    border-radius: 0;
  }
}

.app-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--app-dialog-header-h);
  min-height: 48px;
  padding: 0 var(--app-dialog-body-pad-x);
}

.app-dialog__header-title {
  flex: 1;
  min-width: 0;
  font-size: var(--app-dialog-title-font-size);
  font-weight: 600;
  line-height: 1.4;
  color: var(--app-dialog-title-color);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-dialog__header-actions {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  flex-shrink: 0;
}

.app-dialog__header-icon {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: max(28px, calc(30 * 100vw / var(--design-w))) !important;
  height: max(28px, calc(30 * 100vh / var(--design-h))) !important;
  cursor: pointer;
  font-size: calc(16 * 100vw / var(--design-w)) !important;
  border-radius: var(--app-filter-bar-radius);
  color: var(--app-dialog-header-icon-color) !important;
  transition: color 0.2s ease, background-color 0.2s ease;

  &:hover {
    color: var(--el-color-primary) !important;
    background-color: var(--app-dialog-header-icon-hover-bg);
  }
}

.app-dialog__body {
  box-sizing: border-box;
  padding: var(--app-dialog-body-pad-y) var(--app-dialog-body-pad-x);
  font-size: var(--app-dialog-font-size);
  color: var(--app-dialog-text-color);

  > :first-child {
    margin-top: 0;
  }

  > :last-child {
    margin-bottom: 0;
  }

  > .el-form,
  > [class*='-form'],
  > [class*='-dlg'],
  > [class*='-dialog'] {
    max-width: 100%;
  }

  > .el-form + .el-form,
  > .el-form + .el-table,
  > .el-table + .el-form,
  > [class*='-table'] + [class*='-table'],
  > [class*='-form'] + [class*='-table'],
  > [class*='-table'] + [class*='-form'] {
    margin-top: var(--app-dialog-content-gap);
  }

  p {
    margin: 0 0 var(--app-dialog-content-gap);
    line-height: 1.6;
    color: var(--app-dialog-text-color);
  }

  /* 区块标题（蓝色竖线，与 smart-mgmt 其它页一致） */
  .app-dialog__section-title {
    position: relative;
    display: inline-block;
    width: fit-content;
    max-width: 100%;
    margin: 0 0 var(--app-section-title-margin-bottom);
    padding-left: var(--app-section-title-padding-left);
    font-size: var(--app-section-title-font-size);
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

  /* 块级表单（默认） */
  .el-form:not(.el-form--inline) {
    .el-form-item {
      display: flex;
      align-items: center;
      margin-bottom: var(--app-dialog-form-item-gap);
    }

    .el-form-item__label {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      height: auto;
      font-size: var(--app-filter-control-font-size);
      font-weight: 400;
      line-height: 1.4;
      color: var(--app-dialog-text-color);
      padding-right: var(--app-filter-label-padding-right);
    }

    .el-form-item__content {
      flex: 1;
      min-width: 0;
      line-height: 1.4;
      font-size: var(--app-filter-control-font-size);
    }

    .el-input,
    .el-select,
    .el-date-editor,
    .el-input-number {
      width: 100%;
    }
  }

  /* 行内表单：与 Element Plus .el-form--inline 一致，不被块级样式覆盖 */
  .el-form--inline {
    --el-form-inline-content-width: calc(220 * 100vw / var(--design-w));

    .el-form-item {
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
      margin-right: calc(24 * 100vw / var(--design-w));
      margin-bottom: var(--app-dialog-form-item-gap);
    }

    .el-form-item__label {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      height: auto;
      float: none;
      font-size: var(--app-filter-control-font-size);
      font-weight: 400;
      line-height: 1.4;
      color: var(--app-dialog-text-color);
      padding-right: var(--app-filter-label-padding-right);
    }

    .el-form-item__content {
      display: inline-flex;
      align-items: center;
      flex: none;
      width: auto;
      min-width: 0;
      line-height: 1.4;
      font-size: var(--app-filter-control-font-size);
    }

    /* 栅格两列：控件仍铺满列宽 */
    .el-row {
      width: 100%;
      margin-left: calc(var(--app-dialog-row-gutter) / -2) !important;
      margin-right: calc(var(--app-dialog-row-gutter) / -2) !important;
    }

    .el-row > .el-col {
      padding-left: calc(var(--app-dialog-row-gutter) / 2) !important;
      padding-right: calc(var(--app-dialog-row-gutter) / 2) !important;
    }

    .el-row > .el-col > .el-form-item {
      display: inline-flex;
      width: 100%;
      margin-right: 0;
    }

    .el-col .el-form-item__content {
      flex: 1;
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }

    /* 与日期框同宽：列内控件统一铺满内容区 */
    .el-col .el-input,
    .el-col .el-select,
    .el-col .el-date-editor,
    .el-col .el-input-number {
      width: 100% !important;
      max-width: 100%;
      box-sizing: border-box;
    }

    .el-col .el-select {
      display: block;
    }

    .el-col .el-select .el-select__wrapper {
      width: 100%;
      box-sizing: border-box;
    }

    .el-col .el-input-number .el-input__wrapper {
      width: 100% !important;
      box-sizing: border-box;
    }

    /* 无栅格、表单项直接挂在 form 下 */
    > .el-form-item {
      .el-input,
      .el-select,
      .el-date-editor,
      .el-input-number {
        width: var(--el-form-inline-content-width);
      }
    }
  }

  .el-row {
    margin-left: calc(var(--app-dialog-row-gutter) / -2) !important;
    margin-right: calc(var(--app-dialog-row-gutter) / -2) !important;
  }

  .el-row > .el-col {
    padding-left: calc(var(--app-dialog-row-gutter) / 2) !important;
    padding-right: calc(var(--app-dialog-row-gutter) / 2) !important;
  }

  .el-input,
  .el-select,
  .el-date-editor,
  .el-input-number {
    font-size: var(--app-control-input-font-size);
  }

  .el-input__wrapper,
  .el-select__wrapper {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: var(--app-control-input-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }

  .el-input__inner {
    font-size: var(--app-control-input-font-size);
    line-height: 1.5;
  }

  .el-date-editor.el-input {
    height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
  }

  .el-input-number .el-input__wrapper {
    padding-left: var(--app-control-input-padding-x);
    padding-right: var(--app-control-input-padding-x);
  }
}

.app-dialog__body .app-dialog__section-title {
  + .el-form,
  + .el-table,
  + [class*='-form'],
  + [class*='-table'],
  + [class*='-wrap'],
  + [class*='-list'] {
    margin-top: calc(var(--app-dialog-content-gap) / -2);
  }
}

.app-dialog__body {
  .el-alert,
  .el-descriptions,
  .el-table,
  .el-upload,
  .el-empty,
  .detail-text,
  [class$='__hint'],
  [class$='__tip'],
  [class*='detail-head'],
  [class*='summary'],
  [class*='invalid-table'],
  [class*='table-wrap'] {
    margin-bottom: var(--app-dialog-content-gap);
  }

  .el-table {
    max-width: 100%;
    color: var(--app-dialog-text-color);
    border-radius: var(--app-dialog-content-radius);
    overflow: hidden;
    --el-table-header-bg-color: var(--app-list-table-header-bg);
    --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg);
    --el-table-tr-bg-color: var(--app-list-table-row-bg);
  }

  .el-table__header-wrapper .el-table__cell {
    color: var(--app-dialog-title-color);
    font-size: var(--app-dialog-font-size);
    font-weight: var(--app-section-title-font-weight);
    background-color: var(--app-list-table-header-bg) !important;
  }

  .el-table__body .el-table__cell,
  .el-table__footer-wrapper .el-table__cell {
    color: var(--app-dialog-text-color);
    font-size: var(--app-dialog-font-size);
  }

  .el-table .cell {
    line-height: 1.45;
  }

  .el-alert,
  .el-upload,
  .el-upload-dragger {
    border-radius: var(--app-dialog-content-radius);
  }

  .el-empty {
    padding: calc(24 * 100vh / var(--design-h)) 0;
  }

  .detail-text,
  [class*='detail-head'],
  [class*='summary'] {
    box-sizing: border-box;
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: var(--app-dialog-text-color);
    line-height: 1.6;
    background-color: var(--app-dialog-muted-bg-color);
    border: 1px solid var(--app-dialog-muted-border-color);
    border-radius: var(--app-dialog-content-radius);
  }

  [class*='detail-head'],
  [class*='summary'] {
    display: flex;
    flex-wrap: wrap;
    gap: calc(8 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    align-items: center;
  }

  .el-textarea__inner {
    min-height: max(72px, calc(88 * 100vh / var(--design-h)));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: var(--app-control-input-font-size);
    line-height: 1.5;
    color: var(--app-dialog-text-color);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }

  .el-radio,
  .el-checkbox {
    color: var(--app-dialog-text-color);
    font-size: var(--app-dialog-font-size);
  }

  .el-radio__label,
  .el-checkbox__label {
    font-size: var(--app-dialog-font-size);
  }
}

.app-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: var(--app-dialog-footer-btn-gap);
  padding: var(--app-dialog-footer-pad-y) var(--app-dialog-footer-pad-x);

  .el-button {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    border-radius: var(--app-filter-bar-radius);
  }
}
</style>
