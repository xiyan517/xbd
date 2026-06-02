 import { useUserStoreWithOut } from '@/store/modules/user'

/** 原 vue3demo userType==1（管理员） */
export function isScoreAdmin() {
  const u = useUserStoreWithOut().getUserInfo
  const name = String(u?.userName ?? u?.UserName ?? u?.username ?? '').toLowerCase()
  const roleId = u?.roleId ?? u?.RoleId
  return name === 'admin' || roleId === 1
}

export function scoreApiBase() {
  return import.meta.env.VITE_APP_BASE_API || ''
}

export function scoreUploadHeaders() {
  const userStore = useUserStoreWithOut()
  const key = userStore.getTokenKey ?? 'Authorization'
  return {
    [key]: `Bearer ${userStore.getToken || ''}`
  }
}

export function parseScorePayload(raw) {
  if (raw == null || raw === '') return null
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return raw
    }
  }
  return raw
}

export function formatMonthDate(date) {
  if (!date) return ''
  const d = date instanceof Date ? date : new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function lastMonthStr() {
  const d = new Date()
  d.setMonth(d.getMonth() - 1)
  return formatMonthDate(d)
}
