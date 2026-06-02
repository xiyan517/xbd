import router from '@/router'

/** 管理座舱独立大屏路由（无侧栏 Layout） */
export const COCKPIT_PATH_PREFIX = '/cockpit'

/** 集控独立大屏前缀（无侧栏 Layout） */
export const INTEGRATED_CONTROL_SCREEN_PREFIX = '/integrated-control'

/** @deprecated 使用 INTEGRATED_CONTROL_SCREEN_PREFIX 下具体路径 */
export const MAIN_WASH_PATH = '/integrated-control/main-wash'
export const FILTER_PRESS_PATH = '/integrated-control/filter-press'
export const SMART_BUNKER_PATH = '/integrated-control/smart-bunker'

/** 合并重复斜杠，避免菜单 index 为 //cockpit */
export function normalizeRoutePath(path: string): string {
  const p = (path ?? '').trim()
  if (!p) return '/'
  const normalized = p.replace(/\/+/g, '/')
  if (normalized.length > 1 && normalized.endsWith('/')) {
    return normalized.slice(0, -1)
  }
  return normalized
}

export function isCockpitPath(path: string): boolean {
  const p = normalizeRoutePath(path)
  if (!p) return false
  return p === COCKPIT_PATH_PREFIX || p.startsWith(`${COCKPIT_PATH_PREFIX}/`)
}

export function isIntegratedControlScreenPath(path: string): boolean {
  const p = normalizeRoutePath(path)
  if (!p) return false
  return (
    p === INTEGRATED_CONTROL_SCREEN_PREFIX ||
    p.startsWith(`${INTEGRATED_CONTROL_SCREEN_PREFIX}/`)
  )
}

/** @deprecated 使用 isIntegratedControlScreenPath */
export function isMainWashPath(path: string): boolean {
  return isIntegratedControlScreenPath(path)
}

/** 独立大屏路由（座舱、集控等），不走 Layout */
export function isExternalScreenPath(path: string): boolean {
  return isCockpitPath(path) || isIntegratedControlScreenPath(path)
}

/** 在新标签页打开座舱（配合菜单 WebPath=/cockpit） */
export function openCockpitInNewTab(path: string = COCKPIT_PATH_PREFIX) {
  const target = normalizeRoutePath(path.startsWith('/') ? path : `/${path}`)
  const { href } = router.resolve(target)
  const url = href.startsWith('http')
    ? href
    : `${window.location.origin}${window.location.pathname}${window.location.search}${href}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

/** 在新标签页打开独立大屏（配合菜单 WebPath=/integrated-control/main-wash） */
export function openExternalScreenInNewTab(path: string) {
  openCockpitInNewTab(path)
}
