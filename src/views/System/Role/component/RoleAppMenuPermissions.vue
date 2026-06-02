<template>
  <div class="app-menu-perm" v-loading="loading">
    <p class="app-menu-perm__tip">勾选 APP 菜单权限，父子节点联动；保存后生效</p>
    <div v-if="treeData.length" class="app-menu-perm__tree-wrap">
      <ElTree
        :key="treeRenderKey"
        ref="treeRef"
        class="app-menu-perm__tree"
        :data="treeData"
        show-checkbox
        node-key="id"
        :props="treeProps"
        :default-checked-keys="checkedKeysDefault"
        default-expand-all
      />
    </div>
    <ElEmpty v-else-if="!loading" description="暂无 APP 菜单" class="app-menu-perm__empty" />
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { GetAllMenuList, GetRoleMenuList, SubmitRoleMenu } from '@/api/role.js'
import { unwrapApiPayload, parseMaybeJsonString, unwrapNestedEnvelope } from '@/utils/apiEnvelope.js'
import { ElTree, ElMessage, ElEmpty } from 'element-plus'

const MENU_TYPE_APP = 'APP'

const props = defineProps({
  roleId: {
    type: Number,
    default: 0
  }
})

const treeRef = ref()
const treeData = ref([])
const checkedKeysDefault = ref([])
const treeRenderKey = ref(0)
const loading = ref(true)
const treeProps = { label: 'label', children: 'children' }

function menuNodeKey(m) {
  if (!m || typeof m !== 'object') return null
  const k = m.Key ?? m.key ?? m.MenuId ?? m.menuId ?? m.Id ?? m.id
  if (k === undefined || k === null) return null
  return k
}

function menuNodeLabel(m) {
  if (!m || typeof m !== 'object') return ''
  return m.MenuName ?? m.menuName ?? m.label ?? m.Label ?? ''
}

function menuRowsToTree(menuList, maxLevel) {
  if (!menuList?.length) return []
  const root = []
  for (const row of menuList) {
    let siblings = root
    for (let i = 1; i <= maxLevel; i++) {
      const m = row['menu' + i]
      const key = menuNodeKey(m)
      if (key === null) break
      let node = siblings.find((c) => c.id == key)
      if (!node) {
        node = { id: key, label: menuNodeLabel(m), children: [] }
        siblings.push(node)
      }
      siblings = node.children
    }
  }
  return root
}

function collectTreeNodeIds(nodes, acc = []) {
  for (const n of nodes || []) {
    if (n && n.id !== undefined && n.id !== null) acc.push(n.id)
    if (n.children?.length) collectTreeNodeIds(n.children, acc)
  }
  return acc
}

function matchCheckedKeysToTree(ids, treeNodes) {
  const flat = collectTreeNodeIds(treeNodes)
  if (!flat.length || !ids?.length) return []
  const out = []
  const used = new Set()
  for (const id of ids) {
    const hit = flat.find((nid) => nid == id)
    if (hit !== undefined && !used.has(hit)) {
      used.add(hit)
      out.push(hit)
    }
  }
  return out
}

function findTreeNodeById(nodes, id) {
  for (const n of nodes || []) {
    if (n && n.id == id) return n
    if (n?.children?.length) {
      const f = findTreeNodeById(n.children, id)
      if (f) return f
    }
  }
  return null
}

function leafOnlyKeysForCheckedDisplay(matchedIds, treeNodes) {
  if (!matchedIds?.length || !treeNodes?.length) return []
  const out = []
  const seen = new Set()
  for (const id of matchedIds) {
    const node = findTreeNodeById(treeNodes, id)
    if (!node) continue
    const isLeaf = !node.children?.length
    if (isLeaf && !seen.has(node.id)) {
      seen.add(node.id)
      out.push(node.id)
    }
  }
  return out
}

function normalizeRoleMenuIds(raw) {
  if (raw == null) return []
  if (typeof raw === 'number' || typeof raw === 'string') {
    const n = Number(raw)
    return Number.isFinite(n) ? [n] : []
  }
  if (Array.isArray(raw)) {
    if (!raw.length) return []
    const first = raw[0]
    if (first !== null && typeof first === 'object' && !(first instanceof String)) {
      const out = []
      for (const row of raw) {
        if (!row || typeof row !== 'object') continue
        const id = row.MenuId ?? row.menuId ?? row.MenuID
        if (id !== undefined && id !== null) out.push(id)
      }
      return out
    }
    const out = []
    const seen = new Set()
    for (const x of raw) {
      if (x === '' || x === null || x === undefined) continue
      let n
      if (typeof x === 'number' && Number.isFinite(x)) {
        n = x
      } else {
        const s = String(x)
        const head = s.includes('-') ? s.split('-')[0] : s
        n = Number(head)
      }
      if (!Number.isFinite(n) || seen.has(n)) continue
      seen.add(n)
      out.push(n)
    }
    return out
  }
  if (typeof raw === 'object') {
    const cand =
      raw.menuIds ??
      raw.MenuIds ??
      raw.menuIdList ??
      raw.MenuIdList
    if (Array.isArray(cand)) return normalizeRoleMenuIds(cand)
    if (typeof cand === 'string') return normalizeRoleMenuIds(parseMaybeJsonString(cand))
  }
  return []
}

function extractRoleMenuIdsFromResponse(res) {
  let raw = unwrapApiPayload(res)
  raw = unwrapNestedEnvelope(raw)
  return normalizeRoleMenuIds(raw)
}

async function load() {
  if (!props.roleId) {
    treeData.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    const [menuRes, roleRes] = await Promise.all([
      GetAllMenuList(MENU_TYPE_APP),
      GetRoleMenuList(props.roleId, MENU_TYPE_APP)
    ])
    const data = unwrapApiPayload(menuRes)
    if (!data?.menuList) {
      treeData.value = []
    } else {
      treeData.value = menuRowsToTree(data.menuList, data.maxLevel || 1)
    }

    const ids = extractRoleMenuIdsFromResponse(roleRes)
    const matched = matchCheckedKeysToTree(ids, treeData.value)
    checkedKeysDefault.value = leafOnlyKeysForCheckedDisplay(matched, treeData.value)
    if (import.meta.env.DEV && ids.length > 0 && checkedKeysDefault.value.length === 0 && treeData.value.length > 0) {
      console.warn(
        '[APP权限] 角色已选菜单 Id 与当前 APP 菜单树 Key 无交集，请核对 GetRoleMenuList(APP) 的 data 是否为 MenuId 数组或与菜单 Key 一致',
        { roleId: props.roleId, parsedIds: ids, treeIdsSample: collectTreeNodeIds(treeData.value).slice(0, 15) }
      )
    }
    treeRenderKey.value += 1
  } finally {
    loading.value = false
  }
}

async function save() {
  const tr = treeRef.value
  if (!tr || typeof tr.getCheckedKeys !== 'function') {
    ElMessage.warning('菜单未加载完成')
    return
  }
  const checked = tr.getCheckedKeys(false)
  const half = typeof tr.getHalfCheckedKeys === 'function' ? tr.getHalfCheckedKeys() : []
  const menuIds = [...new Set([...checked, ...half])]

  const res = await SubmitRoleMenu({
    roleId: props.roleId,
    menuType: MENU_TYPE_APP,
    menuIds,
    jursShow: null
  })
  if (res.code === 200) {
    ElMessage.success('保存成功')
  } else {
    ElMessage.error(`保存失败${res.msg ? `: ${res.msg}` : ''}`)
    throw new Error(res.msg || 'save failed')
  }
}

onMounted(() => {
  load()
})

watch(
  () => props.roleId,
  () => load()
)

defineExpose({ save, load })
</script>

<style scoped lang="less">
.app-menu-perm {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
  font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
}

.app-menu-perm__tip {
  flex-shrink: 0;
  margin: 0 0 var(--rj-gap-md, calc(12 * 100vh / var(--design-h)));
  font-size: var(--rj-font-xs, max(11px, calc(12 * 100vw / var(--design-w))));
  line-height: var(--rj-line-height, var(--app-filter-label-line-height));
  color: var(--el-text-color-secondary);
}

.app-menu-perm__tree-wrap {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: var(--rj-pad-y-sm, calc(8 * 100vh / var(--design-h)))
    var(--rj-pad-x-sm, calc(12 * 100vw / var(--design-w)));
  border-radius: var(--rj-radius-lg, calc(8 * 100vw / var(--design-w)));
  border: 1px solid rgba(24, 144, 255, 0.12);
  background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
}

.app-menu-perm__tree {
  background: transparent;

  :deep(&.el-tree) {
    --el-tree-node-hover-bg-color: rgba(24, 144, 255, 0.06);
    font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
  }

  :deep(.el-tree-node__content) {
    min-height: var(--rj-tree-node-min-h, var(--app-filter-control-height));
    height: auto;
    padding-top: var(--rj-pad-y-sm, calc(6 * 100vh / var(--design-h)));
    padding-bottom: var(--rj-pad-y-sm, calc(6 * 100vh / var(--design-h)));
    padding-right: var(--rj-gap-sm, calc(8 * 100vw / var(--design-w)));
    border-radius: var(--rj-radius, var(--app-filter-bar-radius));
  }

  :deep(.el-tree-node__expand-icon) {
    font-size: max(12px, calc(14 * 100vw / var(--design-w)));
    color: #909399;
    padding: calc(2 * 100vh / var(--design-h));
  }

  :deep(.el-checkbox__inner) {
    width: var(--rj-checkbox-size, max(14px, calc(14 * 100vw / var(--design-w))));
    height: var(--rj-checkbox-size, max(14px, calc(14 * 100vw / var(--design-w))));
    border-radius: calc(2 * 100vw / var(--design-w));
  }

  :deep(.el-tree-node__label) {
    font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
    line-height: var(--rj-line-height, var(--app-filter-label-line-height));
    color: #333;
  }

  :deep(.el-tree-node.is-expanded > .el-tree-node__children) {
    position: relative;
    margin-left: var(--rj-gap-sm, calc(8 * 100vw / var(--design-w)));

    &::before {
      content: '';
      position: absolute;
      left: var(--rj-gap-sm, calc(8 * 100vw / var(--design-w)));
      top: 0;
      bottom: var(--rj-gap-md, calc(12 * 100vh / var(--design-h)));
      width: 1px;
      background: rgba(24, 144, 255, 0.14);
    }
  }
}

.app-menu-perm__empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(200 * 100vh / var(--design-h));

  :deep(.el-empty__image) {
    width: calc(120 * 100vw / var(--design-w));
  }

  :deep(.el-empty__description) {
    font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
    line-height: var(--rj-line-height, var(--app-filter-label-line-height));
  }
}
</style>
