import type { CSSProperties } from 'vue'
import { RawAxiosRequestHeaders } from 'axios'
/**
 * 定义一个全局的命名空间，其中包含各种自定义类型和接口。
 */
declare global {
  /**
   * 定义一个通用的函数类型，它可以接受任意数量的参数并返回任意类型。
   */
  declare interface Fn<T = any> {
    (...arg: T[]): T
  }

  /**
   * 定义一个类型，表示值可能为null或指定类型T。
   */
  declare type Nullable<T> = T | null

  /**
   * 定义一个类型，表示元素的引用可能为null或指定的HTML元素类型。
   */
  declare type ElRef<T extends HTMLElement = HTMLDivElement> = Nullable<T>

  /**
   * 定义一个记录类型的通用接口，其中键可以是任何字符串，值为指定的类型T。
   */
  declare type Recordable<T = any, K = string> = Record<K extends null | undefined ? string : K, T>

  /**
   * 从对象的类型中移除只读属性。
   */
  declare type RemoveReadonly<T> = {
    -readonly [P in keyof T]: T[P]
  }

  /**
   * 定义一个组件引用的类型，它是组件实例的类型。
   */
  declare type ComponentRef<T> = InstanceType<T>

  /**
   * 定义支持的语言类型。
   */
  declare type LocaleType = 'zh-CN' | 'en'

  /**
   * 定义一个定时器的句柄类型。
   */
  declare type TimeoutHandle = ReturnType<typeof setTimeout>
  declare type IntervalHandle = ReturnType<typeof setInterval>

  /**
   * 定义ElementPlus组件库信息提示类型的枚举。
   */
  declare type ElementPlusInfoType = 'success' | 'info' | 'warning' | 'danger'

  /**
   * 定义布局类型的枚举。
   */
  declare type LayoutType = 'classic' | 'topLeft' | 'top' | 'cutMenu'

  /**
   * 定义Axios请求支持的Content-Type类型。
   */
  declare type AxiosContentType =
    | 'application/json'
    | 'application/x-www-form-urlencoded'
    | 'multipart/form-data'
    | 'text/plain'

  /**
   * 定义Axios支持的HTTP方法类型。
   */
  declare type AxiosMethod = 'get' | 'post' | 'delete' | 'put'

  /**
   * 定义Axios支持的响应类型。
   */
  declare type AxiosResponseType = 'arraybuffer' | 'blob' | 'document' | 'json' | 'text' | 'stream'

  /**
   * 定义一个Axios配置接口，包含请求的参数、数据、URL、方法、头信息和响应类型等。
   */
  declare interface AxiosConfig {
    params?: any
    data?: any
    url?: string
    method?: AxiosMethod
    headers?: RawAxiosRequestHeaders
    responseType?: AxiosResponseType
  }

  /**
   * 定义一个通用的响应接口，包含一个状态码和数据字段。
   */
  declare interface IResponse<T = any> {
    code: number
    data: T extends any ? T : T & any
    msg?: string
  }

  /**
   * 定义主题类型的接口，包含各种颜色配置，用于自定义UI主题。
   */
  declare interface ThemeTypes {
    elColorPrimary?: string
    leftMenuBorderColor?: string
    leftMenuBgColor?: string
    leftMenuBgLightColor?: string
    leftMenuBgActiveColor?: string
    leftMenuCollapseBgActiveColor?: string
    leftMenuTextColor?: string
    leftMenuTextActiveColor?: string
    logoTitleTextColor?: string
    logoBorderColor?: string
    topHeaderBgColor?: string
    topHeaderTextColor?: string
    topHeaderHoverColor?: string
    topToolBorderColor?: string
  }
}
