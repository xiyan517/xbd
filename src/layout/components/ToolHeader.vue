<script lang="tsx">
import { defineComponent, computed } from 'vue'
import { Collapse } from '@/components/Collapse'
import { UserInfo } from '@/components/UserInfo'
import { Screenfull } from '@/components/Screenfull'
import { WarningMessage } from '@/components/MyWarning'
import { Breadcrumb } from '@/components/Breadcrumb'
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'

const { getPrefixCls, variables } = useDesign()

const prefixCls = getPrefixCls('tool-header')

const appStore = useAppStore()

// 面包屑
const breadcrumb = computed(() => appStore.getBreadcrumb)

// 折叠图标
const hamburger = computed(() => appStore.getHamburger)

// 全屏图标
const screenfull = computed(() => appStore.getScreenfull)

// 尺寸图标
const size = computed(() => appStore.getSize)

// 布局
const layout = computed(() => appStore.getLayout)

// 多语言图标
const locale = computed(() => appStore.getLocale)

export default defineComponent({
  name: 'ToolHeader',
  setup() {
    /** 顶栏整图铺在 classic 布局整宽，由 useRenderLayout 内条带承载；此处仅工具区内容 */
    return () => (
      <div
        id={`${variables.namespace}-tool-header`}
        class={[
          prefixCls,
          'relative z-[1] flex h-[var(--top-tool-height)] items-center bg-transparent px-[var(--top-tool-p-x)]'
        ]}
      >
        {layout.value !== 'top' ? (
          <div class="flex min-h-0 min-w-0 flex-1 items-center overflow-hidden pr-2">
            {hamburger.value && layout.value !== 'cutMenu' ? (
              <Collapse class="custom-hover" color="var(--top-header-text-color)"></Collapse>
            ) : undefined}
            {breadcrumb.value ? <Breadcrumb class="<md:hidden"></Breadcrumb> : undefined}
          </div>
        ) : (
          <div class="min-w-0 flex-1"></div>
        )}
        <div
          class="ml-auto flex h-full shrink-0 items-center"
          style={{
            transform:
              'translateX(calc(var(--tool-header-right-nudge-artboard-px) * 100vw / var(--tool-header-design-w)))'
          }}
        >
          {screenfull.value ? (
            <Screenfull class="custom-hover shrink-0"></Screenfull>
          ) : undefined}
          <WarningMessage
            class={['custom-hover', 'shrink-0']}
            style={
              screenfull.value
                ? {
                    marginLeft:
                      'calc(var(--tool-header-adjacent-tools-gap-artboard-px) * 100vw / var(--tool-header-design-w))'
                  }
                : undefined
            }
          ></WarningMessage>
          <UserInfo
            class="shrink-0"
            style={{
              marginLeft:
                'calc((var(--tool-header-adjacent-tools-gap-artboard-px) + var(--tool-header-bell-to-user-extra-artboard-px)) * 100vw / var(--tool-header-design-w))'
            }}
          ></UserInfo>
        </div>
      </div>
    )
  }
})
</script>

<style lang="less" scoped>
@prefix-cls: ~'@{namespace}-tool-header';

.@{prefix-cls} {
  font-size: var(--tool-header-font-size);
  transition: left var(--transition-time-02);
}
</style>
