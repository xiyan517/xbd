import { onMounted, ref, watch } from 'vue'
import { GetUserLists } from '@/api/common'

/** 无法匹配系统用户时，用负数 ID 挂载「仅姓名」选项以便下拉回显 */
const SYNTHETIC_ID_BASE = -100000

export function useHandoverUserSelect(deptId = 0) {
  const userOptions = ref([])
  const userLoading = ref(false)
  const usersLoaded = ref(false)

  async function loadUsers(id = deptId) {
    userLoading.value = true
    try {
      const res = await GetUserLists(id)
      const list = res?.data ?? []
      userOptions.value = (Array.isArray(list) ? list : []).map((x) => {
        const value = Number(x.value ?? x.Value)
        return {
          label: x.label ?? x.Label ?? '',
          value: Number.isFinite(value) ? value : null
        }
      }).filter((x) => x.value != null)
      usersLoaded.value = true
    } finally {
      userLoading.value = false
    }
  }

  function labelByUserId(id) {
    if (id == null || id === '') return ''
    const n = Number(id)
    const hit = userOptions.value.find((x) => x.value === n)
    return hit?.label ?? ''
  }

  function userIdByLabel(name) {
    return resolveUserIdForPerson(name)
  }

  function isSyntheticUserId(id) {
    const n = Number(id)
    return Number.isFinite(n) && n <= SYNTHETIC_ID_BASE
  }

  function resolveUserIdForPerson(name) {
    if (!name) return null
    const n = String(name).trim()
    const exact = userOptions.value.find((u) => String(u.label).trim() === n)
    if (exact) return exact.value
    const loose = userOptions.value.find(
      (u) => u.label && (String(u.label).includes(n) || n.includes(String(u.label).trim()))
    )
    return loose?.value ?? null
  }

  /** 打开弹窗时：匹配用户 ID，匹配不到则插入临时选项保证姓名完整显示 */
  function ensureUserOption(userId, personName) {
    const name = personName ? String(personName).trim() : ''
    let id = userId != null && userId !== '' ? Number(userId) : null
    if (!Number.isFinite(id)) id = null
    if (id != null && !isSyntheticUserId(id)) {
      const label = labelByUserId(id) || name
      if (label && !userOptions.value.some((u) => u.value === id)) {
        userOptions.value.push({ value: id, label })
      }
      return id
    }
    if (name) {
      const matched = resolveUserIdForPerson(name)
      if (matched != null) return matched
      const existing = userOptions.value.find((u) => u.label === name && isSyntheticUserId(u.value))
      if (existing) return existing.value
      const syntheticId = SYNTHETIC_ID_BASE - userOptions.value.length
      userOptions.value.push({ value: syntheticId, label: name })
      return syntheticId
    }
    return null
  }

  function syncPersonFromUserId(userId, personRef) {
    if (userId == null || userId === '') {
      personRef.value = ''
      return
    }
    personRef.value = labelByUserId(userId)
  }

  function applyNamesFromIds(target, handoverUserIdKey = 'handoverUserId', receiveUserIdKey = 'receiveUserId') {
    const hId = target[handoverUserIdKey]
    const rId = target[receiveUserIdKey]
    if (hId != null && !isSyntheticUserId(hId)) {
      const name = labelByUserId(hId)
      if (name) target.handoverPerson = name
    } else if (target.handoverPerson) {
      target[handoverUserIdKey] = ensureUserOption(null, target.handoverPerson)
    }
    if (rId != null && !isSyntheticUserId(rId)) {
      const name = labelByUserId(rId)
      if (name) target.receivePerson = name
    } else if (target.receivePerson) {
      target[receiveUserIdKey] = ensureUserOption(null, target.receivePerson)
    }
  }

  onMounted(() => loadUsers())

  return {
    userOptions,
    userLoading,
    usersLoaded,
    loadUsers,
    labelByUserId,
    userIdByLabel,
    resolveUserIdForPerson,
    ensureUserOption,
    isSyntheticUserId,
    syncPersonFromUserId,
    applyNamesFromIds
  }
}

export function watchUsersReady(usersLoaded, userOptions, callback) {
  watch(
    [usersLoaded, userOptions],
    () => {
      if (usersLoaded.value && userOptions.value.length) callback()
    },
    { immediate: true }
  )
}
