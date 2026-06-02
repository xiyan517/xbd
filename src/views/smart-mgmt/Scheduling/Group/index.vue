<template>
    <el-card shadow="never" class="page-card">
      <div class="sched-group-header">
        <SearchBox class="sched-group-header__search" @search="search" :searchList="SearchList" />
        <div class="sched-group-header__actions">
          <el-button
            type="primary"
            class="sched-group-add-btn"
            :icon="Plus"
            @click="handleDialogValue()"
          />
        </div>
      </div>
      <TablePage
        ref="tablepage"
        class="page-card__table"
        :tableParams="tableParams"
        @button-handle="handleButtonEvent"
        @switch-change="handleSwitchChange"
      />
    </el-card>
    <AddDialog v-if="dialogVisible" v-model="dialogVisible" @init-group-list="reloadTable" />
    <EditDialog
v-if="dialogVisibleEdit" v-model="dialogVisibleEdit" :dialogTableVal="dialogTableVal"
      :isDetail="isDetail" />
</template>
<script setup>
import { Plus } from '@element-plus/icons-vue';
import AddDialog from './component/adddialog.vue';
import EditDialog from './component/editdialog.vue';
import { Update, Del } from '@/api/group.js';
import moment from 'moment';
import { nextTick,ref } from 'vue';
import { ElMessage } from 'element-plus';

const dialogVisibleEdit = ref(false);
const dialogVisible = ref(false);
const dialogTableVal = ref({});
const isDetail = ref(false)
const tablepage = ref();
// 搜索框
const SearchList = {
  quck: [
    {
      type: 'input',
      placeholder: '请输入班组名称',
      label: '班组名称',
      key: 'teamName',
    },
  ],
};
// table-page
const tableParams = ref({
  url: '/api/Team/GetTeams',
  listQuery: { teamName: '' },
  toolbar: [
    { methods: 'handleDetail', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' },
    { methods: 'handleEdit', name: '编辑', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
  ],
  columns: [
    { name: '所属部门', key: 'departName', width: '' },
    { name: '班组名称', key: 'teamName', width: '' },
    { name: '班组长', key: 'userName', width: '' },
    { name: '启用', key: 'isActive', width: '', switch: 'true' }
  ],
});

// 搜索按钮回调事件
function search(data) {
  console.log('search', data);
  tableParams.value.listQuery = {
    teamName: data.teamName,
  };
  reloadTable();
}

// 刷新页面
const reloadTable = () => {
  nextTick(() => {
    tablepage.value.reloadTable();
  });
};
// 按钮回调事件
const handleButtonEvent = (row, methods) => {
  console.log('handleButtonEvent------->', row, methods);
  if (myMethods[methods] && typeof myMethods[methods] === 'function') {
    myMethods[methods](row);
  } else {
    console.error(` ${methods} 方法未定义！`);
  }
  // ['handleEdit'](row)
};

//开关切换
const handleSwitchChange = async (row) => {
  console.log('handleSwitchChange------->', row);
  // 创建新的参数对象
  const params = {
    id: row.id,
    departId: row.departId,
    teamName: row.teamName,
    teamLeader: row.teamLeader,
    isActive: row.isActive,
    details: [{ userId: 0 }]
  };
  await Update(params).then(res => {
    if (res.code === 200) {
      ElMessage.success('操作成功')
    } else {
      ElMessage.error('操作失败' + res.msg)
    }
  }).catch(err => {
    ElMessage.error('操作失败')
    console.error(err);
  })
}

// 添加
const handleDialogValue = () => {
  dialogVisible.value = true;
};

const myMethods = {

  handleEdit(row) {
    isDetail.value = false
    dialogTableVal.value = JSON.parse(JSON.stringify(row));
    // console.log('row', row);
    dialogVisibleEdit.value = true;
  },
  handleDetail(row) {
    isDetail.value = true
    dialogTableVal.value = JSON.parse(JSON.stringify(row));
    // console.log('row', row);
    dialogVisibleEdit.value = true;
  },
  handleDel(row) {
    Del(row.id).then((res) => {
      if (res.code === 200) {
        ElMessage.success('删除成功');
      } else {
        ElMessage.error('删除失败' + res.msg);
      }
      reloadTable();
    });
  }
}

</script>
<style scoped lang="less">
.page-card{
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
    border-radius: inherit;
  }

  .sched-group-header__search {
    width: 100%;
    height: auto;
    min-height: 0;
    flex: none;
  }

  .page-card__table,
  :deep(.v-tablepage) {
    flex: 1;
    min-height: 0;
  }
}

.sched-group-header {
  flex-shrink: 0;
  width: 100%;
  margin-bottom: calc(12 * 100vh / var(--design-h));

  &__search {
    width: 100%;
  }

  &__actions {
    display: flex;
    align-items: center;
    margin-top: calc(12 * 100vh / var(--design-h));
  }
}

/* 仅图标：正方形主按钮（边长与筛选栏控件高度一致，内边距留白） */
.sched-group-add-btn {
  --sched-group-add-btn-size: max(
    var(--app-control-btn-min-height-px),
    var(--app-control-btn-height)
  );
  --sched-group-add-btn-inset: calc(4 * 100vw / var(--design-w));

  box-sizing: border-box;
  width: var(--sched-group-add-btn-size) !important;
  height: var(--sched-group-add-btn-size) !important;
  min-width: var(--sched-group-add-btn-size) !important;
  padding: var(--sched-group-add-btn-inset) !important;
  border-radius: var(--app-filter-bar-radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;

  :deep(.el-icon) {
    margin: 0;
    font-size: var(--app-control-btn-icon-size);
  }
}
</style>