import type { AppCustomRouteRecordRaw } from '@/types/router'
import { parseMaybeJsonString } from '@/utils/apiEnvelope'

/** 与 config_jur 表一致的标准按钮 Id */
export const JUR = {
  VIEW: 0,
  ADD: 1,
  EDIT: 2,
  DELETE: 3,
  DETAIL: 4,
  PRINT: 5,
  APPROVE: 6,
  CONFIRM: 7,
  APPLY: 8,
  JURISDICTION: 9,
  SAVE: 10,
  FILE: 11,
  DOWNLOAD: 12
} as const

/** 脚本示例 Id；现场以 config_menu 中 Url=Defect 的 Id 为准（如 105200） */
export const DEFECT_MENU_ID = 105200

export type MenuJurRow = { MenuId?: number; menuId?: number; JurIds?: string; jurIds?: string }

/** 登录 / 退出后递增，路由守卫据此强制重新拉取按钮权限 */
let jurKeysSyncGeneration = 0

export function bumpJurKeysSyncGeneration() {
  jurKeysSyncGeneration += 1
}

export function getJurKeysSyncGeneration() {
  return jurKeysSyncGeneration
}

export function extractJursFromMenuPayload(payload: unknown): MenuJurRow[] | string[] {
  if (payload == null) return []
  const root =
    typeof payload === 'string' ? parseMaybeJsonString(payload) : payload
  if (!root || typeof root !== 'object') return []
  const obj = root as Record<string, unknown>
  const jurs = obj.Jurs ?? obj.jurs
  if (!Array.isArray(jurs)) return []
  return jurs as MenuJurRow[] | string[]
}

export function buildJurKeys(jurs: MenuJurRow[] | string[] | undefined | null): string[] {
  if (!jurs?.length) return []
  if (typeof jurs[0] === 'string') {
    return (jurs as string[]).map((k) => String(k).trim()).filter(Boolean)
  }
  return (jurs as MenuJurRow[]).flatMap((row) => {
    const menuId = row.MenuId ?? row.menuId
    const jurIds = row.JurIds ?? row.jurIds ?? ''
    if (menuId == null) return []
    return String(jurIds)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((id) => `${menuId}-${id}`)
  })
}

export function parseMenuAndJurPayload(res: { data?: unknown } | null | undefined) {
  const payload = parseMaybeJsonString(res?.data)
  const root =
    payload && typeof payload === 'object' && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {}
  const menus = (root.Menus ?? root.menus) as AppCustomRouteRecordRaw[] | undefined
  const jurKeys = buildJurKeys(extractJursFromMenuPayload(payload))
  return { menus, jurKeys }
}

function isAdminUser(userInfo: unknown): boolean {
  if (!userInfo || typeof userInfo !== 'object') return false
  const root = userInfo as Record<string, unknown>
  const nested = (root.userInfo ?? root) as Record<string, unknown>
  const account = nested.accountName ?? nested.AccountName
  const userName = nested.userName ?? nested.UserName
  return account === 'admin' || userName === 'admin'
}

function readMenuNodeId(node: AppCustomRouteRecordRaw): number | undefined {
  const raw = (node as AppCustomRouteRecordRaw & { Id?: number }).id ?? (node as { Id?: number }).Id
  if (raw == null) return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

function findMenuIdInTree(
  nodes: AppCustomRouteRecordRaw[] | undefined,
  match: (component: string, path: string) => boolean
): number | undefined {
  if (!nodes?.length) return undefined
  for (const node of nodes) {
    const comp = String(node.component ?? '')
      .replace(/^#+/g, '')
      .toLowerCase()
    const path = String(node.path ?? '').toLowerCase()
    if (match(comp, path)) {
      const id = readMenuNodeId(node)
      if (id != null) return id
    }
    const childId = findMenuIdInTree(node.children as AppCustomRouteRecordRaw[] | undefined, match)
    if (childId != null) return childId
  }
  return undefined
}

/** 从当前用户菜单树解析缺陷管理 MenuId（兼容现场 Id 非 1130） */
export function resolveDefectMenuId(
  roleRouters?: AppCustomRouteRecordRaw[] | string[]
): number {
  if (!roleRouters?.length || typeof roleRouters[0] === 'string') {
    return DEFECT_MENU_ID
  }
  return (
    findMenuIdInTree(roleRouters as AppCustomRouteRecordRaw[], (comp, path) => {
      if (comp.endsWith('/defect') || comp.endsWith('defect')) return true
      if (comp.includes('electromechanical/defect')) return true
      return path.includes('defect')
    }) ?? DEFECT_MENU_ID
  )
}

export function hasMenuJur(
  jurKeys: string[] | undefined | null,
  menuId: number,
  jurId: number,
  userInfo?: unknown
): boolean {
  if (isAdminUser(userInfo)) return true
  return (jurKeys ?? []).includes(`${menuId}-${jurId}`)
}

/** 脚本示例 Id；现场以 config_menu 中 Url=Maintenance 的 Id 为准 */
export const MAINTENANCE_MENU_ID = 1132

function hasModuleMenuJur(
  jurKeys: string[] | undefined | null,
  jurId: number,
  defaultMenuId: number,
  resolveMenuId: (roleRouters?: AppCustomRouteRecordRaw[] | string[]) => number,
  roleRouters?: AppCustomRouteRecordRaw[] | string[],
  userInfo?: unknown
): boolean {
  if (isAdminUser(userInfo)) return true
  const keys = jurKeys ?? []
  const suffix = `-${jurId}`
  const menuIds = new Set<number>([defaultMenuId, resolveMenuId(roleRouters)])
  for (const menuId of menuIds) {
    if (keys.includes(`${menuId}${suffix}`)) return true
  }
  return keys.some((k) => {
    if (!k.endsWith(suffix)) return false
    const menuId = Number(k.slice(0, -suffix.length))
    return menuIds.has(menuId)
  })
}

/** 从当前用户菜单树解析设备维护 MenuId */
export function resolveMaintenanceMenuId(
  roleRouters?: AppCustomRouteRecordRaw[] | string[]
): number {
  if (!roleRouters?.length || typeof roleRouters[0] === 'string') {
    return MAINTENANCE_MENU_ID
  }
  return (
    findMenuIdInTree(roleRouters as AppCustomRouteRecordRaw[], (comp, path) => {
      if (comp.endsWith('/maintenance') || comp.endsWith('maintenance')) return true
      if (comp.includes('electromechanical/maintenance')) return true
      return path.includes('maintenance')
    }) ?? MAINTENANCE_MENU_ID
  )
}

export function hasMaintenanceMenuJur(
  jurKeys: string[] | undefined | null,
  jurId: number,
  roleRouters?: AppCustomRouteRecordRaw[] | string[],
  userInfo?: unknown
): boolean {
  return hasModuleMenuJur(
    jurKeys,
    jurId,
    MAINTENANCE_MENU_ID,
    resolveMaintenanceMenuId,
    roleRouters,
    userInfo
  )
}

/** 缺陷页按钮权限：按菜单树 Id + 默认 Id 双路匹配 */
export function hasDefectMenuJur(
  jurKeys: string[] | undefined | null,
  jurId: number,
  roleRouters?: AppCustomRouteRecordRaw[] | string[],
  userInfo?: unknown
): boolean {
  return hasModuleMenuJur(
    jurKeys,
    jurId,
    DEFECT_MENU_ID,
    resolveDefectMenuId,
    roleRouters,
    userInfo
  )
}
