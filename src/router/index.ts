import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import type { App } from 'vue'
import { Layout, getParentLayout } from '@/utils/routerHelper'
import { useI18n } from '@/hooks/web/useI18n'

const { t } = useI18n()

export const constantRouterMap: AppRouteRecordRaw[] = [
  {
    path: '/',
    component: Layout,
    redirect: '/dashboard/workplace',
    name: 'Root',
    meta: {
      hidden: true
    }
  },
  {
    path: '/redirect',
    component: Layout,
    name: 'RedirectLayout',
    children: [
      {
        path: '/redirect/:path(.*)',
        name: 'Redirect',
        component: () => import('@/views/Redirect/Redirect.vue'),
        meta: {}
      }
    ],
    meta: {
      hidden: true,
      noTagsView: true
    }
  },
  {
    path: '/login',
    component: () => import('@/views/Login/Login.vue'),
    name: 'Login',
    meta: {
      hidden: true,
      title: t('router.login'),
      noTagsView: true
    }
  },
  {
    path: '/404',
    component: () => import('@/views/Error/404.vue'),
    name: 'NoFind',
    meta: {
      hidden: true,
      title: '404',
      noTagsView: true
    }
  },
  {
    path: '/cockpit',
    name: 'CockpitHome',
    component: () => import('@/views/Cockpit/index.vue'),
    meta: {
      hidden: true,
      title: '管理座舱',
      noTagsView: true
    }
  },
  {
    path: '/cockpit/board/:code',
    name: 'CockpitBoard',
    component: () => import('@/views/Cockpit/board/index.vue'),
    meta: {
      hidden: true,
      title: '管理座舱看板',
      noTagsView: true
    }
  },
  {
    path: '/integrated-control/main-wash',
    name: 'IntegratedControlMainWash',
    component: () => import('@/views/integrated-control/main-wash/index.vue'),
    meta: {
      hidden: true,
      title: '主洗系统',
      noTagsView: true
    }
  },
  {
    path: '/integrated-control/filter-press',
    name: 'IntegratedControlFilterPress',
    component: () => import('@/views/integrated-control/filter-press/index.vue'),
    meta: {
      hidden: true,
      title: '末煤系统',
      noTagsView: true
    }
  },
  {
    path: '/integrated-control/smart-bunker',
    name: 'IntegratedControlSmartBunker',
    component: () => import('@/views/integrated-control/smart-bunker/index.vue'),
    meta: {
      hidden: true,
      title: '原煤筛分系统',
      noTagsView: true
    }
  },
  /** 停送电审批页：挂在 constantRouterMap，跳转前需校验菜单权限 */
  {
    path: '/electrician',
    component: Layout,
    name: 'ElectricianLayout',
    meta: { hidden: true, noTagsView: true },
    children: [
      {
        path: 'integrated-control-approval',
        name: 'ElectricianIntegratedControlApproval',
        component: () => import('@/views/electrician/integrated-control-approval/index.vue'),
        meta: { hidden: true, title: '集控审批', noTagsView: true }
      },
      {
        path: 'electrician-approval',
        name: 'ElectricianApproval',
        component: () => import('@/views/electrician/electrician-approval/index.vue'),
        meta: { hidden: true, title: '电工审批', noTagsView: true }
      }
    ]
  }
]

export const asyncRouterMap: AppRouteRecordRaw[] = []

const router = createRouter({
  history: createWebHashHistory(),
  strict: true,
  routes: constantRouterMap as RouteRecordRaw[],
  scrollBehavior: () => ({ left: 0, top: 0 })
})

export const resetRouter = (): void => {
  const resetWhiteNameList = ['Redirect', 'Login', 'NoFind', 'Root', 'Dashboard', 'Analysis', 'Workplace']
  router.getRoutes().forEach((route) => {
    const { name } = route
    if (name && !resetWhiteNameList.includes(name as string)) {
      router.hasRoute(name) && router.removeRoute(name)
    }
  })
}

export const setupRouter = (app: App<Element>) => {
  app.use(router)
}

export default router
