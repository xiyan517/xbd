<template>
    <div class="em-input-table">
        <el-table
            v-loading="tableLoading"
            class="em-input-table__table"
            :data="dataList"
            border
            :stretch="true"
        >
            <el-table-column label="序号" align="center" fixed width="80" type="index" />
            <el-table-column
                v-for="(th, key) in columns"
                :key="key"
                :prop="th.key"
                :label="th.name"
                :sortable="th.sort === undefined ? false : th.sort"
                :fixed="th.fixed === undefined ? false : th.fixed"
                :width="th.width"
                :min-width="th.minwidth == null ? 200 : th.minwidth"
                :align="th.align === undefined ? 'center' : th.align"
            >
                <template #default="scope">
                    <div v-if="th.InType == 'input'" class="em-input-table__cell">
                        <el-input v-model="scope.row[th.key]" class="em-input-table__control" placeholder="" />
                    </div>
                    <div v-else-if="th.InType == 'inputNum'" class="em-input-table__cell">
                        <el-input-number
                            v-model="scope.row[th.key]"
                            class="em-input-table__control em-input-table__control--number"
                            controls-position="right"
                            placeholder=""
                        />
                    </div>
                    <div v-else-if="th.InType == 'date'" class="em-input-table__cell">
                        <el-date-picker
                            v-model="scope.row[th.key]"
                            class="em-input-table__control"
                            type="date"
                            placeholder="请选择日期"
                            value-format="YYYY-MM-DD"
                        />
                    </div>
                    <div v-else-if="th.InType == 'dateTime'" class="em-input-table__cell">
                        <el-date-picker
                            v-model="scope.row[th.key]"
                            class="em-input-table__control"
                            type="date"
                            placeholder="请选择时间"
                            value-format="YYYY-MM-DD HH:mm:ss"
                        />
                    </div>
                    <div v-else class="em-input-table__cell em-input-table__cell--text">
                        {{ scope.row[th.key] }}
                    </div>
                </template>
            </el-table-column>
            <el-table-column
                :fixed="'right'"
                label="操作"
                align="center"
                width="calc(72 * 100vw / var(--design-w))"
            >
                <template #header>
                    <el-button type="primary" :icon="Plus" circle class="em-input-table__tool-btn" @click="handleAdd()" />
                </template>
                <template #default="scope">
                    <el-button type="danger" :icon="Delete" circle plain class="em-input-table__tool-btn" @click="handleDel(scope.$index)" />
                </template>
            </el-table-column>
        </el-table>
    </div>
</template>

<script setup lang="ts">
import { Plus, Delete } from '@element-plus/icons-vue'

defineOptions({
    name: "InputTable",
    inheritAttrs: false,
});

const props = defineProps({
    tableDataList: {
        type: Array,
        default: () => []
    },
    tableColumns: {
        type: Array,
        default: () => []
    },
    stripe: {
        type: Boolean,
        default: false
    }
});

/*** 页面基本数据 ***/
var columns = ref([]) as any // 列表数据列表
var dataList = ref([]) as any // 访问后的数据
var tableLoading = ref(false) // 加载状态

// 初始化表格
function createTable() {
  dataList.value = (props.tableDataList || []) as any
  columns.value = (props.tableColumns || []) as any
}

// 加载数据
onMounted(() => {
  createTable()
});

/** 返回数组数据 */
function GetDataList() {
    console.log("GetDataList-->", dataList.value);
    let arr = [] as any
    for (let item of dataList.value) {
        for (let el of columns.value) {
            if (el.required && item[el.key]) {
                arr.push(item)
            }
        }
    }
    console.log("return", arr)
    return arr
}

/** 刪除行 */
function handleDel(index: number) {
    dataList.value.splice(index, 1)
}

function handleAdd() {
    let addRow = {} as any
    for (const el of columns.value) {
        addRow[el.key] = ''
    }
    dataList.value.push(addRow)
}

function reload() {
    console.log("reload", props.tableDataList);
    dataList.value = (props.tableDataList || []) as any
}
// 输出组件的方法，让外部组件可以调用
defineExpose({
    GetDataList,
    reload
})
</script>

<style scoped lang="less">
.em-input-table {
  width: 100%;
  --em-input-table-tool-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --em-input-table-tool-icon-size: var(--app-control-btn-icon-size);

  &__tool-btn {
    box-sizing: border-box;
    width: var(--em-input-table-tool-btn-size) !important;
    height: var(--em-input-table-tool-btn-size) !important;
    min-width: var(--em-input-table-tool-btn-size) !important;
    padding: calc(4 * 100vw / var(--design-w)) !important;
    display: inline-flex;
    align-items: center;
    justify-content: center;

    :deep(.el-icon) {
      margin: 0;
      font-size: var(--em-input-table-tool-icon-size);
    }
  }

  &__table {
    width: 100%;

    :deep(.el-table) {
      --el-table-border-color: var(--el-border-color-lighter);
      --el-table-header-bg-color: var(--app-list-table-header-bg, #f5f8fc);
      --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg, #f5f9ff);
    }

    :deep(.el-table__header-wrapper .el-table__cell) {
      background-color: var(--app-list-table-header-bg, #f5f8fc) !important;
      color: var(--app-section-title-color, #303133) !important;
      font-weight: var(--app-section-title-font-weight, 600);
      font-size: var(--app-filter-control-font-size);
      padding: var(--app-list-table-cell-padding-y, calc(10 * 100vh / var(--design-h)))
        var(--app-list-table-cell-padding-x, calc(12 * 100vw / var(--design-w)));
    }

    :deep(.el-table__body .el-table__cell) {
      padding: 0;
      font-size: var(--app-filter-control-font-size);
    }
  }

  &__cell {
    padding: calc(6 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));

    &--text {
      color: var(--el-text-color-regular);
    }
  }

  &__control {
    width: 100%;

    &--number {
      width: 100%;

      :deep(.el-input__wrapper) {
        padding-left: calc(8 * 100vw / var(--design-w));
        padding-right: calc(8 * 100vw / var(--design-w));
      }
    }
  }
}
</style>
