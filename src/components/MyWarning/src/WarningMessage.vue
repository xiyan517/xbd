<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTodoNavigation } from '@/composables/useTodoNavigation'
import { GetWarningMessageNumber } from '@/api/home'
import { workplaceDashboard } from '@/api/workplaceDashboard'
import { ElBadge, ElPopover } from 'element-plus'
import { useDesign } from '@/hooks/web/useDesign'
import { headerWarningIconStyle } from '@/assets/home/headerWarningIconStyle'
import { unwrapApiPayload } from '@/utils/apiEnvelope'
import {
  applyTodosFromPayload,
  createEmptyTodoTables,
  flattenTodoList,
  mapTodoRows,
  TODO_TAB_DEFS
} from '@/utils/workplaceTodos'

defineOptions({ inheritAttrs: false })

const { getPrefixCls } = useDesign()
const { push } = useRouter()
const { goTodoRoute, filterTodoRows } = useTodoNavigation()

const prefixCls = getPrefixCls('warningmessage')

type MessageTabKey = 'alarm' | 'todo'

const messageTabs: { key: MessageTabKey; label: string }[] = [
  { key: 'alarm', label: '报警消息' },
  { key: 'todo', label: '待办消息' }
]

const activeTab = ref<MessageTabKey>('alarm')
const alarmCount = ref(0)
const todoTables = reactive(createEmptyTodoTables())
const todoLoading = ref(false)

const todoMessageList = computed(() => filterTodoRows(flattenTodoList(todoTables, 15)))
const todoMessageCount = computed(() =>
  TODO_TAB_DEFS.reduce(
    (sum, tab) => sum + filterTodoRows(mapTodoRows(todoTables, tab.key)).length,
    0
  )
)
const badgeCount = computed(() => alarmCount.value + todoMessageCount.value)

let pollTimer: ReturnType<typeof setInterval> | null = null

const fetchAlarmCount = () => {
  GetWarningMessageNumber()
    .then((res) => {
      alarmCount.value = Number(res?.data) || 0
    })
    .catch(() => {})
}

async function fetchTodoMessages() {
  todoLoading.value = true
  try {
    const res = await workplaceDashboard().catch(() => null)
    const payload = unwrapApiPayload(res)
    applyTodosFromPayload(payload?.todos ?? payload?.Todos, todoTables)
  } finally {
    todoLoading.value = false
  }
}

function refreshAll() {
  fetchAlarmCount()
  fetchTodoMessages()
}

function switchTab(key: MessageTabKey) {
  activeTab.value = key
  if (key === 'todo' && !todoMessageCount.value) {
    fetchTodoMessages()
  }
}

function goTodoRouteHandler(route?: string) {
  goTodoRoute(route)
}

const onViewAll = () => {
  if (activeTab.value === 'todo') {
    push('/dashboard/workplace')
    return
  }
  goTodoRoute('/Safe/alarm')
}

onMounted(() => {
  refreshAll()
  pollTimer = setInterval(refreshAll, 30000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<template>
  <ElPopover
    trigger="hover"
    placement="bottom-end"
    :show-arrow="true"
    :width="284"
    :offset="12"
    popper-class="warning-message-popper"
    :popper-options="{
      modifiers: [{ name: 'arrow', options: { padding: 14 } }]
    }"
  >
    <template #reference>
      <div v-bind="$attrs" :class="[prefixCls, 'header-warning-slot']">
        <el-badge v-if="badgeCount > 0" :value="badgeCount > 99 ? '99+' : badgeCount">
          <span :style="headerWarningIconStyle" class="warning-icon block shrink-0"></span>
        </el-badge>
        <span v-else :style="headerWarningIconStyle" class="warning-icon block shrink-0"></span>
      </div>
    </template>

    <div class="warning-message-panel">
      <div class="warning-message-panel__tabs">
        <button
          v-for="tab in messageTabs"
          :key="tab.key"
          type="button"
          class="warning-message-panel__tab"
          :class="{ 'warning-message-panel__tab--on': activeTab === tab.key }"
          @click="switchTab(tab.key)"
        >
          {{ tab.label }}
          <span
            v-if="tab.key === 'alarm' && alarmCount > 0"
            class="warning-message-panel__tab-badge"
          >
            {{ alarmCount > 99 ? '99+' : alarmCount }}
          </span>
          <span
            v-else-if="tab.key === 'todo' && todoMessageCount > 0"
            class="warning-message-panel__tab-badge"
          >
            {{ todoMessageCount > 99 ? '99+' : todoMessageCount }}
          </span>
        </button>
      </div>

      <div v-loading="activeTab === 'todo' && todoLoading" class="warning-message-panel__body">
        <template v-if="activeTab === 'alarm'">
          <div v-if="alarmCount > 0" class="warning-message-panel__hint">
            当前有 {{ alarmCount }} 条未处理报警
          </div>
          <div v-else class="warning-message-panel__empty">暂无报警消息</div>
        </template>

        <template v-else>
          <button
            v-for="(row, idx) in todoMessageList"
            :key="`${row.key}-${idx}`"
            type="button"
            class="warning-message-panel__item"
            @click="goTodoRouteHandler(row.route)"
          >
            <span class="warning-message-panel__item-cat">{{ row.category }}</span>
            <span class="warning-message-panel__item-title">{{ row.title }}</span>
            <span class="warning-message-panel__item-state">{{ row.state }}</span>
          </button>
          <div v-if="!todoMessageList.length && !todoLoading" class="warning-message-panel__empty">
            暂无待办
          </div>
        </template>
      </div>

      <div class="warning-message-panel__footer">
        <button type="button" class="warning-message-panel__more" @click="onViewAll">
          {{ activeTab === 'todo' ? '前往待办中心' : '查看全部报警' }}
        </button>
      </div>
    </div>
  </ElPopover>
</template>

<style scoped lang="less">
@prefix-cls: ~'@{namespace}-warningmessage';

.header-warning-slot {
  box-sizing: border-box;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  min-width: var(--tool-header-warning-icon-size);
  height: 100%;
  padding: 0 calc(var(--tool-header-warning-icon-size) * 0.52);
  cursor: pointer;
}

.warning-icon {
  width: var(--tool-header-warning-icon-size);
  height: var(--tool-header-warning-icon-size);
}

.@{prefix-cls}.custom-hover {
  transition: background-color var(--transition-time-02);

  &:hover {
    background-color: rgba(255, 255, 255, 0.6) !important;

    .warning-icon {
      filter: brightness(0);
      opacity: 0.8;
    }
  }
}

.warning-message-panel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 284px;
  height: 293px;
  position: relative;
  overflow: hidden;
}

.warning-message-panel__tabs {
  display: flex;
  gap: 0;
  flex-shrink: 0;
  border-bottom: 1px solid #ebeef5;
}

.warning-message-panel__tab {
  position: relative;
  flex: 1;
  padding: 10px 8px;
  font-family: 'Source Han Sans CN', 'Source Han Sans SC', 'Noto Sans SC', sans-serif;
  font-size: 13px;
  line-height: 18px;
  color: #606266;
  cursor: pointer;
  background: transparent;
  border: none;

  &--on {
    font-weight: 600;
    color: var(--el-color-primary);

    &::after {
      content: '';
      position: absolute;
      right: 12px;
      bottom: 0;
      left: 12px;
      height: 2px;
      background: var(--el-color-primary);
      border-radius: 2px 2px 0 0;
    }
  }
}

.warning-message-panel__tab-badge {
  display: inline-block;
  min-width: 16px;
  height: 16px;
  margin-left: 4px;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
  color: #fff;
  text-align: center;
  background: #f56c6c;
  border-radius: 8px;
}

.warning-message-panel__body {
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  padding: 8px 0;
  overflow: auto;
}

.warning-message-panel__hint {
  padding: 12px 16px;
  font-size: 13px;
  line-height: 20px;
  color: #606266;
}

.warning-message-panel__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 120px;
  font-size: 13px;
  color: #909399;
}

.warning-message-panel__item {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: 6px;
  align-items: center;
  width: 100%;
  padding: 8px 14px;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-bottom: 1px solid #f2f6fc;
  transition: background-color 0.15s;

  &:hover {
    background: #f5f9fd;
  }

  &:last-child {
    border-bottom: none;
  }
}

.warning-message-panel__item-cat {
  font-size: 11px;
  line-height: 16px;
  color: #909399;
}

.warning-message-panel__item-title {
  overflow: hidden;
  font-size: 13px;
  line-height: 18px;
  color: #303133;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.warning-message-panel__item-state {
  flex-shrink: 0;
  font-size: 11px;
  line-height: 16px;
  color: #e6a23c;
}

.warning-message-panel__footer {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 16px 14px;
  border-top: 1px solid #ebeef5;
}

.warning-message-panel__more {
  padding: 0;
  font-family: 'Source Han Sans CN', 'Source Han Sans SC', 'Noto Sans SC', sans-serif;
  font-size: 14px;
  line-height: 20px;
  color: var(--el-color-primary);
  cursor: pointer;
  background: transparent;
  border: none;

  &:hover {
    opacity: 0.85;
  }
}
</style>

<style lang="less">
/* Popper 挂载在 body，需全局类名 */
.warning-message-popper.el-popper {
  width: 284px !important;
  padding: 0 !important;
  overflow: visible !important;
  background: #fff !important;
  border: none !important;
  border-radius: 8px !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12) !important;
}

/* 顶部箭头靠右，指向铃铛 */
.warning-message-popper.el-popper[data-popper-placement^='bottom'] .el-popper__arrow {
  left: auto !important;
  right: 18px !important;
  transform: none !important;
}

.warning-message-popper .el-popper__arrow::before {
  background: #fff !important;
  border: 1px solid #ebeef5 !important;
  box-shadow: -2px -2px 4px rgba(0, 0, 0, 0.04) !important;
}
</style>
