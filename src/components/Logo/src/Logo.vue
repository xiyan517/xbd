<script setup lang="ts">
import { ref, watch, computed, onMounted, unref } from 'vue'
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'
import { backgroundImageSet1x2x } from '@/assets/home/imageSetCss'
import { publicHomeAssetUrl } from '@/assets/home/publicHomeAssetUrl'
import logoSvg from '@/assets/imgs/logo.svg'

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('logo')

const appStore = useAppStore()

const show = ref(true)

const title = computed(() => appStore.getTitle)

const layout = computed(() => appStore.getLayout)

const collapse = computed(() => appStore.getCollapse)

onMounted(() => {
  if (unref(collapse)) show.value = false
})

watch(
  () => collapse.value,
  (collapse: boolean) => {
    if (unref(layout) === 'topLeft' || unref(layout) === 'cutMenu') {
      show.value = true
      return
    }
    if (!collapse) {
      setTimeout(() => {
        show.value = !collapse
      }, 400)
    } else {
      show.value = !collapse
    }
  }
)

watch(
  () => layout.value,
  (layout) => {
    if (layout === 'top' || layout === 'cutMenu') {
      show.value = true
    } else {
      if (unref(collapse)) {
        show.value = false
      } else {
        show.value = true
      }
    }
  }
)

/** classic：左侧 Logo 行背景 */
const classicLogoRowStyle = computed(() => ({
  backgroundImage: backgroundImageSet1x2x(
    publicHomeAssetUrl('Rectangle31.png'),
    publicHomeAssetUrl('Rectangle31@2x.png')
  ),
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center center'
}))
</script>

<template>
  <div>
    <router-link
      :style="layout === 'classic' ? classicLogoRowStyle : undefined"
      :class="[
        prefixCls,
        layout !== 'classic' ? `${prefixCls}__Top` : '',
        'flex !h-[var(--logo-height)] items-center cursor-pointer decoration-none overflow-hidden',
        layout === 'classic' ? 'relative px-6px gap-4px' : 'relative px-4px'
      ]"
      to="/"
    >
      <img
        :src="logoSvg"
        alt="logo"
        class="logo-img shrink-0 object-contain"
        :class="layout === 'classic' ? 'logo-img--classic' : 'logo-img--default'"
        draggable="false"
      />
      <div
        v-if="show"
        :class="
          layout === 'classic'
            ? 'logo-title--classic'
            : [
                'logo-title--top font-700',
                layout === 'topLeft' || layout === 'top' || layout === 'cutMenu'
                  ? 'text-[var(--top-header-text-color)]'
                  : 'text-[var(--logo-title-text-color)]'
              ]
        "
      >
        {{ title }}
      </div>
    </router-link>
  </div>
</template>

<style scoped lang="less">
.logo-img {
  display: block;
}

.logo-img--classic {
  width: var(--logo-img-classic-width);
  height: var(--logo-img-classic-height);
}

.logo-img--default {
  width: calc(var(--logo-height) - 2px);
  height: calc(var(--logo-height) - 2px);
  max-height: calc(var(--top-tool-height) - 2px);
}

.logo-title--top {
  font-size: var(--logo-title-top-font-size);
  line-height: var(--logo-height);
}

/* classic 系统名称：与设计稿一致（小标仍为单独 img，见蓝湖标注） */
.logo-title--classic {
  box-sizing: border-box;
  width: var(--logo-title-classic-width);
  height: var(--logo-title-classic-line-height);
  font-family: 'Source Han Sans CN', 'Noto Sans SC', 'Microsoft YaHei', sans-serif;
  font-weight: 700;
  font-size: var(--logo-title-classic-font-size);
  color: #ffffff;
  text-align: left;
  font-style: normal;
  text-transform: none;
  line-height: var(--logo-title-classic-line-height);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
