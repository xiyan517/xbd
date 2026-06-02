import type { AppCustomRouteRecordRaw, AppRouteRecordRaw } from '@/types/router'

/** 待办跳转 path（小写）→ 角色菜单 component / Url 可匹配片段 */
const TODO_PATH_MENU_HINTS: Record<string, string[]> = {
  '/electrician/integrated-control-approval': ['integrated-control-approval'],
  '/electrician/electrician-approval': ['electrician-approval'],
  '/electromechanical/defect': ['electromechanical/defect'],
  '/safe/danger': ['safe/danger', '/danger'],
  '/electromechanical/equipmentinspection': ['electromechanical/equipmentinspection'],
  '/electromechanical/maintenance': ['electromechanical/maintenance'],
  '/safe/alarm': ['safe/alarm', '/alarm']
}

export function normalizeTodoRoutePath(path: string): string {
  if (!path?.trim()) return '/'
  const p = path.startsWith('/') ? path : `/${path}`
  return p.replace(/\/+/g, '/').replace(/\/$/, '').toLowerCase() || '/'
}

function pathExistsInRouteTree(
  routes: AppRouteRecordRaw[],
  target: string,
  parentPath = ''
): boolean {
  const norm = target.replace(/\/+/g, '/').replace(/\/$/, '') || '/'
  for (const route of routes) {
    if (route.name === '404Page' || String(route.path ?? '').includes('(.*)')) continue
    const seg = (route.path ?? '').trim()
    let full = parentPath
    if (seg) {
      full = seg.startsWith('/')
        ? seg.replace(/\/+/g, '/')
        : `${parentPath}/${seg}`.replace(/\/+/g, '/')
    }
    full = (full || '/').replace(/\/+/g, '/').replace(/\/$/, '') || '/'
    if (full.toLowerCase() === norm.toLowerCase()) return true
    if (route.children?.length && pathExistsInRouteTree(route.children, target, full)) {
      return true
    }
  }
  return false
}

function isAdminUser(userInfo: unknown): boolean {
  if (!userInfo || typeof userInfo !== 'object') return false
  const root = userInfo as Record<string, unknown>
  const nested = (root.userInfo ?? root) as Record<string, unknown>
  const account = nested.accountName ?? nested.AccountName
  const userName = nested.userName ?? nested.UserName
  return account === 'admin' || userName === 'admin'
}

function walkRoleMenus(
  nodes: AppCustomRouteRecordRaw[] | undefined,
  parentPath: string,
  acc: { paths: Set<string>; components: Set<string> }
) {
  if (!nodes?.length) return
  for (const node of nodes) {
    const seg = (node.path ?? '').trim()
    let full = parentPath
    if (seg) {
      full = seg.startsWith('/')
        ? seg.replace(/\/+/g, '/')
        : `${parentPath}/${seg}`.replace(/\/+/g, '/')
    }
    full = (full || '/').replace(/\/+/g, '/').replace(/\/$/, '') || '/'
    acc.paths.add(full.toLowerCase())

    const comp = node.component
    if (typeof comp === 'string' && comp.trim()) {
      acc.components.add(
        comp
          .replace(/^#+/g, '')
          .replace(/^\/+/g, '')
          .toLowerCase()
      )
    }

    walkRoleMenus(node.children, full, acc)
  }
}

function matchesMenuHints(normPath: string, components: Set<string>, paths: Set<string>): boolean {
  const hints = TODO_PATH_MENU_HINTS[normPath] ?? []
  for (const hint of hints) {
    const h = hint.toLowerCase()
    if ([...components].some((c) => c === h || c.endsWith(h) || c.includes(h))) return true
    if ([...paths].some((p) => p === h || p.endsWith(h) || p.includes(h))) return true
  }

  const lastSeg = normPath.split('/').filter(Boolean).pop() ?? ''
  if (lastSeg) {
    if ([...paths].some((p) => p.endsWith(`/${lastSeg}`) || p === `/${lastSeg}`)) return true
    if ([...components].some((c) => c.endsWith(`/${lastSeg}`) || c.endsWith(lastSeg))) return true
  }
  return false
}

/** 是否可跳转待办/消息关联页面（与动态菜单 + 停送电 hidden 路由一致） */
export function canAccessTodoRoute(
  targetPath: string | undefined,
  addRouters: AppRouteRecordRaw[],
  roleRouters?: AppCustomRouteRecordRaw[] | string[],
  userInfo?: unknown
): boolean {
  if (!targetPath?.trim()) return false
  if (isAdminUser(userInfo)) return true

  const norm = normalizeTodoRoutePath(targetPath)

  if (pathExistsInRouteTree(addRouters, norm)) return true

  if (!roleRouters?.length || typeof roleRouters[0] === 'string') return false

  const acc = { paths: new Set<string>(), components: new Set<string>() }
  walkRoleMenus(roleRouters as AppCustomRouteRecordRaw[], '', acc)

  if (acc.paths.has(norm)) return true
  return matchesMenuHints(norm, acc.components, acc.paths)
}

export function isGuardedTodoConstantPath(path: string): boolean {
  const norm = normalizeTodoRoutePath(path)
  return norm.startsWith('/electrician/')
}
