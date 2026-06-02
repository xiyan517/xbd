<template>
  <el-card shadow="never" class="page-card group-plan-page" v-loading="loading">
    <div class="group-plan-toolbar">
      <div class="group-plan-toolbar__fields">
        <div class="group-plan-toolbar__field">
          <span class="group-plan-toolbar__label">月份</span>
          <el-date-picker
            v-model="search.month"
            type="month"
            class="group-plan-toolbar__month"
            placeholder="请选择月份"
            format="YYYY-MM"
            value-format="YYYY-MM"
            :clearable="false"
            :popper-class="datePopperClass"
          />
        </div>
        <div class="group-plan-toolbar__field">
          <span class="group-plan-toolbar__label">部门</span>
          <el-select
            v-model="search.departId"
            class="group-plan-toolbar__select"
            placeholder="请选择部门"
            :popper-class="selectPopperClass"
          >
            <el-option
              v-for="item in optionsDeparts"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </div>
        <div class="group-plan-toolbar__field">
          <span class="group-plan-toolbar__label">岗位</span>
          <el-select
            v-model="search.postId"
            class="group-plan-toolbar__select"
            placeholder="请选择岗位"
            :popper-class="selectPopperClass"
          >
            <el-option
              v-for="item in optionsPost"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </div>
      </div>
      <div class="group-plan-toolbar__actions">
        <el-button type="primary"  @click="handleSearch">查询</el-button>
        <el-button type="success" @click="handleCreat">生成</el-button>
        <el-button  @click="handleReload">重新生成</el-button>
      </div>
    </div>
    <div class="group-plan-chart-wrap">
      <div class="group-plan-calendar-nav">
        <el-button-group class="group-plan-calendar-nav__btns">
          <el-button @click="shiftMonth(-1)">上月</el-button>
          <el-button @click="goCurrentMonth">本月</el-button>
          <el-button @click="shiftMonth(1)">下月</el-button>
        </el-button-group>
      </div>
      <div class="group-plan-calendar">
        <div class="group-plan-calendar__head">
          <div
            v-for="label in weekLabels"
            :key="label"
            class="group-plan-calendar__head-cell"
          >
            {{ label }}
          </div>
        </div>
        <div class="group-plan-calendar__grid">
          <div
            v-for="cell in calendarCells"
            :key="cell.date"
            class="group-plan-calendar__cell"
            :class="{
              'is-other-month': !cell.inMonth,
              'is-today': cell.isToday,
            }"
          >
            <div class="group-plan-calendar__cell-title">{{ cell.title }}</div>
            <div
              v-for="(line, idx) in cell.lines"
              :key="idx"
              class="group-plan-calendar__cell-line"
            >
              {{ line.text }}
            </div>
          </div>
        </div>
      </div>
      <div v-show="chartEmpty" class="group-plan-chart__empty">
        <span class="group-plan-chart__empty-text">暂无排班数据</span>
        <span class="group-plan-chart__empty-hint">请选择条件后搜索，或点击「生成」创建排班</span>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { GetDeptLists, GetTypeLists } from '@/api/common'
import { Search, CircleCheck, RefreshRight } from '@element-plus/icons-vue'
import moment from 'moment'
import { reactive, ref, computed, onMounted } from 'vue'
import { Create, Repeated, GetSchedPlanFlows } from '@/api/schedrule'
import { ElMessage } from 'element-plus'

const selectPopperClass = 'group-plan-select-popper'
const datePopperClass = 'group-plan-datepicker-popper'
const weekLabels = ['日', '一', '二', '三', '四', '五', '六']

const search = reactive({
  month: moment().format('YYYY-MM'),
  departId: 1,
  postId: 6,
})
const optionsDeparts = ref([])
const optionsPost = ref([])
const loading = ref(false)
const chartEmpty = ref(true)
const planDataRef = ref([])

const planByDate = computed(() => {
  const map = {}
  planDataRef.value.forEach((item) => {
    const key = moment(item.slipDate).format('YYYY-MM-DD')
    map[key] = item
  })
  return map
})

const isCrossDetail = (d) =>
  d.isCross === true ||
  d.cross === true ||
  d.isSpan === true ||
  /跨/.test(String(d.shiftDetailName || ''))

const getCellTitle = (dateStr, details) => {
  const d = moment(dateStr)
  const suffix =
    details?.[0]?.shiftFunction || details?.[0]?.shiftDetailName || ''
  return suffix ? `${d.format('M月D日')}-${suffix}` : d.format('M月D日')
}

const getCellLines = (details) => {
  if (!details?.length) return []
  return details.map((d) => {
    const name = d.teamName || d.userName || '—'
    const cross = isCrossDetail(d)
    return { text: cross ? `(跨) ${name}` : name }
  })
}

const calendarCells = computed(() => {
  const month = moment(search.month, 'YYYY-MM')
  const first = month.clone().startOf('month')
  const start = first.clone().subtract(first.day(), 'days')
  const last = month.clone().endOf('month')
  const end = last.clone().add(6 - last.day(), 'days')
  const cells = []
  const cur = start.clone()

  const todayStr = moment().format('YYYY-MM-DD')

  while (cur.isSameOrBefore(end, 'day')) {
    const date = cur.format('YYYY-MM-DD')
    const inMonth = cur.month() === month.month()
    const details = planByDate.value[date]?.details || []
    cells.push({
      date,
      inMonth,
      isToday: date === todayStr,
      title: getCellTitle(date, details),
      lines: getCellLines(details),
    })
    cur.add(1, 'day')
  }
  return cells
})

const setPlanData = (valData) => {
  const list = Array.isArray(valData) ? valData : []
  planDataRef.value = list
  chartEmpty.value = !list.some((a) => (a.details || []).length > 0)
}

const shiftMonth = (delta) => {
  search.month = moment(search.month, 'YYYY-MM')
    .add(delta, 'month')
    .format('YYYY-MM')
  handleSearch()
}

const goCurrentMonth = () => {
  search.month = moment().format('YYYY-MM')
  handleSearch()
}

const handleSearch = () => {
  loading.value = true
  const params = {
    month: search.month,
    departId: search.departId || 0,
    postId: search.postId || 0,
  }
  GetSchedPlanFlows(params)
    .then((res) => {
      setPlanData(res.data)
    })
    .finally(() => {
      loading.value = false
    })
}

const handleCreat = () => {
  const params = {
    month: search.month,
    departId: search.departId || 0,
    postId: search.postId || 0,
  }
  if (!params.month) {
    ElMessage.error('请选择月份')
    return
  }
  Create(params).then((res) => {
    if (res.code === 200) {
      ElMessage.success('生成成功')
      handleSearch()
    } else {
      ElMessage.error(res.msg || '生成失败')
    }
  })
}

const handleReload = () => {
  const params = {
    month: search.month,
    departId: search.departId || 0,
    postId: search.postId || 0,
  }
  if (!params.departId) {
    ElMessage.error('请选择部门')
    return
  }
  if (!params.postId) {
    ElMessage.error('请选择岗位')
    return
  }
  Repeated(params).then((res) => {
    if (res.code === 200) {
      ElMessage.success('重新生成成功')
      handleSearch()
    } else {
      ElMessage.error(res.msg || '重新生成失败')
    }
  })
}

onMounted(() => {
  GetTypeLists('post').then((res) => {
    if (res.code === 200) {
      optionsPost.value = res.data.map((item) => ({
        value: item.id,
        label: item.typeName,
      }))
    }
  })

  GetDeptLists().then((res) => {
    if (res.code === 200) {
      optionsDeparts.value = res.data.map((item) => ({
        value: item.id,
        label: item.departName,
      }))
    }
  })

  handleSearch()
})
</script>

<style lang="less">
.group-plan-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__list {
    padding: calc(6 * 100vh / var(--design-h)) 0 calc(8 * 100vh / var(--design-h));
  }

  .el-select-dropdown__item {
    box-sizing: border-box;
    height: auto !important;
    min-height: max(32px, calc(36 * 100vh / var(--design-h)));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    color: #333333;
  }

  .el-select-dropdown__empty {
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.5;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w))
      calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }
}

.group-plan-datepicker-popper {
  font-size: calc(13 * 100vw / var(--design-w));

  .el-date-picker__header-label,
  .el-month-table td .cell {
    font-size: calc(13 * 100vw / var(--design-w));
  }
}
</style>

<style scoped lang="less">
.page-card.group-plan-page {
  box-sizing: border-box;
  margin: 1vw;
  height: calc(var(--app-page-fill-height) - 2vw);
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: var(--app-filter-bar-padding-y) var(--app-filter-bar-padding-x);
    border-radius: inherit;
  }
}

.group-plan-toolbar {
  --group-plan-toolbar-font-size: calc(13 * 100vw / var(--design-w));
  --group-plan-toolbar-control-height: calc(32 * 100vh / var(--design-h));
  --group-plan-toolbar-input-px: calc(10 * 100vw / var(--design-w));
  --group-plan-toolbar-input-py: calc(6 * 100vh / var(--design-h));
  --group-plan-toolbar-month-width: calc(160 * 100vw / var(--design-w));
  --group-plan-toolbar-select-width: calc(168 * 100vw / var(--design-w));


  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--app-filter-bar-item-gap);
  flex-shrink: 0;
  margin: calc(12 * 100vh / var(--design-h));

  &__fields {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--app-filter-bar-item-gap);
    min-width: 0;
  }

  &__field {
    display: inline-flex;
    align-items: center;
    gap: var(--app-searchbox-item-gap);
  }

  &__label {
    flex-shrink: 0;
    font-size: var(--group-plan-toolbar-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: var(--app-searchbox-label-color);
    white-space: nowrap;
  }

  &__month {
    width: var(--group-plan-toolbar-month-width);
    max-width: 100%;
  }

  &__select {
    width: var(--group-plan-toolbar-select-width);
    max-width: 100%;
  }

  &__actions {
    display: inline-flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--app-control-btn-gap);
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(28px, var(--group-plan-toolbar-control-height));
    padding: var(--group-plan-toolbar-input-py) var(--group-plan-toolbar-input-px);
    font-size: var(--group-plan-toolbar-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
  }

  :deep(.el-select__wrapper) {
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder),
  :deep(.el-select__selected-item) {
    font-size: var(--group-plan-toolbar-font-size);
    line-height: 1.5;
  }

  :deep(.el-date-editor) {
    height: max(28px, var(--group-plan-toolbar-control-height));
    font-size: var(--group-plan-toolbar-font-size);

    .el-input__wrapper {
      padding: var(--group-plan-toolbar-input-py) var(--group-plan-toolbar-input-px);
    }
  }

  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: auto !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius);

    .el-icon {
      font-size: var(--app-control-btn-icon-size);
    }
  }
}

.group-plan-chart-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: calc(320 * 100vh / var(--design-h));
  width: 100%;
  margin-top: calc(4 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(219, 237, 247, 0.95);
  border-radius: calc(8 * 100vw / var(--design-w));
  box-sizing: border-box;
  overflow: hidden;
}

.group-plan-calendar-nav {
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
  margin-bottom: calc(10 * 100vh / var(--design-h));

  &__btns {
    :deep(.el-button) {
      --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
      min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
      height: auto !important;
      padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
      font-size: var(--app-control-btn-font-size);
      line-height: 1.4;
      border-radius: 0;
    }

    :deep(.el-button:first-child) {
      border-radius: var(--app-filter-bar-radius) 0 0 var(--app-filter-bar-radius);
    }

    :deep(.el-button:last-child) {
      border-radius: 0 var(--app-filter-bar-radius) var(--app-filter-bar-radius) 0;
    }
  }
}

.group-plan-calendar {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: auto;

  &__head,
  &__grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
  }

  &__head-cell {
    padding: calc(8 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    font-size: calc(13 * 100vw / var(--design-w));
    font-weight: 500;
    line-height: 1.4;
    color: #333333;
    text-align: center;
    border-bottom: 1px solid #e8eef3;
  }

  &__cell {
    min-height: calc(96 * 100vh / var(--design-h));
    padding: calc(8 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
    text-align: center;
    border-right: 1px solid #e8eef3;
    border-bottom: 1px solid #e8eef3;
    box-sizing: border-box;
    cursor: pointer;
    transition: background-color 0.15s ease;

    &:hover {
      background-color: #ecf5ff;
    }

    &:nth-child(7n) {
      border-right: none;
    }

    &.is-other-month:not(.is-today) {
      .group-plan-calendar__cell-title,
      .group-plan-calendar__cell-line {
        color: #c0c4cc;
      }
    }

    &.is-today {
      .group-plan-calendar__cell-title,
      .group-plan-calendar__cell-line {
        color: #1890ff;
      }
    }
  }

  &__cell-title {
    margin-bottom: calc(4 * 100vh / var(--design-h));
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.45;
    color: #333333;
    word-break: break-all;
  }

  &__cell-line {
    font-size: calc(12 * 100vw / var(--design-w));
    line-height: 1.5;
    color: #333333;
    word-break: break-all;
  }
}

.group-plan-chart__empty {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(8 * 100vh / var(--design-h));
  pointer-events: none;
  background: rgba(255, 255, 255, 0.55);
}

.group-plan-chart__empty-text {
  font-size: calc(15 * 100vw / var(--design-w));
  font-weight: 500;
  color: #333333;
  line-height: 1.4;
}

.group-plan-chart__empty-hint {
  font-size: calc(13 * 100vw / var(--design-w));
  color: #909399;
  line-height: 1.5;
}
</style>
