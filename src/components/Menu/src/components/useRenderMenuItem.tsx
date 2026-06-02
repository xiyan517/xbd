import { ElSubMenu, ElMenuItem } from 'element-plus'
import { hasOneShowingChild } from '../helper'
import { isUrl } from '@/utils/is'
import { useRenderMenuTitle } from './useRenderMenuTitle'
import { pathResolve } from '@/utils/routerHelper'

const { renderMenuTitle } = useRenderMenuTitle()

export const useRenderMenuItem = () =>
// allRouters: AppRouteRecordRaw[] = [],
{
  const renderMenuItem = (routers: AppRouteRecordRaw[] | undefined, parentPath = '/') => {
    return (routers ?? [])
      .filter((v) => !v.meta?.hidden)
      .map((v) => {
        const meta = v.meta ?? {}
        const { oneShowingChild, onlyOneChild } = hasOneShowingChild(v.children ?? [], v)
        const fullPath = isUrl(v.path) ? v.path : pathResolve(parentPath, v.path) // getAllParentPath<AppRouteRecordRaw>(allRouters, v.path).join('/')
        const menuIndex =
          onlyOneChild && !isUrl(fullPath)
            ? pathResolve(fullPath, onlyOneChild?.path ?? '')
            : fullPath

        if (
          oneShowingChild &&
          (!onlyOneChild?.children || onlyOneChild?.noShowingChildren) &&
          !meta?.alwaysShow
        ) {
          return (
            <ElMenuItem index={menuIndex}>
              {{
                default: () =>
                  renderMenuTitle(
                    onlyOneChild?.meta ?? meta,
                    onlyOneChild?.name ?? (v.name as string),
                    menuIndex
                  )
              }}
            </ElMenuItem>
          )
        } else {
          return (
            <ElSubMenu
              index={fullPath}>
              {{
                title: () => renderMenuTitle(meta, v.name as string, fullPath),
                default: () => renderMenuItem(v.children ?? [], fullPath)
              }}
            </ElSubMenu>
          )
        }
      })
  }

  return {
    renderMenuItem
  }
}
