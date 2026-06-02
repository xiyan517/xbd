import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/modules/user'
import { hasMaintenanceMenuJur, JUR } from '@/utils/menuJur'

type ToolbarBtn = { methods?: string; name?: string; [key: string]: unknown }

export function useMaintenanceJur() {
  const userStore = useUserStore()

  const canAdd = computed(() =>
    hasMaintenanceMenuJur(
      userStore.getJurKeys,
      JUR.ADD,
      userStore.getRoleRouters,
      userStore.getUserInfo
    )
  )

  const canEdit = computed(() =>
    hasMaintenanceMenuJur(
      userStore.getJurKeys,
      JUR.EDIT,
      userStore.getRoleRouters,
      userStore.getUserInfo
    )
  )

  const canDelete = computed(() =>
    hasMaintenanceMenuJur(
      userStore.getJurKeys,
      JUR.DELETE,
      userStore.getRoleRouters,
      userStore.getUserInfo
    )
  )

  const canView = computed(() =>
    hasMaintenanceMenuJur(
      userStore.getJurKeys,
      JUR.VIEW,
      userStore.getRoleRouters,
      userStore.getUserInfo
    )
  )

  const currentUserId = computed(() => {
    const u = userStore.getUserInfo?.userInfo ?? userStore.getUserInfo
    const id = u?.id ?? u?.Id
    return id != null ? Number(id) : undefined
  })

  function filterToolbar(toolbar: ToolbarBtn[]): ToolbarBtn[] {
    return toolbar.filter((btn) => {
      const method = btn.methods
      if (method === 'handleDel') return canDelete.value
      if (method === 'handleEdit' || method === 'handleDispatch') return canEdit.value
      return true
    })
  }

  function warnNoJur(action: string) {
    ElMessage.warning(`您没有「${action}」权限，请联系管理员在角色权限中配置`)
  }

  function ensureAdd() {
    if (canAdd.value) return true
    warnNoJur('添加')
    return false
  }

  function ensureEdit() {
    if (canEdit.value) return true
    warnNoJur('修改')
    return false
  }

  function ensureDelete() {
    if (canDelete.value) return true
    warnNoJur('删除')
    return false
  }

  return {
    canAdd,
    canEdit,
    canDelete,
    canView,
    currentUserId,
    filterToolbar,
    ensureAdd,
    ensureEdit,
    ensureDelete,
    warnNoJur
  }
}
