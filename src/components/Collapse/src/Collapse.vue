<script setup lang="ts">
import { computed, unref } from 'vue'
import { useAppStore } from '@/store/modules/app'
import { propTypes } from '@/utils/propTypes'
import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ inheritAttrs: false })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('collapse')

defineProps({
  color: propTypes.string.def('')
})

const appStore = useAppStore()

const collapse = computed(() => appStore.getCollapse)

const toggleCollapse = () => {
  const collapsed = unref(collapse)
  appStore.setCollapse(!collapsed)
}
</script>

<template>
  <div v-bind="$attrs" :class="[prefixCls, 'layout-border__right']" @click="toggleCollapse">
    <Icon
      :icon="collapse ? 'ant-design:menu-unfold-outlined' : 'ant-design:menu-fold-outlined'"
      :color="color"
      class="collapse-icon cursor-pointer"
    />
  </div>
</template>

<style scoped lang="less">
@prefix-cls: ~'@{namespace}-collapse';

.@{prefix-cls} {
  position: relative;
  box-sizing: border-box;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 var(--tool-header-collapse-padding-x) 0 var(--tool-header-collapse-padding-left);
  cursor: pointer;

  .collapse-icon {
    font-size: var(--tool-header-collapse-icon-size);

    :deep(svg) {
      width: 1em;
      height: 1em;
    }
  }
}

.@{prefix-cls}.custom-hover:hover {
  background-color: transparent !important;
}

.@{prefix-cls}.layout-border__right::after {
  background-color: rgba(255, 255, 255, 0.35);
}
</style>
  