import type { RouteRecordRaw } from 'vue-router'
import { defineComponent } from 'vue'

/**
 * 定义了路由元数据的接口，这些元数据用于路由的配置和显示。
 * 元数据可以控制路由在侧边栏、面包屑导航中的显示，以及是否被缓存等行为。
 */
declare module 'vue-router' {
  interface RouteMeta extends Record<string | number | symbol, unknown> {
    /**
     * 是否在侧边栏中隐藏该路由。
     */
    hidden?: boolean
    /**
     * 是否始终显示该路由，即使其下有子路由。
     */
    alwaysShow?: boolean
    /**
     * 该路由在侧边栏和面包屑中的显示名称。
     */
    title?: string
    /**
     * 该路由在侧边栏中的图标名称。
     */
    icon?: string
    /**
     * 是否不被 <keep-alive> 缓存。
     */
    noCache?: boolean
    /**
     * 是否不在面包屑导航中显示该路由。
     */
    breadcrumb?: boolean
    /**
     * 是否将该路由的链接钉在标签页上。
     */
    affix?: boolean
    /**
     * 高亮显示的路由路径，用于侧边栏或标签页。
     */
    activeMenu?: string
    /**
     * 是否不在标签页中显示该路由。
     */
    noTagsView?: boolean
    /**
     * 是否跟随授权，用于控制路由的访问权限。
     */
    followAuth?: string
    /**
     * 是否允许路由跳转，即使其被隐藏。
     */
    canTo?: boolean
    /**
     * 该路由所需的权限列表。
     */
    permission?: string[]
  }
}


/**
 * 定义了一个组件的类型，它可以是Vue组件或异步加载的组件。
 */
type Component<T = any> =
  | ReturnType<typeof defineComponent>
  | (() => Promise<typeof import('*.vue')>)
  | (() => Promise<T>)

/**
 * 定义了应用中的路由记录的原始类型。
 * 这包括路由的基本配置，如路径、组件和元数据。
 */
declare global {
  declare interface AppRouteRecordRaw extends Omit<RouteRecordRaw, 'meta'> {
    /**
     * 路由的唯一标识符。
     */
    name: string
    /**
     * 路由的元数据，用于控制显示和行为。
     */
    meta: RouteMeta
    /**
     * 路由对应的组件，可以是Vue组件或组件路径。
     */
    component?: Component | string
    /**
     * 路由的子路由列表。
     */
    children?: AppRouteRecordRaw[]
    /**
     * 路由的自定义属性。
     */
    props?: Recordable
    /**
     * 路由的完整路径。
     */
    fullPath?: string
  }

  /**
   * 定义了应用中的自定义路由记录的原始类型。
   * 这主要用于外部定义的路由配置，可能包含不同的结构和要求。
   */
  declare interface AppCustomRouteRecordRaw extends Omit<RouteRecordRaw, 'meta'> {
    /**
     * 路由的唯一标识符。
     */
    name: string
    /**
     * 路由的元数据，用于控制显示和行为。
     */
    meta: RouteMeta
    /**
     * 路由对应的组件路径。
     */
    component: string
    /**
     * 路由的路径。
     */
    path: string
    /**
     * 路由的重定向目标。
     */
    redirect: string
    /**
     * 路由的子路由列表。
     */
    children?: AppCustomRouteRecordRaw[]
  }
}