import type { App } from 'vue'
import 'element-plus/dist/index.css'

// 需要全局引入一些组件，如ElScrollbar，不然一些下拉项样式有问题

import {
  ElLoading,
  ElScrollbar,
  ElInput,
  ElForm,
  ElButton,
  ElMessage,
  ElCard,
  ElDialog,
  ElSelect,
  ElSwitch,
  ElIcon,
  ElTabs,
  ElTable,
  ElPagination,
  ElTag,
  ElDivider,
  ElRadio,
  ElRadioGroup,
  ElSlider,
  ElDatePicker,
  ElInputNumber,
  ElUpload
} from 'element-plus'



const plugins = [
  ElLoading,
  ElScrollbar,
  ElInput,
  ElForm,
  ElButton,
  ElMessage,
  ElCard,
  ElDialog,
  ElSelect,
  ElSwitch,
  ElIcon,
  ElTabs,
  ElTable,
  ElPagination,
  ElTag,
  ElDivider,
  ElRadio,
  ElRadioGroup,
  ElSlider,
  ElDatePicker,
  ElInputNumber,
  ElUpload
]


const components = [ElScrollbar, ElMessage]

// 设置Element Plus组件和样式的方法
/**
 * 在应用中设置Element Plus组件和样式的函数
 * @param app Vue应用实例
 */
export const setupElementPlus = (app: App<Element>) => {
  // 注册Element Plus的所有插件
  plugins.forEach((plugin) => {
    app.use(plugin)
  })

  // 注册需单独挂到 app 上的组件（如 ElMessage）
  components.forEach((component) => {
    app.component(component.name!, component)
  })
}
