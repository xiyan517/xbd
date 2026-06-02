<script lang="tsx">
import { ElBreadcrumb, ElBreadcrumbItem } from 'element-plus'
import { ref, watch, computed, unref, defineComponent, TransitionGroup } from 'vue'
import { useRouter } from 'vue-router'
import { usePermissionStore } from '@/store/modules/permission'
import { filterBreadcrumb } from './helper'
import { filter, treeToList } from '@/utils/tree'
import type { RouteLocationNormalizedLoaded, RouteMeta } from 'vue-router'
import { useI18n } from '@/hooks/web/useI18n'
import { Icon } from '@/components/Icon'
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'
import { pickRouteTitleText } from '@/utils/routeTitle'

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('breadcrumb')

const appStore = useAppStore()

// 面包屑图标
const breadcrumbIcon = computed(() => appStore.getBreadcrumbIcon)

export default defineComponent({
  name: 'Breadcrumb',
  setup() {
    const { currentRoute } = useRouter()

    const { t } = useI18n()

    const levelList = ref<AppRouteRecordRaw[]>([])

    const permissionStore = usePermissionStore()

    const menuRouters = computed(() => {
      const routers = permissionStore.getRouters
      return filterBreadcrumb(routers)
    })

    const getBreadcrumb = () => {
      const lastMatch = currentRoute.value.matched.slice(-1)[0]
      if (!lastMatch?.path) {
        levelList.value = []
        return
      }
      const currentPath = lastMatch.path
      levelList.value = filter<AppRouteRecordRaw>(unref(menuRouters), (node: AppRouteRecordRaw) => {
        return node.path === currentPath
      })
    }

    const renderBreadcrumb = () => {
      const breadcrumbList = treeToList<AppRouteRecordRaw[]>(unref(levelList))
      return breadcrumbList.map((v) => {
        const disabled = !v.redirect || v.redirect === 'noredirect'
        const meta = v.meta as RouteMeta
        const crumb = pickRouteTitleText(meta, v.name as string, v.path)
        return (
          <ElBreadcrumbItem to={{ path: disabled ? '' : v.path }} key={v.name}>
            {meta?.icon && breadcrumbIcon.value ? (
              <>
                <Icon icon={meta.icon} class={`${prefixCls}__route-icon`}></Icon> {crumb ? t(crumb) : ''}
              </>
            ) : (
              crumb ? t(crumb) : ''
            )}
          </ElBreadcrumbItem>
        )
      })
    }

    watch(
      () => currentRoute.value,
      (route: RouteLocationNormalizedLoaded) => {
        if (route.path.startsWith('/redirect/')) {
          return
        }
        getBreadcrumb()
      },
      {
        immediate: true
      }
    )

    return () => (
      <ElBreadcrumb separator="/" class={`${prefixCls} flex items-center h-full ml-[10px]`}>
        <TransitionGroup appear enter-active-class="animate__animated animate__fadeInRight">
          {renderBreadcrumb()}
        </TransitionGroup>
      </ElBreadcrumb>
    )
  }
})
</script>

<style lang="less" scoped>
@prefix-cls: ~'@{elNamespace}-breadcrumb';

.@{prefix-cls} {
  font-family: var(--breadcrumb-font-family);
  font-size: var(--breadcrumb-font-size);
  font-weight: var(--breadcrumb-font-weight);
  line-height: var(--breadcrumb-line-height);
  color: var(--breadcrumb-current-label-color);

  :deep(&__item) {
    display: flex;
    align-items: center;
    min-height: var(--breadcrumb-line-height);
  }

  :deep(.@{namespace}-breadcrumb__route-icon) {
    flex-shrink: 0;
    margin-right: var(--breadcrumb-icon-gap);
    font-size: var(--breadcrumb-icon-size);

    svg {
      width: 1em;
      height: 1em;
    }
  }

  /* 多级时：前面「首页」+ 图标 + 与之间「/」略暗 */
  :deep(&__item:not(:last-child)) {
    .@{prefix-cls}__inner {
      display: inline-flex;
      align-items: center;
      min-height: var(--breadcrumb-line-height);
      font-family: inherit;
      font-size: inherit;
      font-weight: inherit;
      line-height: inherit;
      color: var(--breadcrumb-parent-label-color);
      text-align: left;
      font-style: normal;
      text-transform: none;

      &:hover {
        color: var(--breadcrumb-parent-hover-color);

        :deep(svg) {
          color: var(--breadcrumb-parent-hover-color);
          fill: currentColor;
        }

        :deep(.el-icon),
        :deep(.v-icon) {
          color: var(--breadcrumb-parent-hover-color) !important;
        }
      }

      :deep(svg) {
        color: var(--breadcrumb-parent-label-color);
        fill: currentColor;
      }

      :deep(.el-icon),
      :deep(.v-icon) {
        color: var(--breadcrumb-parent-label-color) !important;
      }
    }

    .@{prefix-cls}__separator {
      margin: 0 6px;
      font-weight: var(--breadcrumb-font-weight);
      color: var(--breadcrumb-separator-muted-color);
    }
  }

  /* 末级：当前页（如「分析」）纯白 */
  :deep(&__item:last-child) {
    .@{prefix-cls}__inner {
      display: inline-flex;
      align-items: center;
      min-height: var(--breadcrumb-line-height);
      font-family: inherit;
      font-size: inherit;
      font-weight: inherit;
      line-height: inherit;
      color: var(--breadcrumb-current-label-color);
      text-align: left;
      font-style: normal;
      text-transform: none;

      &:hover {
        color: var(--breadcrumb-current-label-color);
      }

      :deep(svg) {
        color: var(--breadcrumb-current-label-color);
        fill: currentColor;
      }

      :deep(.el-icon),
      :deep(.v-icon) {
        color: var(--breadcrumb-current-label-color) !important;
      }
    }
  }
}
</style>
