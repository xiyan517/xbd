import router from '@/router'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { getRawRoute } from '@/utils/routerHelper'
import { defineStore } from 'pinia'
import { store } from '../index'
import { findIndex } from '@/utils'
import { useUserStoreWithOut } from './user'
import { pickRouteTitleText } from '@/utils/routeTitle'
import { isAffixTag, getAffixTagKey, isHomeAffixRoute } from '@/components/TagsView/src/helper'

export interface TagsViewState {
  visitedViews: RouteLocationNormalizedLoaded[]
  cachedViews: Set<string>
  selectedTag?: RouteLocationNormalizedLoaded
}

export const useTagsViewStore = defineStore('tagsView', {
  state: (): TagsViewState => ({
    visitedViews: [],
    cachedViews: new Set(),
    selectedTag: undefined
  }),
  getters: {
    getVisitedViews(): RouteLocationNormalizedLoaded[] {
      return this.visitedViews
    },
    getCachedViews(): string[] {
      return Array.from(this.cachedViews)
    },
    getSelectedTag(): RouteLocationNormalizedLoaded | undefined {
      return this.selectedTag
    }
  },
  actions: {
    // 新增缓存和tag
    addView(view: RouteLocationNormalizedLoaded): void {
      this.addVisitedView(view)
      this.addCachedView()
    },
    // 新增tag
    addVisitedView(view: RouteLocationNormalizedLoaded) {
      if (view.meta?.noTagsView) return
      const tagKey = getAffixTagKey(view)
      const existingIndex = this.visitedViews.findIndex((v) => getAffixTagKey(v) === tagKey)
      const tagTitle =
        pickRouteTitleText(
          view.meta,
          typeof view.name === 'string' ? view.name : '',
          view.path
        ) || 'no-name'
      if (existingIndex > -1) {
        if (isHomeAffixRoute(view)) {
          this.visitedViews[existingIndex] = Object.assign({}, view, {
            meta: { ...view.meta, affix: true },
            title: tagTitle
          })
        }
        return
      }
      const tagView = isAffixTag(view)
        ? Object.assign({}, view, { meta: { ...view.meta, affix: true } })
        : view
      this.visitedViews.push(
        Object.assign({}, tagView, {
          title: tagTitle
        })
      )
    },
    // 新增缓存
    addCachedView() {
      const cacheMap: Set<string> = new Set()
      for (const v of this.visitedViews) {
        const item = getRawRoute(v)
        const needCache = !item?.meta?.noCache
        if (!needCache) {
          continue
        }
        const name = item.name as string
        cacheMap.add(name)
      }
      if (Array.from(this.cachedViews).sort().toString() === Array.from(cacheMap).sort().toString())
        return
      this.cachedViews = cacheMap
    },
    // 删除某个
    delView(view: RouteLocationNormalizedLoaded) {
      this.delVisitedView(view)
      this.addCachedView()
    },
    // 删除tag
    delVisitedView(view: RouteLocationNormalizedLoaded) {
      if (isAffixTag(view)) return
      const tagKey = getAffixTagKey(view)
      for (const [i, v] of this.visitedViews.entries()) {
        if (getAffixTagKey(v) === tagKey) {
          this.visitedViews.splice(i, 1)
          break
        }
      }
    },
    // 删除缓存
    delCachedView() {
      const route = router.currentRoute.value
      const index = findIndex<string>(this.getCachedViews, (v) => v === route.name)
      if (index > -1) {
        this.cachedViews.delete(this.getCachedViews[index])
      }
    },
    // 删除所有缓存和tag
    delAllViews() {
      this.delAllVisitedViews()
      this.addCachedView()
    },
    // 删除所有tag
    delAllVisitedViews() {
      const userStore = useUserStoreWithOut()

      // const affixTags = this.visitedViews.filter((tag) => tag.meta.affix)
      this.visitedViews = userStore.getUserInfo
        ? this.visitedViews.filter((tag) => isAffixTag(tag))
        : []
    },
    // 删除其它
    delOthersViews(view: RouteLocationNormalizedLoaded) {
      this.delOthersVisitedViews(view)
      this.addCachedView()
    },
    // 删除其它tag
    delOthersVisitedViews(view: RouteLocationNormalizedLoaded) {
      const tagKey = getAffixTagKey(view)
      this.visitedViews = this.visitedViews.filter((v) => {
        return isAffixTag(v) || getAffixTagKey(v) === tagKey
      })
    },
    // 删除左侧
    delLeftViews(view: RouteLocationNormalizedLoaded) {
      const tagKey = getAffixTagKey(view)
      const index = findIndex<RouteLocationNormalizedLoaded>(
        this.visitedViews,
        (v) => getAffixTagKey(v) === tagKey
      )
      if (index > -1) {
        this.visitedViews = this.visitedViews.filter((v, i) => {
          return isAffixTag(v) || getAffixTagKey(v) === tagKey || i > index
        })
        this.addCachedView()
      }
    },
    // 删除右侧
    delRightViews(view: RouteLocationNormalizedLoaded) {
      const tagKey = getAffixTagKey(view)
      const index = findIndex<RouteLocationNormalizedLoaded>(
        this.visitedViews,
        (v) => getAffixTagKey(v) === tagKey
      )
      if (index > -1) {
        this.visitedViews = this.visitedViews.filter((v, i) => {
          return isAffixTag(v) || getAffixTagKey(v) === tagKey || i < index
        })
        this.addCachedView()
      }
    },
    updateVisitedView(view: RouteLocationNormalizedLoaded) {
      const tagKey = getAffixTagKey(view)
      for (let i = 0; i < this.visitedViews.length; i++) {
        if (getAffixTagKey(this.visitedViews[i]) === tagKey) {
          this.visitedViews[i] = Object.assign(this.visitedViews[i], view)
          break
        }
      }
    },
    /** 合并重复的首页等固定标签（兼容历史状态） */
    dedupeVisitedViews() {
      const seen = new Set<string>()
      this.visitedViews = this.visitedViews.filter((view) => {
        const key = getAffixTagKey(view)
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
    },
    // 设置当前选中的tag
    setSelectedTag(tag: RouteLocationNormalizedLoaded) {
      this.selectedTag = tag
    },
    setTitle(title: string, path?: string) {
      for (const v of this.visitedViews) {
        if (v.path === (path ?? this.selectedTag?.path)) {
          v.meta.title = title
          break
        }
      }
    }
  },
  persist: false
})

export const useTagsViewStoreWithOut = () => {
  return useTagsViewStore(store)
}
