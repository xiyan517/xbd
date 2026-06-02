import type { RouteMeta } from 'vue-router'
import { Icon } from '@/components/Icon'
import { useI18n } from '@/hooks/web/useI18n'
import { pickRouteTitleText } from '@/utils/routeTitle'

export const useRenderMenuTitle = () => {
  const renderMenuTitle = (meta?: RouteMeta | null, routeName?: string, pathHint?: string) => {
    const { t } = useI18n()
    const safe = meta ?? {}
    const { icon } = safe
    const key = pickRouteTitleText(safe, routeName, pathHint)
    const label = key ? t(key) : ''

    return icon ? (
      <>
        <Icon icon={safe.icon} class="v-menu__icon" />
        <span class="v-menu__title overflow-hidden overflow-ellipsis whitespace-nowrap">
          {label}
        </span>
      </>
    ) : (
      <span class="v-menu__title overflow-hidden overflow-ellipsis whitespace-nowrap">
        {label}
      </span>
    )
  }

  return {
    renderMenuTitle
  }
}
