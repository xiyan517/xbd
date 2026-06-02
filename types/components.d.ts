/**
 * 定义Vue全局组件
 * 
 * 该模块定义了Vue应用程序中可全局使用的组件。这些组件包括Icon和BaseButton，
 * 它们分别对应于'../components/Icon/src/Icon.vue'和'../components/Button/src/Button.vue'路径下的组件定义。
 * 这样的全局组件定义使得在Vue应用程序的任何地方都可以直接使用这些组件，而无需额外的导入步骤。
 */
declare module 'vue' {
  /**
   * 全局组件接口
   * 
   * 该接口定义了Vue应用程序中可用的全局组件。这些组件可以通过在模板中直接使用它们的名字来实例化。
   */
  export interface GlobalComponents {
    /**
     * Icon组件
     * 
     * 提供了一种在Vue应用程序中显示图标的便捷方式。图标可以是矢量图形，可以根据需要改变大小而不会失去清晰度。
     */
    Icon: (typeof import('../components/Icon/src/Icon.vue'))['default']
    /**
     * BaseButton组件
     * 
     * 提供了一个基础的按钮组件，可以在Vue应用程序中使用。这个按钮可以配置文本、点击事件等。
     */
    BaseButton: (typeof import('../components/Button/src/Button.vue'))['default']
  }
}

export {}