<template>
  <el-dialog
    v-model="dialogVisible"
    class="role-jur-dialog"
    :fullscreen="true"
    destroy-on-close
    append-to-body
    @closed="onClosed"
  >
    <template #header>
      <div class="role-jur-dialog__header">
        <span class="role-jur-dialog__title">权限控制</span>
        <el-tabs v-model="activeName" class="role-jur-tabs role-jur-tabs--header">
          <el-tab-pane label="WEB权限" name="web" />
          <el-tab-pane label="APP权限" name="app" />
        </el-tabs>
      </div>
    </template>
    <div class="role-jur-dialog__body" v-loading="loading">
      <div v-if="activeName === 'web'" class="role-jur-pane">
        <p class="role-jur-tip">勾选各菜单下的按钮权限，保存后生效</p>
        <div v-if="menuList.length" class="role-jur-table-wrap">
          <table class="role-jur-table">
            <thead>
              <tr>
                <th v-for="level in menuLevel" :key="level">{{ level }}级菜单</th>
                <th class="role-jur-table__perm-col">按钮权限</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in menuList" :key="index">
                <td
                  v-for="level in menuLevel"
                  :key="level"
                  :rowspan="row['rowspan' + level] || 1"
                  v-show="row['rowspan' + level] !== 0"
                  class="role-jur-table__menu-cell"
                >
                  {{ row['menu' + level] }}
                </td>
                <td class="role-jur-table__perm-cell">
                  <el-checkbox
                    v-for="item in row.jur"
                    :key="item.Key"
                    v-model="jursShowList[String(item.Key)]"
                    :label="item.JurName"
                    class="role-jur-checkbox"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <el-empty v-else-if="!loading" description="暂无 WEB 菜单权限" class="role-jur-empty" />
      </div>
      <RoleAppMenuPermissions
        v-else-if="activeName === 'app'"
        ref="appMenuRef"
        :role-id="roleId"
      />
    </div>
    <template #footer>
      <div class="role-jur-dialog__footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSave">保存</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import {
  ElMessage,
  ElDialog,
  ElTabs,
  ElTabPane,
  ElCheckbox,
  ElEmpty,
  ElButton
} from 'element-plus'
import { GetAllMenuList, GetRoleMenuList, SubmitRoleMenu } from '@/api/role.js'
import { unwrapApiPayload } from '@/utils/apiEnvelope.js'
import RoleAppMenuPermissions from './RoleAppMenuPermissions.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  selectRoleId: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['update:modelValue'])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const roleId = computed(() => props.selectRoleId)
const activeName = ref('web')
const appMenuRef = ref(null)
const loading = ref(false)
const submitting = ref(false)
const menuList = ref([])
const menuLevel = ref(0)
const jursShowList = ref({})

function countOccurrencesReduce(arr, target) {
  return arr.reduce((acc, curr) => (curr === target ? acc + 1 : acc), 0)
}

function buildMenuRows(menuRows, maxLevel) {
  const showMenu = []
  const nextJursShowList = {}

  for (let key in menuRows) {
    const el = menuRows[key]
    if (!el) continue

    const add = { jur: (el.jur || []).filter((j) => j?.Key != null) }

    for (const j of el.jur || []) {
      if (j?.Key == null) continue
      nextJursShowList[String(j.Key)] = false
    }

    for (let i = 1; i <= maxLevel; i++) {
      const menuCell = el['menu' + i]
      if (!menuCell?.Key) continue

      add['menu' + i] = menuCell.MenuName
      const cellKey = menuCell.Key

      if (Number(key) !== 0) {
        const prev = menuRows[Number(key) - 1]
        const prevCell = prev?.['menu' + i]
        if (!prevCell?.Key) {
          add['rowspan' + i] = 1
          continue
        }
        add['rowspan' + i] =
          prevCell.Key === cellKey
            ? 0
            : countOccurrencesReduce(
                menuRows.map((a) => a?.['menu' + i]?.Key),
                cellKey
              )
      } else {
        add['rowspan' + i] = countOccurrencesReduce(
          menuRows.map((a) => a?.['menu' + i]?.Key),
          cellKey
        )
      }
    }

    showMenu.push(add)
  }

  return { showMenu, nextJursShowList }
}

async function loadWebPermissions() {
  if (!roleId.value) {
    menuList.value = []
    menuLevel.value = 0
    jursShowList.value = {}
    return
  }

  loading.value = true
  try {
    const [menuRes, roleRes] = await Promise.all([
      GetAllMenuList(),
      GetRoleMenuList(roleId.value)
    ])

    const data = unwrapApiPayload(menuRes)
    if (!data?.menuList) {
      menuList.value = []
      menuLevel.value = 0
      jursShowList.value = {}
    } else {
      const { showMenu, nextJursShowList } = buildMenuRows(data.menuList, data.maxLevel)
      menuList.value = showMenu
      menuLevel.value = data.maxLevel
      jursShowList.value = nextJursShowList
    }

    const roleMenu = unwrapApiPayload(roleRes)
    const list = Array.isArray(roleMenu) ? roleMenu : []
    for (const jurMenu of list) {
      jursShowList.value[String(jurMenu)] = true
    }
  } finally {
    loading.value = false
  }
}

async function saveWebPermissions() {
  const jursShow = Object.keys(jursShowList.value).filter((key) => jursShowList.value[key])
  submitting.value = true
  try {
    const res = await SubmitRoleMenu({
      roleId: roleId.value,
      menuType: 'WEB',
      jursShow
    })
    if (res.code === 200) {
      ElMessage.success('保存成功')
    } else {
      ElMessage.error(`保存失败${res.msg ? `: ${res.msg}` : ''}`)
    }
  } finally {
    submitting.value = false
  }
}

async function handleSave() {
  if (activeName.value === 'app') {
    submitting.value = true
    try {
      await appMenuRef.value?.save()
    } finally {
      submitting.value = false
    }
    return
  }
  await saveWebPermissions()
}

function onClosed() {
  activeName.value = 'web'
  menuList.value = []
  menuLevel.value = 0
  jursShowList.value = {}
}

watch(
  () => [props.modelValue, props.selectRoleId],
  ([visible, id]) => {
    if (visible && id) {
      activeName.value = 'web'
      loadWebPermissions()
    }
  },
  { immediate: true }
)
</script>

<style lang="less">
.role-jur-dialog.el-dialog {
  /* 视口动态尺寸（与全局 --app-filter-* 对齐，全屏权限页共用） */
  --rj-font-xs: max(11px, calc(12 * 100vw / var(--design-w)));
  --rj-font-sm: var(--app-filter-control-font-size);
  --rj-font-md: calc(16 * 100vw / var(--design-w));
  --rj-font-title: calc(18 * 100vw / var(--design-w));
  --rj-line-height: var(--app-filter-label-line-height);
  --rj-gap-sm: calc(8 * 100vw / var(--design-w));
  --rj-gap-md: calc(12 * 100vw / var(--design-w));
  --rj-pad-y-sm: calc(6 * 100vh / var(--design-h));
  --rj-pad-y-md: calc(10 * 100vh / var(--design-h));
  --rj-pad-y-lg: calc(16 * 100vh / var(--design-h));
  --rj-pad-x-md: calc(20 * 100vw / var(--design-w));
  --rj-pad-x-sm: calc(12 * 100vw / var(--design-w));
  --rj-radius: var(--app-filter-bar-radius);
  --rj-radius-lg: calc(8 * 100vw / var(--design-w));
  --rj-row-min-h: var(--app-filter-control-height);
  --rj-tab-h: calc(40 * 100vh / var(--design-h));
  --rj-checkbox-size: max(14px, calc(14 * 100vw / var(--design-w)));
  --rj-btn-h: var(--app-control-btn-height);
  --rj-btn-font: var(--app-control-btn-font-size);
  --rj-btn-px: var(--app-control-btn-padding-x);
  --rj-btn-py: var(--app-control-btn-padding-y);
  --rj-table-menu-col-min-w: calc(120 * 100vw / var(--design-w));
  --rj-table-perm-col-min-w: calc(280 * 100vw / var(--design-w));
  --rj-tree-node-min-h: var(--app-filter-control-height);

  display: flex;
  flex-direction: column;
  width: 100vw !important;
  height: 100vh;
  max-height: 100vh;
  margin: 0 !important;
  border-radius: 0;
  overflow: hidden;
  font-size: var(--rj-font-sm);

  .el-dialog__header {
    flex-shrink: 0;
    padding: var(--rj-pad-y-md) var(--rj-pad-x-md);
    padding-bottom: 0;
    margin-right: 0;
  }

  .el-dialog__headerbtn {
    width: calc(40 * 100vw / var(--design-w));
    height: calc(40 * 100vh / var(--design-h));
    top: calc(8 * 100vh / var(--design-h));
    right: calc(8 * 100vw / var(--design-w));

    .el-dialog__close {
      font-size: max(16px, calc(18 * 100vw / var(--design-w)));
    }
  }

  .el-dialog__body {
    flex: 1;
    min-height: 0;
    padding: var(--rj-pad-y-sm) var(--rj-pad-x-md);
    overflow: hidden;
  }

  .el-dialog__footer {
    flex-shrink: 0;
    padding: var(--rj-pad-y-md) var(--rj-pad-x-md);
  }

  .role-jur-dialog__footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--rj-gap-sm);

    .el-button {
      --el-button-size: max(var(--app-control-btn-min-height-px), var(--rj-btn-h));
      min-height: max(var(--app-control-btn-min-height-px), var(--rj-btn-h)) !important;
      height: max(var(--app-control-btn-min-height-px), var(--rj-btn-h)) !important;
      padding: var(--rj-btn-py) var(--rj-btn-px) !important;
      font-size: var(--rj-btn-font);
      border-radius: var(--rj-radius);
    }
  }
}
</style>

<style scoped lang="less">
.role-jur-dialog__header {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--rj-gap-sm, calc(8 * 100vh / var(--design-h)));
  width: 100%;
  padding-right: calc(40 * 100vw / var(--design-w));
}

.role-jur-dialog__title {
  display: block;
  width: 100%;
  font-size: var(--rj-font-title, calc(18 * 100vw / var(--design-w)));
  font-weight: 500;
  line-height: var(--rj-line-height, var(--app-filter-label-line-height));
  color: #000;
}

.role-jur-dialog__body {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
}

.role-jur-pane {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.role-jur-tabs {
  &--header {
    width: 100%;
    flex-shrink: 0;

    :deep(.el-tabs__header) {
      margin-bottom: 0;
    }

    :deep(.el-tabs__content) {
      display: none;
    }

    :deep(.el-tabs__nav-wrap::after) {
      height: 1px;
    }

    :deep(.el-tabs__item) {
      font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
      height: var(--rj-tab-h, calc(40 * 100vh / var(--design-h)));
      line-height: var(--rj-tab-h, calc(40 * 100vh / var(--design-h)));
      padding: 0 calc(20 * 100vw / var(--design-w));
    }

    :deep(.el-tabs__active-bar) {
      height: calc(2 * 100vh / var(--design-h));
    }
  }
}

.role-jur-tip {
  flex-shrink: 0;
  margin: 0 0 var(--rj-gap-md, calc(12 * 100vh / var(--design-h)));
  font-size: var(--rj-font-xs, max(11px, calc(12 * 100vw / var(--design-w))));
  line-height: var(--rj-line-height, var(--app-filter-label-line-height));
  color: var(--el-text-color-secondary);
}

.role-jur-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: auto;
  border-radius: var(--rj-radius-lg, calc(8 * 100vw / var(--design-w)));
  border: 1px solid rgba(24, 144, 255, 0.12);
  background: linear-gradient(180deg, #f7fbff 0%, #fff 100%);
}

.role-jur-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;

  thead {
    position: sticky;
    top: 0;
    z-index: 1;
  }

  th,
  td {
    border: 1px solid rgba(24, 144, 255, 0.1);
    vertical-align: middle;
    font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
    line-height: var(--rj-line-height, var(--app-filter-label-line-height));
  }

  th {
    min-width: var(--rj-table-menu-col-min-w, calc(120 * 100vw / var(--design-w)));
    min-height: var(--rj-row-min-h, var(--app-filter-control-height));
    padding: var(--rj-pad-y-md, calc(10 * 100vh / var(--design-h)))
      var(--rj-pad-x-sm, calc(12 * 100vw / var(--design-w)));
    text-align: center;
    font-weight: 600;
    color: #333;
    background: #eef5ff;
  }

  td {
    min-height: var(--rj-row-min-h, var(--app-filter-control-height));
    padding: var(--rj-pad-y-sm, calc(8 * 100vh / var(--design-h)))
      var(--rj-pad-x-sm, calc(12 * 100vw / var(--design-w)));
  }

  tbody tr:hover td {
    background: rgba(24, 144, 255, 0.04);
  }

  &__menu-cell {
    text-align: center;
    color: #333;
    font-weight: 500;
    word-break: break-all;
  }

  &__perm-col,
  &__perm-cell {
    min-width: var(--rj-table-perm-col-min-w, calc(280 * 100vw / var(--design-w)));
    width: 36%;
  }

  &__perm-cell {
    text-align: left;
  }
}

.role-jur-checkbox {
  height: auto;
  margin: var(--rj-pad-y-sm, calc(6 * 100vh / var(--design-h)))
    var(--rj-gap-sm, calc(8 * 100vw / var(--design-w)))
    var(--rj-pad-y-sm, calc(6 * 100vh / var(--design-h))) 0;

  :deep(.el-checkbox__input) {
    line-height: 1;
  }

  :deep(.el-checkbox__inner) {
    width: var(--rj-checkbox-size, max(14px, calc(14 * 100vw / var(--design-w))));
    height: var(--rj-checkbox-size, max(14px, calc(14 * 100vw / var(--design-w))));
    border-radius: calc(2 * 100vw / var(--design-w));

    &::after {
      width: calc(3 * 100vw / var(--design-w));
      height: calc(7 * 100vh / var(--design-h));
      left: calc(4 * 100vw / var(--design-w));
      top: calc(1 * 100vh / var(--design-h));
    }
  }

  :deep(.el-checkbox__label) {
    font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
    line-height: var(--rj-line-height, var(--app-filter-label-line-height));
    color: #555;
    padding-left: calc(6 * 100vw / var(--design-w));
  }
}

.role-jur-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;

  :deep(.el-empty__image) {
    width: calc(120 * 100vw / var(--design-w));
  }

  :deep(.el-empty__description) {
    font-size: var(--rj-font-sm, var(--app-filter-control-font-size));
    line-height: var(--rj-line-height, var(--app-filter-label-line-height));
  }
}
</style>
