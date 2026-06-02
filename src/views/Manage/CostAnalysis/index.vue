<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
      <el-button class="ml-1" type="primary" @click="handleAdd()" :icon="Plus" round>添加</el-button>
    </el-card>
    <div class="mt-1">
      <el-row :gutter="20">
        <el-col :span="4">
          <el-card :style="{ height: windowHeight + 'px' }">
            <el-tree
:highlight-current="true" :default-expand-all="true" style="max-width: 600px" :data="dataTree"
              :props="{
                children: 'children',
                label: 'label',
              }" @node-click="handleNodeClick">
              <template #default="{ node }">
                <div class="font-size-4 font-bold">{{ node.label }}</div>
              </template>
            </el-tree>
          </el-card>
        </el-col>
        <el-col :span="20">
          <el-card>
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
          </el-card>
        </el-col>
      </el-row>
    </div>
    <!-- 修改添加 -->
    <Dialog
:title="dialogTitle" v-model="dialogVisible" :close-on-click-modal="false" :destroy-on-close="true"
      :append-to-body="true" width="520px">
      <edit ref="editRef" @close-dialog="closeDialog" />
    </Dialog>
  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import moment from 'moment';
import { GetCostAnalysisTree, DelCostAnalysis } from '@/api/manage';
import { ElRow, ElCol, ElTree } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import edit from './edit.vue';

const selectNode = ref('全部');
const tablepage = ref();
const dialogTitle = ref('');
const dialogVisible = ref(false);
const editRef = ref();
const windowHeight = window.innerHeight - 283;
// 搜索框
const SearchList = {
  quck: [
    { type: 'yearpick', label: '', key: 'DateYear', isclarable: false, default: moment().format("YYYY") },
  ],
};

// table-page
const tableParams = ref({
  url: '/api/Manage/GetCostAnalysisPage',
  listQuery: { CostType: "全部", DateYear: moment().format("YYYY") },
  toolbar: [
    { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
    { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
  ],
  columns: [
    {
      name: '月份', key: 'Month', width: '', formatter: (row, index) => {
        return moment(row.Month).format('MM') + '月';
      },
    },
    { name: '类型', key: 'CostType', width: '' },
    { name: '金额(元)', key: 'Money', width: '' },
    { name: '备注', key: 'Remark', width: '' },
    {
      name: '创建时间', key: 'CreateDate', width: '', formatter: (row, index) => {
        return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    { name: '创建人', key: 'UserName', width: '' },
  ],
});


// 搜索按钮回调事件
function search(data) {
  console.log('search', data);
  tableParams.value.listQuery = { CostType: selectNode.value, ...data }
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
// 添加
const handleAdd = () => {
  dialogTitle.value = '新增成本';
  dialogVisible.value = true;
  nextTick(() => {
    editRef.value.initEdit();
  });
};

const myMethods = {
  // 修改
  handleEdit(row) {
    dialogTitle.value = '修改成本';
    dialogVisible.value = true;
    nextTick(() => {
      editRef.value.initEdit(row);
    });
  },
  // 删除
  handleDel(row) {
    DelCostAnalysis(row.Id).then((res) => {
      if (res.code === 200) {
        ElMessage.success('删除成功');
      } else {
        ElMessage.error('删除失败' + res.msg);
      }
      reloadTable();
    });
  },
};

const closeDialog = () => {
  dialogVisible.value = false;
  reloadTable();
};
// 选择节点
const handleNodeClick = (data) => {
  selectNode.value = data.label
  tableParams.value.listQuery.CostType = data.label
  reloadTable()
}

const dataTree = ref([
  {
    label: '全部',
    children: [

    ],
  },
])

onMounted(() => {
  GetCostAnalysisTree().then(res => {
    console.log(res);
    let data = JSON.parse(res.data)
    dataTree.value[0].children = data.map(el => { return { label: el.TypeName } })
  })
});
</script>

<style></style>