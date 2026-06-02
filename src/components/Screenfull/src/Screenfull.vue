<script setup lang="ts">
import { useFullscreen } from '@vueuse/core'
import { useDesign } from '@/hooks/web/useDesign'
import { headerScreenfullIconStyle } from '@/assets/home/headerScreenfullIconStyle'

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('screenfull')

const { toggle, isFullscreen } = useFullscreen()

const toggleFullscreen = () => {
  toggle()
}

/** 蓝湖仅一张 Icon 时进出全屏共用；若有 `Icon-exit@2x` 可再拆 */
</script>

<template>
  <div
    :class="prefixCls"
    class="screenfull-slot"
    role="button"
    tabindex="0"
    :aria-label="isFullscreen ? '退出全屏' : '全屏'"
    @click="toggleFullscreen"
    @keydown.enter.prevent="toggleFullscreen"
    @keydown.space.prevent="toggleFullscreen"
  >
    <span
      class="screenfull-icon block shrink-0"
      :class="{ 'screenfull-icon--exit': isFullscreen }"
      :style="isFullscreen ? undefined : headerScreenfullIconStyle"
    ></span>
  </div>
</template>

<style scoped lang="less">
@prefix-cls: ~'@{namespace}-screenfull';

.screenfull-slot {
  box-sizing: border-box;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  min-width: var(--tool-header-screenfull-icon-width);
  height: 100%;
  padding: 0 calc(var(--tool-header-screenfull-icon-width) * 0.52);
  cursor: pointer;
}

.screenfull-icon {
  position: relative;
  box-sizing: border-box;
  width: var(--tool-header-screenfull-icon-width);
  height: var(--tool-header-screenfull-icon-height);
}

.screenfull-icon--exit {
  color: #fff;
  background: none !important;

  &::before,
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background-repeat: no-repeat;
    background-size:
      42% 2px,
      2px 42%,
      42% 2px,
      2px 42%;
  }

  &::before {
    background-image:
      linear-gradient(currentColor, currentColor),
      linear-gradient(currentColor, currentColor),
      linear-gradient(currentColor, currentColor),
      linear-gradient(currentColor, currentColor);
    background-position:
      right top,
      right top,
      left bottom,
      left bottom;
  }

  &::after {
    background-image:
      linear-gradient(currentColor, currentColor),
      linear-gradient(currentColor, currentColor),
      linear-gradient(currentColor, currentColor),
      linear-gradient(currentColor, currentColor);
    background-position:
      left top,
      left top,
      right bottom,
      right bottom;
  }
}

.@{prefix-cls}.custom-hover {
  transition: background-color var(--transition-time-02);

  &:hover {
    background-color: rgba(255, 255, 255, 0.6) !important;

    .screenfull-icon {
      filter: brightness(0);
      opacity: 0.8;
    }

    .screenfull-icon--exit {
      color: #000;
      filter: none;
    }
  }
}
</style>
