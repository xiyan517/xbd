<template>

  <el-card shadow="never" class="page-card">

    <div class="sched-shift-header">

      <SearchBox class="sched-shift-header__search" @search="search" :searchList="SearchList" />

      <div class="sched-shift-header__actions">

        <el-button

          type="primary"

          class="sched-shift-add-btn"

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

  <AddDialog

    v-if="dialogVisible"

    v-model="dialogVisible"

    :dialogTableVal="dialogTableVal"

    :dialogTitle="dialogTitle"

    :isDetail="isDetail"

    @init-list="reloadTable"

  />

</template>

<script setup>

import { Plus } from '@element-plus/icons-vue';

import moment from 'moment';

import { nextTick, ref } from 'vue';

import { ElMessage } from 'element-plus';

import AddDialog from './component/adddialog.vue';

import { Update, Del } from '@/api/shift'



const dialogVisible = ref(false);

const dialogTableVal = ref({});

const dialogTitle = ref('');

const isDetail = ref(false)



const tablepage = ref();



const SearchList = {

  quck: [

    {

      type: 'input',

      placeholder: '请输入班制名称',

      label: '班制名称',

      key: 'shiftName',

    },

  ],

};



const tableParams = ref({

  url: '/api/Shift/GetShifts',

  listQuery: { shiftName: '' },

  toolbar: [

    { methods: 'handleDetail', name: '详情', key: 2, type: 'primary', iconame: 'svg-icon:jurs-detail' },

    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },

    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },

  ],

  columns: [

    { name: '班制名称', key: 'shiftName', width: '' },

    { name: '班次数量', key: 'shiftCount', width: '' },

    { name: '最后修改人', key: 'updateAccountId', width: '' },

    {

      name: '最后修改时间',

      key: 'updateTime',

      width: '',

      formatter: (row) => moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss'),

    },

    { name: '启用', key: 'isActive', width: '', switch: 'true' },

  ],

});



function search(data) {

  tableParams.value.listQuery = {

    shiftName: data.shiftName,

  };

  reloadTable();

}



const reloadTable = () => {

  nextTick(() => {

    tablepage.value.reloadTable();

  });

};



const handleButtonEvent = (row, methods) => {

  if (myMethods[methods] && typeof myMethods[methods] === 'function') {

    myMethods[methods](row);

  } else {

    console.error(` ${methods} 方法未定义！`);

  }

};



const handleSwitchChange = async (row) => {

  const params = {

    id: row.id,

    shiftName: row.shiftName,

    shiftCount: row.shiftCount,

    isActive: row.isActive,

    details: [],

  };

  await Update(params)

    .then((res) => {

      if (res.code === 200) {

        ElMessage.success('操作成功')

      } else {

        ElMessage.error('操作失败' + res.msg)

      }

    })

    .catch((err) => {

      ElMessage.error('操作失败')

      console.error(err);

    })

}



const handleDialogValue = () => {

  isDetail.value = false

  dialogTitle.value = '新增班制';

  dialogTableVal.value = {};

  dialogVisible.value = true;

};



const myMethods = {

  handleEdit(row) {

    isDetail.value = false

    dialogTitle.value = '编辑班制';

    dialogTableVal.value = JSON.parse(JSON.stringify(row));

    dialogVisible.value = true;

  },

  handleDetail(row) {

    isDetail.value = true

    dialogTitle.value = '班制详情';

    dialogTableVal.value = JSON.parse(JSON.stringify(row));

    dialogVisible.value = true;

  },

  async handleDel(row) {

    await Del(row.id).then((res) => {

      if (res.code === 200) {

        ElMessage.success('删除成功');

      } else {

        ElMessage.error('删除失败' + res.msg);

      }

      reloadTable();

    });

  },

}

</script>



<style scoped lang="less">

.page-card {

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



  .sched-shift-header__search {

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



.sched-shift-header {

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



.sched-shift-add-btn {

  --sched-shift-add-btn-size: max(

    var(--app-control-btn-min-height-px),

    var(--app-control-btn-height)

  );

  --sched-shift-add-btn-inset: calc(4 * 100vw / var(--design-w));



  box-sizing: border-box;

  width: var(--sched-shift-add-btn-size) !important;

  height: var(--sched-shift-add-btn-size) !important;

  min-width: var(--sched-shift-add-btn-size) !important;

  padding: var(--sched-shift-add-btn-inset) !important;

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

