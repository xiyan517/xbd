<template>

  <el-card shadow="never" class="page-card">

    <div class="sched-rule-header">

      <SearchBox class="sched-rule-header__search" @search="search" :searchList="SearchList" />

      <div class="sched-rule-header__actions">

        <el-button

          type="primary"

          class="sched-rule-add-btn"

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

    />

  </el-card>

  <MyDialog

    v-if="dialogVisible"

    v-model="dialogVisible"

    :dialogTitle="dialogTitle"

    :dialogTableVal="dialogTableVal"

    :isDetail="isDetail"

    @init-list="reloadTable"

  />

</template>

<script setup>

import { Plus } from '@element-plus/icons-vue';

import moment from 'moment';

import { nextTick, onMounted, computed, ref } from 'vue';

import { ElMessage } from 'element-plus';

import { GetDeptLists, GetTypeLists } from '@/api/common'

import { DelSchedRule } from '@/api/shcedrule'

import MyDialog from './component/dialog.vue'



const postOptions = ref([])

const deptOptions = ref([])

const dialogVisible = ref(false);

const dialogTableVal = ref({});

const dialogTitle = ref('')

const isDetail = ref(false)



const tablepage = ref();



const SearchList = computed(() => ({

  quck: [

    {

      type: 'select',

      placeholder: '请选择部门',

      label: '部门名称',

      key: 'departId',

      isclarable: true,

      options: deptOptions.value,

    },

    {

      type: 'select',

      placeholder: '请选择岗位',

      label: '岗位名称',

      key: 'postIds',

      isclarable: true,

      options: postOptions.value,

    },

  ],

}));



const tableParams = ref({

  url: '/api/SchedRule/GetSchedRuleSubs',

  listQuery: { departId: '', postIds: '' },

  toolbar: [

    { methods: 'handleDetail', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' },

    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },

    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },

  ],

  columns: [

    { name: '部门', key: 'departName', width: '' },

    { name: '岗位', key: 'postName', width: '' },

    { name: '所选班制', key: 'shiftName', width: '' },

    { name: '轮换类型', key: 'ruleType', width: '' },

    { name: '最后修改人', key: 'updateAccountId', width: '' },

    {

      name: '最后修改时间',

      key: 'updateTime',

      width: '',

      formatter: (row) => moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss'),

    },

  ],

});



function search(data) {

  tableParams.value.listQuery = {

    departId: data.departId,

    postIds: data.postIds,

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



const handleDialogValue = () => {

  isDetail.value = false

  dialogTitle.value = '新增排班规则';

  dialogTableVal.value = {}

  dialogVisible.value = true;

};



const myMethods = {

  handleEdit(row) {

    isDetail.value = false

    dialogTitle.value = '编辑排班规则';

    dialogTableVal.value = JSON.parse(JSON.stringify(row));

    dialogVisible.value = true;

  },

  handleDetail(row) {

    isDetail.value = true

    dialogTitle.value = '排班详情';

    dialogTableVal.value = JSON.parse(JSON.stringify(row));

    dialogVisible.value = true;

  },

  async handleDel(row) {

    await DelSchedRule(row.id).then((res) => {

      if (res.code === 200) {

        ElMessage.success('删除成功');

      } else {

        ElMessage.error('删除失败 ' + res.msg);

      }

      reloadTable();

    });

  },

}



const PostListFun = async () => {

  await GetTypeLists('post').then(res => {

    if (res.code === 200) {

      postOptions.value = res.data.map(item => ({

        label: item.typeName,

        value: item.id.toString(),

      }))

    } else {

      console.error(res.msg)

    }

  }).catch(err => console.error(err))

}



const DeptListFun = async () => {

  await GetDeptLists().then(res => {

    if (res.code === 200) {

      deptOptions.value = res.data.map(item => ({

        label: item.departName,

        value: item.id.toString(),

      }))

    } else {

      console.error(res.msg)

    }

  }).catch(err => console.error(err))

}



onMounted(() => {

  PostListFun()

  DeptListFun()

})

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



  .sched-rule-header__search {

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



.sched-rule-header {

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



.sched-rule-add-btn {

  --sched-rule-add-btn-size: max(

    var(--app-control-btn-min-height-px),

    var(--app-control-btn-height)

  );

  --sched-rule-add-btn-inset: calc(4 * 100vw / var(--design-w));



  box-sizing: border-box;

  width: var(--sched-rule-add-btn-size) !important;

  height: var(--sched-rule-add-btn-size) !important;

  min-width: var(--sched-rule-add-btn-size) !important;

  padding: var(--sched-rule-add-btn-inset) !important;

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

