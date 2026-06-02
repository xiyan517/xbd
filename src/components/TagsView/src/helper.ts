import type { RouteMeta, RouteLocationNormalizedLoaded } from 'vue-router'
import { pathResolve } from '@/utils/routerHelper'

/** 默认首页路径（与 router 根 redirect 一致） */
export const AFFIX_HOME_PATH = '/dashboard/workplace'

/** 视为同一固定首页的路径（Analysis / Workplace 只保留一个标签） */
export const HOME_AFFIX_PATHS = ['/dashboard/workplace', '/dashboard/analysis'] as const

export const normalizeTagPath = (path: string) => {
  const p = (path || '').split('?')[0]
  const withSlash = p.startsWith('/') ? p : `/${p}`
  return withSlash.replace(/\/+$/, '') || '/'
}

export const isHomeAffixPath = (path: string) =>
  HOME_AFFIX_PATHS.some((p) => normalizeTagPath(path) === normalizeTagPath(p))

export const isHomeAffixRoute = (
  view: Pick<RouteLocationNormalizedLoaded, 'path' | 'name'>
): boolean => {
  if (view.name === 'Analysis' || view.name === 'Workplace') return true
  return isHomeAffixPath(view.path)
}

/** 固定标签去重键：多个首页路径合并为同一标签 */
export const getAffixTagKey = (
  view: Pick<RouteLocationNormalizedLoaded, 'path' | 'name' | 'meta'>
): string => {
  if (view.meta?.affix && !isHomeAffixRoute(view)) {
    return `affix:${normalizeTagPath(view.path)}`
  }
  if (isHomeAffixRoute(view)) return '__home_affix__'
  return normalizeTagPath(view.path)
}

/** 是否为固定标签（meta.affix 或默认首页） */
export const isAffixTag = (
  view: Pick<RouteLocationNormalizedLoaded, 'path' | 'meta' | 'name'> | string
): boolean => {
  if (typeof view === 'string') {
    return isHomeAffixPath(view)
  }
  if (view.meta?.affix) return true
  return isHomeAffixRoute(view)
}

/** 从路由树解析默认首页，用于 initTags */
export const findHomeAffixTag = (
  routes: AppRouteRecordRaw[],
  parentPath = ''
): RouteLocationNormalizedLoaded | null => {
  for (const route of routes) {
    const tagPath = pathResolve(parentPath, route.path)
    const matched =
      normalizeTagPath(tagPath) === normalizeTagPath(AFFIX_HOME_PATH) ||
      route.name === 'Analysis' || route.name === 'Workplace'
    if (matched) {
      const resolvedPath = normalizeTagPath(tagPath)
      return {
        ...route,
        path: resolvedPath,
        fullPath: resolvedPath,
        meta: { ...(route.meta as RouteMeta), affix: true }
      } as RouteLocationNormalizedLoaded
    }
    if (route.children?.length) {
      const child = findHomeAffixTag(route.children, tagPath)
      if (child) return child
    }
  }
  return null
}

/** 路由尚未注入时的默认首页固定标签 */
export const createDefaultHomeAffixTag = (): RouteLocationNormalizedLoaded =>
  ({
    path: AFFIX_HOME_PATH,
    fullPath: AFFIX_HOME_PATH,
    name: 'Workplace',
    meta: { affix: true, title: 'router.dashboard' }
  }) as RouteLocationNormalizedLoaded

export const dedupeAffixTags = (tags: RouteLocationNormalizedLoaded[]) => {
  const seen = new Set<string>()
  return tags.filter((tag) => {
    const key = getAffixTagKey(tag)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export const filterAffixTags = (routes: AppRouteRecordRaw[], parentPath = '') => {
  let tags: RouteLocationNormalizedLoaded[] = []
  routes.forEach((route) => {
    const meta = route.meta as RouteMeta
    const tagPath = pathResolve(parentPath, route.path)
    if (meta?.affix) {
      tags.push({ ...route, path: tagPath, fullPath: tagPath } as RouteLocationNormalizedLoaded)
    }
    if (route.children) {
      const tempTags: RouteLocationNormalizedLoaded[] = filterAffixTags(route.children, tagPath)
      if (tempTags.length >= 1) {
        tags = [...tags, ...tempTags]
      }
    }
  })

  return tags
}
