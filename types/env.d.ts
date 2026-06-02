/// <reference types="vite/client" />

/**
 * 定义了Vue组件的模块解析规则。
 * 当导入以'.vue'结尾的文件时，TS将识别它为一个Vue组件。
 */
declare module '*.vue' {
  import { DefineComponent } from 'vue'
  // 禁止使用any类型，但此处例外，因为Vue的组件定义可能非常复杂，难以静态类型检查。
  const component: DefineComponent<{}, {}, any>
  export default component
}

/**
 * 定义了Vite的环境变量接口。
 * 这些变量在打包时会被静态替换，并可以通过import.meta.env访问。
 */
interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
  readonly VITE_API_BASE_PATH: string
  /** SRS HTTP API 端口（与业务接口 VITE_API_BASE_PATH 无关） */
  readonly VITE_SRS_API_PORT?: string
  /** 可选：覆盖 WHEP 请求所用主机（与业务接口无关） */
  readonly VITE_SRS_API_HOST?: string
  readonly VITE_BASE_PATH: string
  readonly VITE_DROP_DEBUGGER: string
  readonly VITE_DROP_CONSOLE: string
  readonly VITE_SOURCEMAP: string
  readonly VITE_OUT_DIR: string
}

/**
 * 扩展了ImportMeta接口，添加了对import.meta.env的访问。
 * import.meta.env提供了在客户端和服务器上共享的环境变量。
 */
declare global {
  interface ImportMeta {
    readonly env: ImportMetaEnv
  }
}