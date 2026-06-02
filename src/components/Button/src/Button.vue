<script setup lang="ts">
import { useDesign } from '@/hooks/web/useDesign'
import { ElButton, ComponentSize, ButtonType } from 'element-plus'
import { PropType, Component, computed, unref } from 'vue'
import { useAppStore } from '@/store/modules/app'

const appStore = useAppStore()

const getTheme = computed(() => appStore.getTheme)

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('button')

const props = defineProps({
  // 组件尺寸属性
  size: {
    type: String as PropType<ComponentSize>,
    default: undefined
  },
  // 按钮类型属性
  type: {
    type: String as PropType<ButtonType>,
    default: 'default'
  },
  // 是否禁用属性
  disabled: {
    type: Boolean,
    default: false
  },
  // 是否为纯色样式
  plain: {
    type: Boolean,
    default: false
  },
  // 是否仅显示文字
  text: {
    type: Boolean,
    default: false
  },
  // 是否显示背景
  bg: {
    type: Boolean,
    default: false
  },
  // 是否显示为链接样式
  link: {
    type: Boolean,
    default: false
  },
  // 是否显示圆角
  round: {
    type: Boolean,
    default: false
  },
  // 是否显示为圆形按钮
  circle: {
    type: Boolean,
    default: false
  },
  // 是否显示加载中状态
  loading: {
    type: Boolean,
    default: false
  },
  // 自定义加载中图标
  loadingIcon: {
    type: [String, Object] as PropType<String | Component>,
    default: undefined
  },
  // 自定义图标
  icon: {
    type: [String, Object] as PropType<String | Component>,
    default: undefined
  },
  // 是否自动获取焦点
  autofocus: {
    type: Boolean,
    default: false
  },
  // 按钮的原生类型
  nativeType: {
    type: String as PropType<'button' | 'submit' | 'reset'>,
    default: 'button'
  },
  // 是否在按键后自动插入空格
  autoInsertSpace: {
    type: Boolean,
    default: false
  },
  // 自定义按钮颜色
  color: {
    type: String,
    default: ''
  },
  // 是否使用较深的颜色
  darker: {
    type: Boolean,
    default: false
  },
  // 自定义按钮渲染所使用的HTML标签或组件
  tag: {
    type: [String, Object] as PropType<String | Component>,
    default: 'button'
  }
})

const emits = defineEmits(['click'])

const color = computed(() => {
  const { type } = props
  if (type === 'primary') {
    return unref(getTheme).elColorPrimary
  }
  return ''
})

const style = computed(() => {
  const { type } = props
  if (type === 'primary') {
    return '--el-button-text-color: #fff; --el-button-hover-text-color: #fff'
  }
  return ''
})
</script>

<template>
  <ElButton
:class="`${prefixCls} color-#fff`" v-bind="{ ...props }" :color="color" :style="style"
    @click="() => emits('click')">
    <slot></slot>
    <slot name="icon"></slot>
    <slot name="loading"></slot>
  </ElButton>
</template>
