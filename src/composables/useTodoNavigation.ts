import type { AppCustomRouteRecordRaw } from '@/types/router'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
import { usePermissionStore } from '@/store/modules/permission'
import { useUserStore } from '@/store/modules/user'
import { canAccessTodoRoute, normalizeTodoRoutePath } from '@/utils/todoRouteAccess'

function splitTodoPath(path: string) {
  const raw = path.trim()
  const qIndex = raw.indexOf('?')
  const pathname = qIndex >= 0 ? raw.slice(0, qIndex) : raw
  return {
    pathname,
    full: raw.startsWith('/') ? raw : `/${raw}`
  }
}

export function useTodoNavigation() {
  const router = useRouter()
  const permissionStore = usePermissionStore()
  const userStore = useUserStore()

  function canGo(path?: string) {
    if (!path?.trim()) return false
    const { pathname } = splitTodoPath(path)
    return canAccessTodoRoute(
      normalizeTodoRoutePath(pathname),
      permissionStore.getAddRouters,
      userStore.getRoleRouters as AppCustomRouteRecordRaw[] | undefined,
      userStore.getUserInfo
    )
  }

  function goTodoRoute(path?: string) {
    if (!path?.trim()) return
    const { pathname, full } = splitTodoPath(path)
    if (!canGo(pathname)) {
      ElMessage.warning('您没有访问该页面的权限')
      return
    }
    router.push(full)
  }

  function filterTodoRows<T extends { route?: string }>(rows: T[]): T[] {
    return rows.filter((row) => !row.route || canGo(row.route))
  }

  return { canGo, goTodoRoute, filterTodoRows }
}
