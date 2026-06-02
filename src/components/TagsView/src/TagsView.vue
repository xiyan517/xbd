<script setup lang="ts">
import { onMounted, onUnmounted, watch, computed, unref, ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { usePermissionStore } from '@/store/modules/permission'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { useAppStore } from '@/store/modules/app'
import { useI18n } from '@/hooks/web/useI18n'
import {
  filterAffixTags,
  findHomeAffixTag,
  createDefaultHomeAffixTag,
  dedupeAffixTags,
  isAffixTag
} from './helper'
import TagsViewItem from './TagsViewItem.vue'
import { ContextMenu, ContextMenuExpose, ContextMenuSchema } from '@/components/ContextMenu'
import { useDesign } from '@/hooks/web/useDesign'
import { ElScrollbar } from 'element-plus'
import { useScrollTo } from '@/hooks/event/useScrollTo'
import { useTagsView } from '@/hooks/web/useTagsView'
import { cloneDeep } from 'lodash-es'
import { pickRouteTitleText } from '@/utils/routeTitle'

const TAG_GAP = 4
const HORIZONTAL_PADDING = 4
const VIRTUAL_THRESHOLD = 15
const VIRTUAL_BUFFER = 3

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('tags-view')

const { t } = useI18n()

const { currentRoute, push } = useRouter()

const { closeAll, closeLeft, closeRight, closeOther, closeCurrent, refreshPage } = useTagsView()

const permissionStore = usePermissionStore()

const routers = computed(() => permissionStore.getRouters)

const tagsViewStore = useTagsViewStore()

const visitedViews = computed(() => tagsViewStore.getVisitedViews)

const affixTagArr = ref<RouteLocationNormalizedLoaded[]>([])

const selectedTag = computed(() => tagsViewStore.getSelectedTag)

const setSelectTag = tagsViewStore.setSelectedTag

const appStore = useAppStore()

const isDark = computed(() => appStore.getIsDark)

const tagTitleLabel = (item: RouteLocationNormalizedLoaded) => {
  const key = pickRouteTitleText(
    item.meta,
    typeof item.name === 'string' ? item.name : '',
    item.path
  )
  return key ? t(key) : ''
}

const tagTitleMap = computed(() => {
  const map = new Map<string, string>()
  for (const item of unref(visitedViews)) {
    map.set(item.fullPath, tagTitleLabel(item))
  }
  return map
})

const tagItemWidth = ref(0)
const containerWidth = ref(0)

const itemStride = computed(() => (tagItemWidth.value || 100) + TAG_GAP)

const updateMeasurements = () => {
  const wrap$ = unref(scrollbarRef)?.wrapRef
  if (wrap$) {
    containerWidth.value = wrap$.clientWidth
  }
  const root = document.getElementById(prefixCls)
  const sample = root?.querySelector(`.${prefixCls}__item`) as HTMLElement | null
  if (sample?.offsetWidth) {
    tagItemWidth.value = sample.offsetWidth
  }
}

const renderSlice = computed(() => {
  const views = unref(visitedViews)
  const total = views.length
  if (total <= VIRTUAL_THRESHOLD || !tagItemWidth.value) {
    return { start: 0, end: total, offsetLeft: 0, offsetRight: 0 }
  }

  const stride = itemStride.value
  const scrollLeft = scrollLeftNumber.value
  const viewWidth = containerWidth.value || stride * 10

  let start = Math.max(0, Math.floor(scrollLeft / stride) - VIRTUAL_BUFFER)
  let end = Math.min(total, Math.ceil((scrollLeft + viewWidth) / stride) + VIRTUAL_BUFFER)

  const activeIdx = views.findIndex((v) => isActive(v))
  if (activeIdx >= 0) {
    start = Math.min(start, Math.max(0, activeIdx - VIRTUAL_BUFFER))
    end = Math.max(end, Math.min(total, activeIdx + VIRTUAL_BUFFER + 1))
  }

  return {
    start,
    end,
    offsetLeft: start * stride,
    offsetRight: (total - end) * stride
  }
})

const visibleTags = computed(() => {
  const { start, end } = renderSlice.value
  return unref(visitedViews)
    .slice(start, end)
    .map((item, i) => ({ item, index: start + i }))
})

const tagsContentStyle = computed(() => {
  const total = unref(visitedViews).length
  if (total <= VIRTUAL_THRESHOLD || !tagItemWidth.value) {
    return undefined
  }
  const width = HORIZONTAL_PADDING * 2 + total * itemStride.value - TAG_GAP
  return { minWidth: `${width}px` }
})

const buildTagMenuSchema = (item: RouteLocationNormalizedLoaded): ContextMenuSchema[] => {
  const views = unref(visitedViews)
  return [
    {
      icon: 'ant-design:sync-outlined',
      label: t('common.reload'),
      disabled: selectedTag.value?.fullPath !== item.fullPath,
      command: () => {
        refreshSelectedTag(item)
      }
    },
    {
      icon: 'ant-design:close-outlined',
      label: t('common.closeTab'),
      disabled: isAffixTag(item),
      command: () => {
        closeSelectedTag(item)
      }
    },
    {
      divided: true,
      icon: 'ant-design:vertical-right-outlined',
      label: t('common.closeTheLeftTab'),
      disabled:
        !!views.length &&
        (item.fullPath === views[0].fullPath || selectedTag.value?.fullPath !== item.fullPath),
      command: () => {
        closeLeftTags()
      }
    },
    {
      icon: 'ant-design:vertical-left-outlined',
      label: t('common.closeTheRightTab'),
      disabled:
        !!views.length &&
        (item.fullPath === views[views.length - 1].fullPath ||
          selectedTag.value?.fullPath !== item.fullPath),
      command: () => {
        closeRightTags()
      }
    },
    {
      divided: true,
      icon: 'ant-design:tag-outlined',
      label: t('common.closeOther'),
      disabled: selectedTag.value?.fullPath !== item.fullPath,
      command: () => {
        closeOthersTags()
      }
    },
    {
      icon: 'ant-design:line-outlined',
      label: t('common.closeAll'),
      command: () => {
        closeAllTags()
      }
    }
  ]
}

const tagContextMenuRef = ref<ComponentRef<typeof ContextMenu & ContextMenuExpose>>()
const tagContextMenuTrigger = ref<HTMLElement>()
const tagContextMenuTarget = ref<RouteLocationNormalizedLoaded>()

const tagContextMenuSchema = computed(() => {
  const item = tagContextMenuTarget.value
  return item ? buildTagMenuSchema(item) : []
})

const openTagContextMenu = (event: MouseEvent, item: RouteLocationNormalizedLoaded) => {
  event.preventDefault()
  tagContextMenuTarget.value = item
  setSelectTag(item)
  tagContextMenuTrigger.value = event.currentTarget as HTMLElement
  nextTick(() => {
    tagContextMenuRef.value?.elDropdownMenuRef?.handleOpen?.()
  })
}

const onTagContextMenuVisibleChange = (visible: boolean) => {
  if (!visible) {
    tagContextMenuTrigger.value = undefined
  }
}

// 初始化tag
const initTags = () => {
  tagsViewStore.dedupeVisitedViews()
  const fromRoutes = dedupeAffixTags(filterAffixTags(unref(routers)))
  const homeTag = findHomeAffixTag(unref(routers)) ?? createDefaultHomeAffixTag()
  const affixTags = fromRoutes.some((t) => isAffixTag(t))
    ? fromRoutes
    : dedupeAffixTags([homeTag, ...fromRoutes])
  affixTagArr.value = affixTags
  for (const tag of affixTags) {
    // Must have tag name
    if (tag.name) {
      tagsViewStore.addVisitedView(cloneDeep(tag))
    }
  }
  tagsViewStore.dedupeVisitedViews()
}

// 新增tag
const addTags = () => {
  const { name } = unref(currentRoute)
  if (name) {
    setSelectTag(unref(currentRoute))
    tagsViewStore.addView(unref(currentRoute))
  }
}

// 关闭选中的tag
const closeSelectedTag = (view: RouteLocationNormalizedLoaded) => {
  closeCurrent(view, () => {
    if (isActive(view)) {
      toLastView()
    }
  })
}

// 去最后一个
const toLastView = () => {
  const visitedViews = tagsViewStore.getVisitedViews
  const latestView = visitedViews.slice(-1)[0]
  if (latestView) {
    push(latestView)
  } else {
    if (
      unref(currentRoute).path === permissionStore.getAddRouters[0].path ||
      unref(currentRoute).path === permissionStore.getAddRouters[0].redirect
    ) {
      addTags()
      return
    }
    // You can set another route
    push(permissionStore.getAddRouters[0].path)
  }
}

// 关闭全部
const closeAllTags = () => {
  closeAll(() => {
    toLastView()
  })
}

// 关闭其它
const closeOthersTags = () => {
  closeOther()
}

// 重新加载
const refreshSelectedTag = async (view?: RouteLocationNormalizedLoaded) => {
  refreshPage(view)
}

// 关闭左侧
const closeLeftTags = () => {
  closeLeft()
}

// 关闭右侧
const closeRightTags = () => {
  closeRight()
}

// 滚动到选中的tag
const moveToCurrentTag = async () => {
  await nextTick()
  for (const v of unref(visitedViews)) {
    if (v.fullPath === unref(currentRoute).path) {
      moveToTarget(v)
      if (v.fullPath !== unref(currentRoute).fullPath) {
        tagsViewStore.updateVisitedView(unref(currentRoute))
      }

      break
    }
  }
}

const scrollToPosition = (to: number) => {
  const wrap$ = unref(scrollbarRef)?.wrapRef
  if (!wrap$) return
  const { start } = useScrollTo({
    el: wrap$,
    position: 'scrollLeft',
    to,
    duration: 500
  })
  start()
}

const getTagOffsetLeft = (index: number) => {
  return HORIZONTAL_PADDING + index * itemStride.value
}

const moveToTarget = (currentTag: RouteLocationNormalizedLoaded) => {
  const wrap$ = unref(scrollbarRef)?.wrapRef
  if (!wrap$ || !tagItemWidth.value) return

  const views = unref(visitedViews)
  const currentIndex = views.findIndex((v) => v.fullPath === currentTag.fullPath)
  if (currentIndex === -1) return

  const tabWidth = tagItemWidth.value
  const wrapWidth = wrap$.offsetWidth
  const maxScroll = Math.max(0, wrap$.scrollWidth - wrapWidth)

  if (currentIndex === 0) {
    scrollToPosition(0)
    return
  }
  if (currentIndex === views.length - 1) {
    scrollToPosition(maxScroll)
    return
  }

  const tagOffsetLeft = getTagOffsetLeft(currentIndex)
  const activeExtra = isActive(currentTag) ? 10 : 0
  const tagOffsetRight = tagOffsetLeft + tabWidth + activeExtra
  const scrollLeft = unref(scrollLeftNumber)

  if (tagOffsetRight > scrollLeft + wrapWidth) {
    scrollToPosition(tagOffsetRight - wrapWidth)
  } else if (tagOffsetLeft < scrollLeft) {
    scrollToPosition(tagOffsetLeft)
  }
}

// 是否是当前tag
const isActive = (route: RouteLocationNormalizedLoaded): boolean => {
  return route.path === unref(currentRoute).path
}

// elscroll 实例
const scrollbarRef = ref<ComponentRef<typeof ElScrollbar>>()

// 保存滚动位置
const scrollLeftNumber = ref(0)

const scroll = ({ scrollLeft }) => {
  scrollLeftNumber.value = scrollLeft as number
}

// 移动到某个位置
const move = (to: number) => {
  const wrap$ = unref(scrollbarRef)?.wrapRef
  const { start } = useScrollTo({
    el: wrap$!,
    position: 'scrollLeft',
    to: unref(scrollLeftNumber) + to,
    duration: 500
  })
  start()
}

let resizeObserver: ResizeObserver | undefined

onMounted(() => {
  initTags()
  addTags()
  nextTick(updateMeasurements)

  const wrap$ = unref(scrollbarRef)?.wrapRef
  if (wrap$) {
    resizeObserver = new ResizeObserver(() => updateMeasurements())
    resizeObserver.observe(wrap$)
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})

watch(
  () => currentRoute.value,
  () => {
    addTags()
    moveToCurrentTag()
  }
)

watch(
  () => unref(visitedViews).length,
  () => nextTick(updateMeasurements)
)
</script>

<template>
  <div
    :id="prefixCls"
    :class="prefixCls"
    class="flex w-full relative"
    :style="{ backgroundColor: 'var(--tags-view-bg-color)' }"
  >
    <span
      :class="`${prefixCls}__tool ${prefixCls}__tool--first`"
      class="w-[var(--tags-view-height)] h-[var(--tags-view-height)] flex items-center justify-center cursor-pointer"
      @click="move(-200)"
    >
      <Icon
        icon="ep:d-arrow-left"
        color="var(--el-text-color-placeholder)"
        :hover-color="isDark ? '#fff' : 'var(--el-color-black)'"
      />
    </span>
    <div class="overflow-hidden flex-1">
      <ElScrollbar ref="scrollbarRef" class="h-full" @scroll="scroll">
        <div
          class="flex h-full items-end gap-4px px-4px"
          :style="tagsContentStyle"
        >
          <div
            v-if="renderSlice.offsetLeft"
            :style="{ width: `${renderSlice.offsetLeft}px`, flexShrink: 0 }"
          ></div>
          <TagsViewItem
            v-for="{ item } in visibleTags"
            v-memo="[item.fullPath, isActive(item), selectedTag?.fullPath]"
            :key="item.fullPath"
            :item="item"
            :active="isActive(item)"
            :affix="isAffixTag(item)"
            :title="tagTitleMap.get(item.fullPath) || ''"
            :prefix-cls="prefixCls"
            @close="closeSelectedTag"
            @contextmenu="openTagContextMenu"
          />
          <div
            v-if="renderSlice.offsetRight"
            :style="{ width: `${renderSlice.offsetRight}px`, flexShrink: 0 }"
          ></div>
        </div>
      </ElScrollbar>
    </div>
    <ContextMenu
      ref="tagContextMenuRef"
      class="!absolute !w-0 !h-0 !overflow-hidden !opacity-0 !pointer-events-none"
      virtual-triggering
      :virtual-ref="tagContextMenuTrigger"
      :schema="tagContextMenuSchema"
      :tag-item="tagContextMenuTarget"
      @visible-change="onTagContextMenuVisibleChange"
    />
    <span
      :class="`${prefixCls}__tool`"
      class="w-[var(--tags-view-height)] h-[var(--tags-view-height)] flex items-center justify-center cursor-pointer"
      @click="move(200)"
    >
      <Icon
        icon="ep:d-arrow-right"
        color="var(--el-text-color-placeholder)"
        :hover-color="isDark ? '#fff' : 'var(--el-color-black)'"
      />
    </span>
    <span
      :class="`${prefixCls}__tool`"
      class="w-[var(--tags-view-height)] h-[var(--tags-view-height)] flex items-center justify-center cursor-pointer"
      @click="refreshSelectedTag(selectedTag)"
    >
      <Icon
        icon="ant-design:reload-outlined"
        color="var(--el-text-color-placeholder)"
        :hover-color="isDark ? '#fff' : 'var(--el-color-black)'"
      />
    </span>
    <ContextMenu
      trigger="click"
      :schema="[
        {
          icon: 'ant-design:sync-outlined',
          label: t('common.reload'),
          command: () => {
            refreshSelectedTag(selectedTag)
          }
        },
        {
          icon: 'ant-design:close-outlined',
          label: t('common.closeTab'),
          disabled: !!(selectedTag && isAffixTag(selectedTag)),
          command: () => {
            if (selectedTag) closeSelectedTag(selectedTag)
          }
        },
        {
          divided: true,
          icon: 'ant-design:vertical-right-outlined',
          label: t('common.closeTheLeftTab'),
          disabled: !!visitedViews?.length && selectedTag?.fullPath === visitedViews[0].fullPath,
          command: () => {
            closeLeftTags()
          }
        },
        {
          icon: 'ant-design:vertical-left-outlined',
          label: t('common.closeTheRightTab'),
          disabled:
            !!visitedViews?.length &&
            selectedTag?.fullPath === visitedViews[visitedViews.length - 1].fullPath,
          command: () => {
            closeRightTags()
          }
        },
        {
          divided: true,
          icon: 'ant-design:tag-outlined',
          label: t('common.closeOther'),
          command: () => {
            closeOthersTags()
          }
        },
        {
          icon: 'ant-design:line-outlined',
          label: t('common.closeAll'),
          command: () => {
            closeAllTags()
          }
        }
      ]"
    >
      <span
        :class="`${prefixCls}__tool`"
        class="w-[var(--tags-view-height)] h-[var(--tags-view-height)] flex items-center justify-center cursor-pointer block"
      >
        <Icon
          icon="ant-design:setting-outlined"
          color="var(--el-text-color-placeholder)"
          :hover-color="isDark ? '#fff' : 'var(--el-color-black)'"
        />
      </span>
    </ContextMenu>
  </div>
</template>

<style lang="less" scoped>
@prefix-cls: ~'@{namespace}-tags-view';

.@{prefix-cls} {
  align-items: flex-end;
  border-bottom: 3px solid var(--tags-view-tab-bar-color);

  :deep(.@{elNamespace}-scrollbar__view) {
    display: flex;
    align-items: flex-end;
    height: 100%;
  }

  &__tool {
    position: relative;
    align-self: stretch;
    font-size: var(--tags-view-tool-icon-size);

    :deep(.@{elNamespace}-icon),
    :deep(.iconify) {
      font-size: inherit;
    }

    :deep(svg) {
      width: 1em;
      height: 1em;
    }

    &::before {
      position: absolute;
      top: 1px;
      left: 0;
      width: 100%;
      height: calc(~'100% - 1px');
      border-left: 1px solid var(--top-tool-border-color, #e0e6ef);
      content: '';
    }

    &--first {
      &::before {
        border-right: 1px solid var(--top-tool-border-color, #e0e6ef);
        border-left: none;
      }
    }
  }

  &__item {
    padding: 0 15px;
    position: relative;
    flex-shrink: 0;
    width: var(--tags-view-tab-width);
    min-width: var(--tags-view-tab-width);
    max-width: var(--tags-view-tab-width);
    margin-bottom: 0;
    font-size: var(--tags-view-font-size);
    height: calc(var(--tags-view-height) - 7px);
    cursor: pointer;
    color: var(--tags-view-tab-inactive-text);
    background: var(--tags-view-tab-inactive-bg);
    border: none;
    border-radius: var(--tags-view-tab-radius) var(--tags-view-tab-radius) 0 0;
    box-shadow: 0 1px 2px rgb(13 121 243 / 6%);
    transition:
      color var(--transition-time-02),
      background var(--transition-time-02);

    &--close {
      position: absolute;
      top: 50%;
      right: 4px;
      display: block;
      font-size: var(--tags-view-close-icon-size);
      transform: translateY(-50%);

      :deep(svg) {
        width: 1em;
        height: 1em;
        color: var(--tags-view-tab-inactive-close) !important;
      }
    }

    &:not(.is-active):hover {
      color: var(--tags-view-tab-active-text);
    }
  }

  &__item.is-active {
    margin-right: 5px;
    margin-left: 5px;
    font-weight: 600;
    height: calc(var(--tags-view-height) - 7px);
    font-size: var(--tags-view-font-size);
    color: var(--tags-view-tab-active-text);
    background: var(--tags-view-tab-active-bg);
    box-shadow: none;

    .@{prefix-cls}__item--close {
      :deep(svg) {
        color: var(--tags-view-tab-active-close) !important;
      }
    }

    &::before,
    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      width: 10px;
      height: 10px;
    }

    &::before {
      left: -10px;
      background: radial-gradient(circle at top left, transparent 10px, #b5d5ff 10px);
    }

    &::after {
      right: -10px;
      background: radial-gradient(circle at top right, transparent 10px, #b5d5ff 10px);
    }
  }
}

.dark {
  .@{prefix-cls} {
    &__item {
      color: var(--el-text-color-regular);
      background: var(--el-bg-color-overlay);
    }

    &__item.is-active {
      color: var(--el-text-color-primary);
      background-color: var(--el-color-primary-light-7);
    }
  }
}
</style>

