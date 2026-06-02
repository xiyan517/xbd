import { createRouter, createWebHashHistory } from 'vue-router'
import type {
  Router,
  RouteLocationNormalized,
  RouteMeta,
  RouteRecordNormalized,
  RouteRecordRaw
} from 'vue-router'
import { isUrl } from '@/utils/is'
import { isExternalScreenPath, normalizeRoutePath } from '@/utils/cockpit'
import { omit, cloneDeep } from 'lodash-es'
import { PLACEHOLDER_MENU_TITLE, titleFromPathSegment } from '@/utils/routeTitle'

const modules = import.meta.glob('../views/**/*.{vue,tsx}')

/** 后端 Url 大小写与磁盘不一致时，精确 glob 键对不上 → 白屏；按 views 相对路径（全小写）索引一次 */
let viewRelPathToGlobKey: Map<string, string> | null = null
const buildViewPathIndex = (): Map<string, string> => {
  const map = new Map<string, string>()
  for (const key of Object.keys(modules)) {
    const k = key.replace(/\\/g, '/')
    const m1 = k.match(/^\.\.\/views\/(.+)\/index\.(vue|tsx)$/i)
    if (m1) {
      const low = m1[1].toLowerCase()
      if (!map.has(low)) map.set(low, key)
      continue
    }
    const m2 = k.match(/^\.\.\/views\/(.+)\.(vue|tsx)$/i)
    if (m2 && !m2[1].includes('/')) {
      const low = m2[1].toLowerCase()
      if (!map.has(low)) map.set(low, key)
    }
  }
  return map
}
const resolveModuleByViewPathIgnoreCase = (base: string) => {
  if (!base) return undefined
  if (!viewRelPathToGlobKey) viewRelPathToGlobKey = buildViewPathIndex()
  const hit = viewRelPathToGlobKey.get(base.replace(/\\/g, '/').toLowerCase())
  return hit ? modules[hit] : undefined
}

const normalizeServerComponentPath = (component: string): string => {
  return component
    .trim()
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .join('/')
    .replace(/^\/+/, '')
    .replace(/^views\//, '')
    .replace(/^src\/views\//, '')
    .replace(/\.(vue|tsx)$/, '')
    .replace(/\/index$/, '')
    .replace(/\/+/g, '/')
    .replace(/^\//, '')
    .replace(/\/+$/g, '')
}

/** 后端 menu.component 已由祖先 Url 拼接，直接映射 views 相对路径 */
const viewModuleCandidates = (base: string): string[] => [
  `../views/${base}/index.vue`,
  `../views/${base}.vue`,
  `../views/${base}/index.tsx`,
  `../views/${base}.tsx`,
  `../${base}.tsx`
]

/** 停送电菜单 Url 为 high-voltage/*，实际页面在 views/electrician/* */
const SERVER_COMPONENT_ALIASES: Record<string, string> = {
  'high-voltage/integrated-control-approval': 'electrician/integrated-control-approval',
  'high-voltage/electrician-approval': 'electrician/electrician-approval',
  'high-voltage/outage-application': 'electrician/electrician-apply',
  'high-voltage/energize-application': 'electrician/electrician-apply',
  'production/high-voltage/integrated-control-approval': 'electrician/integrated-control-approval',
  'production/high-voltage/electrician-approval': 'electrician/electrician-approval',
  'production/high-voltage/outage-application': 'electrician/electrician-apply',
  'production/high-voltage/energize-application': 'electrician/electrician-apply'
}

const resolveServerComponent = (component: string) => {
  const normalized =
    SERVER_COMPONENT_ALIASES[normalizeServerComponentPath(component)] ??
    normalizeServerComponentPath(component)
  if (!normalized) return undefined

  for (const key of viewModuleCandidates(normalized)) {
    if (modules[key]) return modules[key]
  }
  return resolveModuleByViewPathIgnoreCase(normalized) ?? undefined
}

/* Layout */
export const Layout = () => import('@/layout/Layout.vue')

/** 与后端菜单 ## 对应：中间层必须包含 router-view，否则子路由无挂载点（白屏、无 Console 报错） */
export const getParentLayout = () => {
  return () => import('@/layout/ParentView.vue')
}

export const getRawRoute = (route: RouteLocationNormalized): RouteLocationNormalized => {
  if (!route) return route
  const { matched, ...opt } = route
  return {
    ...opt,
    matched: (matched
      ? matched.map((item) => ({
        meta: item.meta,
        name: item.name,
        path: item.path
      }))
      : undefined) as RouteRecordNormalized[]
  }
}

// 前端控制路由生成
export const generateRoutesByFrontEnd = (
  routes: AppRouteRecordRaw[],
  keys: string[],
  basePath = '/'
): AppRouteRecordRaw[] => {
  const res: AppRouteRecordRaw[] = []

  for (const route of routes) {
    const meta = route.meta ?? {}
    // skip some route
    if (meta.hidden && !meta.canTo) {
      continue
    }

    let data: Nullable<AppRouteRecordRaw> = null

    let onlyOneChild: Nullable<string> = null
    if (route.children && route.children.length === 1 && !meta.alwaysShow) {
      onlyOneChild = (
        isUrl(route.children[0].path)
          ? route.children[0].path
          : pathResolve(pathResolve(basePath, route.path), route.children[0].path)
      ) as string
    }

    // 开发者可以根据实际情况进行扩展
    for (const item of keys) {
      // 通过路径去匹配
      if (isUrl(item) && (onlyOneChild === item || route.path === item)) {
        data = Object.assign({}, route)
      } else {
        const routePath = (onlyOneChild ?? pathResolve(basePath, route.path)).trim()
        if (routePath === item || meta.followRoute === item) {
          data = Object.assign({}, route)
        }
      }
    }

    // recursive child routes
    if (route.children && data) {
      data.children = generateRoutesByFrontEnd(
        route.children,
        keys,
        pathResolve(basePath, data.path)
      )
    }
    if (data) {
      res.push(data as AppRouteRecordRaw)
    }
  }
  return res
}

// 后端控制路由生成
export const generateRoutesByServer = (
  routes: AppCustomRouteRecordRaw[],
  atRoot = true
): AppRouteRecordRaw[] => {
  const res: AppRouteRecordRaw[] = []
  // console.log("后端控制路由生成", routes)
  for (const route of routes) {
    const nameStr = typeof route.name === 'string' ? route.name.trim() : ''
    const meta = { ...(route.meta || {}) } as RouteMeta
    if (!meta.title || meta.title === PLACEHOLDER_MENU_TITLE || !String(meta.title).trim()) {
      if (nameStr) meta.title = nameStr
      else {
        const seg = titleFromPathSegment(route.path)
        if (seg) meta.title = seg
      }
    }
    const data: AppRouteRecordRaw = {
      path: route.path,
      name: route.name,
      redirect: route.redirect,
      meta
    }
    const hasChildren = !!(route.children && route.children.length > 0)
    /** 一级叶子已包 Layout 时，禁止再用 route.children 覆盖 data.children（否则子路由丢失 → 白屏） */
    let rootLeafLayoutWrapped = false

    if (route.component) {
      const component = route.component as string
      const comModule = resolveServerComponent(component)
      // console.log("comModule", route)
      // console.log("component", component)
      if (!comModule && !component.includes('#')) {
        console.log(`未找到${route.component}/index.vue文件或${route.component}.tsx文件，请创建`)
      } else {
        // 动态加载路由文件，可根据实际情况进行自定义逻辑
        if (component === '#') {
          data.component = Layout
        } else if (component.includes('##')) {
          data.component = getParentLayout()
        } else if (atRoot && !hasChildren && comModule) {
          // 一级菜单直接挂页面组件时，若不包 Layout，会整页跳出顶栏/侧栏（与 constantRouterMap 注释一致）
          const pathKey =
            String(route.path ?? '')
              .replace(/^#/, '')
              .replace(/^\//, '')
              .replace(/\//g, '-')
              .replace(/[^a-zA-Z0-9_\u4e00-\u9fa5-]+/g, '_')
              .replace(/^_+|_+$/g, '') || 'root'
          const frameName = `Layout__${pathKey}`
          const childName = `View__${pathKey}`
          data.name = frameName
          data.component = Layout
          Reflect.deleteProperty(data, 'redirect')
          data.children = [
            {
              path: '',
              name: childName,
              component: comModule,
              meta: { ...meta }
            }
          ]
          rootLeafLayoutWrapped = true
        } else {
          data.component = comModule
        }
      }
    }
    // recursive child routes
    if (route.children && route.children.length > 0 && !rootLeafLayoutWrapped) {
      data.children = generateRoutesByServer(route.children, false)
    }
    res.push(data as AppRouteRecordRaw)
  }
  // console.log("后端控制路由生成", res)
  return res
}

/** 外链（http(s)://…）不能作为 Vue Router 的 path；侧栏仍用原 path 作 index，由 Menu 里 window.open 打开 */
export const filterRoutesForRouterRegistration = (
  routes: AppRouteRecordRaw[]
): AppRouteRecordRaw[] => {
  return routes
    .filter((r) => !isUrl(r.path) && !isExternalScreenPath(r.path))
    .map((r) => {
      const c = cloneDeep(r)
      if (c.children?.length) {
        c.children = filterRoutesForRouterRegistration(c.children)
      }
      return c
    })
}

const CATCH_ALL_ROUTE_NAME = '404Page'

/** 从动态路由树中取第一个可访问的完整 path（用于菜单里没有 dashboard 时的首页回退） */
export const findFirstNavigablePath = (
  routes: AppRouteRecordRaw[],
  parentPath = ''
): string | undefined => {
  for (const route of routes) {
    if (route.name === CATCH_ALL_ROUTE_NAME || String(route.path ?? '').includes('(.*)')) {
      continue
    }
    const seg = (route.path ?? '').trim()
    let full = parentPath
    if (seg) {
      full = seg.startsWith('/')
        ? seg.replace(/\/+/g, '/')
        : `${parentPath}/${seg}`.replace(/\/+/g, '/')
    }
    full = (full || '/').replace(/\/+/g, '/').replace(/\/$/, '') || '/'

    if (route.children?.length) {
      const layoutLeaf = route.children.find((c) => (c.path ?? '') === '' && c.component)
      if (layoutLeaf) return full
      const nested = findFirstNavigablePath(route.children, full)
      if (nested) return nested
    }

    if (route.component && seg !== '') {
      return full
    }
  }
  return undefined
}

const pathExistsInRouteTree = (
  routes: AppRouteRecordRaw[],
  target: string,
  parentPath = ''
): boolean => {
  const norm = target.replace(/\/+/g, '/').replace(/\/$/, '') || '/'
  for (const route of routes) {
    if (route.name === CATCH_ALL_ROUTE_NAME || String(route.path ?? '').includes('(.*)')) {
      continue
    }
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

/** 登录/刷新后解析首页：优先 redirect，其次 dashboard，否则用菜单第一项 */
export const resolvePostLoginPath = (
  addRouters: AppRouteRecordRaw[],
  preferred?: string
): string => {
  const candidates = [
    preferred?.trim(),
    '/dashboard/workplace',
    '/dashboard/analysis'
  ].filter((p): p is string => !!p && p !== '/404' && p !== '/')
  for (const p of candidates) {
    if (isExternalScreenPath(p)) return normalizeRoutePath(p)
    if (pathExistsInRouteTree(addRouters, p)) return p
  }
  return findFirstNavigablePath(addRouters) || '/login'
}

export const pathResolve = (parentPath: string, path: string) => {
  if (isUrl(path)) return path
  const p = (path ?? '').trim()
  if (!p) return parentPath
  // 后端 WebPath 常为绝对路径（/smart-mgmt、/smart-mgmt/handover）。若子 path 又以 / 开头重复拼接，
  // 会得到 /smart-mgmt/smart-mgmt/handover，侧栏 push 后无匹配路由 → 404。
  if (p.startsWith('/')) {
    return p.replace(/\/+/g, '/')
  }
  const childPath = `/${p}`
  return `${parentPath}${childPath}`.replace(/\/+/g, '/').trim()
}

// 路由降级
export const flatMultiLevelRoutes = (routes: AppRouteRecordRaw[]) => {
  const modules: AppRouteRecordRaw[] = cloneDeep(routes)
  for (let index = 0; index < modules.length; index++) {
    const route = modules[index]
    if (!isMultipleRoute(route)) {
      continue
    }
    promoteRouteLevel(route)
  }
  return modules
}

// 层级是否大于2
const isMultipleRoute = (route: AppRouteRecordRaw) => {
  if (!route || !Reflect.has(route, 'children') || !route.children?.length) {
    return false
  }

  const children = route.children

  let flag = false
  for (let index = 0; index < children.length; index++) {
    const child = children[index]
    if (child.children?.length) {
      flag = true
      break
    }
  }
  return flag
}

// 生成二级路由
const promoteRouteLevel = (route: AppRouteRecordRaw) => {
  let router: Router | null = createRouter({
    routes: [route as RouteRecordRaw],
    history: createWebHashHistory()
  })

  const routes = router.getRoutes()
  addToChildren(routes, route.children || [], route)
  router = null

  route.children = route.children?.map((item) => omit(item, 'children'))
}

// 添加所有子菜单
const addToChildren = (
  routes: RouteRecordNormalized[],
  children: AppRouteRecordRaw[],
  routeModule: AppRouteRecordRaw
) => {
  for (let index = 0; index < children.length; index++) {
    const child = children[index]
    const route = routes.find((item) => item.name === child.name)
    if (!route) {
      continue
    }
    routeModule.children = routeModule.children || []
    if (!routeModule.children.find((item) => item.name === route.name)) {
      routeModule.children?.push(route as unknown as AppRouteRecordRaw)
    }
    if (child.children?.length) {
      addToChildren(routes, child.children, routeModule)
    }
  }
}
