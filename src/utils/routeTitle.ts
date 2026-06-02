/** 与侧栏菜单默认占位一致，需统一过滤 */
const PLACEHOLDER_MENU_TITLE = 'Please set title'

/**
 * 从 path / 外链 path 取最后一段，作为菜单标题兜底（避免 meta/name 都缺时出现空白行）
 */
export function titleFromPathSegment(path?: string | null): string {
  if (!path || typeof path !== 'string') return ''
  const p = path.trim()
  if (!p) return ''
  if (/^https?:\/\//i.test(p)) {
    try {
      const u = new URL(p)
      const parts = u.pathname.split('/').filter(Boolean)
      return parts[parts.length - 1] || ''
    } catch {
      return ''
    }
  }
  const parts = p.split(/[/\\]/).filter(Boolean)
  const last = parts[parts.length - 1]
  if (!last || last.startsWith(':')) return ''
  return last
}

/**
 * 侧栏/标签/面包屑：优先 meta.title，其次路由 name，最后用 path 末段
 */
export function pickRouteTitleText(
  meta: { title?: string } | null | undefined,
  routeName?: string | null,
  pathHint?: string | null
): string {
  const raw = meta?.title
  if (raw && raw !== PLACEHOLDER_MENU_TITLE && String(raw).trim()) return String(raw).trim()
  const nameStr =
    routeName != null && String(routeName).trim() ? String(routeName).trim() : ''
  if (nameStr) return nameStr
  const fromPath = titleFromPathSegment(pathHint ?? undefined)
  if (fromPath) return fromPath
  return ''
}

export { PLACEHOLDER_MENU_TITLE }
