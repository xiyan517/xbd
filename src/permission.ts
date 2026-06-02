import router from './router'
import { useAppStoreWithOut } from '@/store/modules/app'
import type { RouteRecordRaw } from 'vue-router'
import { useTitle } from '@/hooks/web/useTitle'
import { useNProgress } from '@/hooks/web/useNProgress'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { usePageLoading } from '@/hooks/web/usePageLoading'
import { NO_REDIRECT_WHITE_LIST } from '@/constants'
import { useUserStoreWithOut } from '@/store/modules/user'
import { GetMenuAndJurList } from '@/api/user.js'
import { bumpJurKeysSyncGeneration, getJurKeysSyncGeneration, parseMenuAndJurPayload } from '@/utils/menuJur'
import { pickRouteTitleText } from '@/utils/routeTitle'
import { resolvePostLoginPath } from '@/utils/routerHelper'
import { isExternalScreenPath, normalizeRoutePath } from '@/utils/cockpit'
import { canAccessTodoRoute, isGuardedTodoConstantPath } from '@/utils/todoRouteAccess'
import { ElMessage } from 'element-plus'

const { start, done } = useNProgress()

const { loadStart, loadDone } = usePageLoading()

/** 每次页面加载 / 重新登录后从服务端同步按钮权限 */
let jurKeysSyncedGeneration = -1

router.beforeEach(async (to, from, next) => {
  start()
  loadStart()
  // console.log('路由拦截', to, from, next)
  const permissionStore = usePermissionStoreWithOut()
  const appStore = useAppStoreWithOut()
  const userStore = useUserStoreWithOut()
  const isAuthenticated = !!(userStore.getToken && userStore.getUserInfo)
  if (isAuthenticated) {
    if (to.path === '/login') {
      next({ path: '/' })
      return
    }

    const normPath = normalizeRoutePath(to.path)
    if (normPath !== to.path) {
      next({ path: normPath, query: to.query, hash: to.hash, replace: true })
      return
    }

    const ensureDynamicRoutes = async () => {
      if (jurKeysSyncedGeneration !== getJurKeysSyncGeneration()) {
        try {
          const res = await GetMenuAndJurList()
          if (res.code === 200) {
            const { jurKeys } = parseMenuAndJurPayload(res)
            userStore.setJurKeys(jurKeys)
            jurKeysSyncedGeneration = getJurKeysSyncGeneration()
          }
        } catch {
          /* 权限按钮加载失败时不阻断路由 */
        }
      }
      if (permissionStore.getIsAddRouters) return
      const roleRouters = userStore.getRoleRouters || []
      if (appStore.getDynamicRouter) {
        appStore.serverDynamicRouter
          ? await permissionStore.generateRoutes('server', roleRouters as AppCustomRouteRecordRaw[])
          : await permissionStore.generateRoutes('frontEnd', roleRouters as string[])
      } else {
        await permissionStore.generateRoutes('static')
      }
      permissionStore.getAddRouters.forEach((route) => {
        router.addRoute(route as unknown as RouteRecordRaw)
      })
      permissionStore.setIsAddRouters(true)
    }

    const wasRoutesReady = permissionStore.getIsAddRouters
    await ensureDynamicRoutes()

    if (isGuardedTodoConstantPath(normPath)) {
      const allowed = canAccessTodoRoute(
        normPath,
        permissionStore.getAddRouters,
        userStore.getRoleRouters as AppCustomRouteRecordRaw[] | undefined,
        userStore.getUserInfo
      )
      if (!allowed) {
        ElMessage.warning('您没有访问该页面的权限')
        next({ path: '/404', replace: true })
        return
      }
    }

    // 独立大屏在 constantRouterMap；勿 replace 重导航，否则会反复 beforeEach 导致进度条卡住
    if (isExternalScreenPath(to.path)) {
      next()
      return
    }

    if (wasRoutesReady) {
      next()
      return
    }

    const redirectPath = from.query.redirect || to.path
    const redirect = decodeURIComponent(redirectPath as string)
    const targetPath = resolvePostLoginPath(permissionStore.getAddRouters, redirect)
    const nextData = to.path === targetPath ? { ...to, replace: true } : { path: targetPath }
    next(nextData)
  } else {
    if (NO_REDIRECT_WHITE_LIST.indexOf(to.path) !== -1) {
      next()
    } else {
      console.log('未登录', to.path)
      next(`/login?redirect=${to.path}`) // 否则全部重定向到登录页
    }
  }
})

const finishRouteTransition = () => {
  done()
  loadDone()
}

router.afterEach((to) => {
  const docTitle = pickRouteTitleText(
    to.meta,
    typeof to.name === 'string' ? to.name : '',
    to.path
  )
  useTitle(docTitle || undefined)
  finishRouteTransition()
})

router.onError(() => {
  finishRouteTransition()
})
