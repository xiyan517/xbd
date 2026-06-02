<template>
  <el-card shadow="never" class="page-card types-page">
    <el-tabs
      v-model="editableTabsValue"
      class="types-tabs"
      addable
      @edit="handleTabsAdd"
    >
      <template #add-icon>
        <Plus class="types-tab-add-icon" />
      </template>
      <el-tab-pane
        v-for="(item, index) in editableTabs"
        :key="index"
        :label="item.title"
        :name="item.name"
      >
        <div class="types-table-wrap">
          <el-table class="types-table" :data="item.contentList" height="100%" border stripe>
            <el-table-column type="index" align="center" width="70" label="序号" />
            <el-table-column prop="Type" label="类型" align="center" min-width="120" />
            <el-table-column prop="TypeCode" label="编码" align="center" min-width="140">
              <template #default="scope">
                <el-input
                  v-if="scope.row.IsShow"
                  v-model="scope.row.TypeCode"
                  placeholder="请输入编码"
                />
                <span v-else class="types-table__text">{{ scope.row.TypeCode }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="TypeName" label="名称" align="center" min-width="140">
              <template #default="scope">
                <el-input
                  v-if="scope.row.IsShow"
                  v-model="scope.row.TypeName"
                  placeholder="请输入名称"
                />
                <span v-else class="types-table__text">{{ scope.row.TypeName }}</span>
              </template>
            </el-table-column>
            <el-table-column fixed="right" align="center" width="120" label="操作">
              <template #header>
                <el-button type="primary" class="types-row-add-btn" :icon="Plus" @click="AddType" />
              </template>
              <template #default="scope">
                <el-button
                  v-if="!scope.row.IsShow"
                  type="primary"
                  class="types-row-action-btn"
                  :icon="Edit"
                  circle
                  plain
                  @click="scope.row.IsShow = true"
                />
                <el-button
                  v-else
                  type="success"
                  class="types-row-action-btn"
                  :icon="CircleCheck"
                  circle
                  plain
                  @click="SaveTypes(scope.row)"
                />
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>
  </el-card>
</template>

<script setup>
import { Plus, Edit, CircleCheck } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { SaveTypesData, GetAllTypesList } from '@/api/type'

const editableTabs = ref([])
const editableTabsValue = ref('')

const handleTabsAdd = () => {
  ElMessageBox.prompt('请输入标签名称', '添加标签', {
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  })
    .then(({ value }) => {
      if (!value) {
        return ElMessage.warning('请填写标签名称')
      }
      if (editableTabs.value.findIndex((item) => item.title === value) >= 0) {
        return ElMessage.warning('标签名称已存在')
      }
      editableTabs.value.push({
        title: value,
        name: value,
        contentList: [{ TypeName: 'TypeName', TypeCode: 'TypeCode', Type: value, IsShow: true }]
      })
      editableTabsValue.value = editableTabs.value[editableTabs.value.length - 1].name
    })
    .catch(() => {
      ElMessage.info('已取消')
    })
}

const SaveTypes = (row) => {
  if (!row.TypeCode || !row.TypeName) {
    return ElMessage.warning('请输入类型名称和类型代码')
  }
  SaveTypesData(row).then((res) => {
    if (res.code === 200) {
      ElMessage.success('保存成功')
    } else {
      ElMessage.error('保存失败' + res.msg)
    }
    row.IsShow = false
  })
}

const AddType = () => {
  const index = editableTabs.value.findIndex((item) => item.name === editableTabsValue.value)
  if (index < 0) return
  editableTabs.value[index].contentList.push({
    TypeName: '',
    TypeCode: '',
    Type: editableTabs.value[index].name,
    IsShow: true
  })
}

onMounted(() => {
  GetAllTypesList().then((res) => {
    const data = JSON.parse(res.data)
    editableTabs.value = data
    editableTabsValue.value = data[0]?.name ?? ''
  })
})
</script>

<style scoped lang="less">
@import url('../../../styles/button.less');
@import url('../../../styles/element.less');

.page-card.types-page {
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
    padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    border-radius: inherit;
    overflow: hidden;
  }
}

.types-tabs {
  --types-page-font-size: var(--app-filter-control-font-size);
  --types-page-text-color: var(--app-list-table-text-color, #333333);

  display: grid;
  grid-template-rows: auto 1fr;
  grid-template-columns: 1fr;
  height: 100%;
  overflow: hidden;
  color: var(--types-page-text-color);
  border: 1px solid var(--app-list-table-border-color);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: var(--app-list-table-row-bg);

  :deep(.el-tabs__header) {
    grid-row: 1;
    margin: 0;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) 0;
    background: var(--app-list-table-header-bg);
    border-bottom: 1px solid var(--app-list-table-border-color);
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background: var(--app-list-table-border-color);
  }

  :deep(.el-tabs__item) {
    height: max(34px, calc(38 * 100vh / var(--design-h)));
    padding: 0 calc(16 * 100vw / var(--design-w));
    color: var(--types-page-text-color);
    font-size: var(--types-page-font-size);
    font-weight: 500;
    line-height: max(34px, calc(38 * 100vh / var(--design-h)));
  }

  :deep(.el-tabs__item.is-active) {
    color: var(--el-color-primary);
  }

  :deep(.el-tabs__active-bar) {
    height: calc(2 * 100vh / var(--design-h));
  }

  :deep(.el-tabs__new-tab) {
    --types-tab-add-size: max(
      var(--app-control-btn-min-height-px),
      var(--app-control-btn-height)
    );

    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--types-tab-add-size) !important;
    height: var(--types-tab-add-size) !important;
    margin: 0 calc(4 * 100vw / var(--design-w));
    padding: calc(4 * 100vw / var(--design-w));
    border: none;
    border-radius: var(--app-filter-bar-radius);
    background: var(--el-color-success);
    color: #fff;
    transition: opacity 0.15s ease;

    &:hover {
      opacity: 0.88;
      background: var(--el-color-success);
      color: #fff;
    }

    .types-tab-add-icon {
      width: var(--app-control-btn-icon-size);
      height: var(--app-control-btn-icon-size);
    }
  }

  :deep(.el-tabs__content) {
    grid-row: 2;
    min-height: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    overflow: hidden;
  }

  :deep(.el-tab-pane) {
    height: 100%;
    overflow: hidden;
  }
}

.types-table-wrap {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid var(--app-list-table-border-color);
  background: var(--app-list-table-row-bg);
}

.types-table {
  width: 100%;
  height: 100%;
  color: var(--app-list-table-text-color, #333333);
  .app-list-table();

  :deep(.el-table) {
    width: 100% !important;
    height: 100% !important;
    background: transparent;
  }

  :deep(.el-table__header th.el-table__cell),
  :deep(.el-table__body td.el-table__cell) {
    color: var(--app-list-table-text-color, #333333) !important;
  }

  :deep(.el-table .cell) {
    line-height: 1.4;
  }

  :deep(.el-table__fixed-right) {
    box-shadow: none;
  }

  :deep(.el-input__wrapper) {
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
    font-size: var(--app-control-input-font-size);
    border-radius: var(--app-filter-bar-radius);
  }

  :deep(.el-input__inner) {
    color: var(--app-list-table-text-color, #333333);
    font-size: var(--app-control-input-font-size);
  }

  &__text {
    color: var(--app-list-table-text-color, #333333);
    line-height: 1.4;
  }
}

.types-row-add-btn {
  .btn-icon-square();
}

.types-row-action-btn {
  :deep(.el-icon) {
    font-size: max(14px, calc(15 * 100vw / var(--design-w)));
  }
}
</style>
