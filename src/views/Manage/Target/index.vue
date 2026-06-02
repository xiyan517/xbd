<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
            <el-button class="ml-1" type="primary" @click="handleAdd()" :icon="Plus" round>添加</el-button>
        </el-card>
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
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
import { DelManageyTarget } from '@/api/manage';
import { Plus } from '@element-plus/icons-vue';
import edit from './edit.vue';
import { ElMessage } from 'element-plus';

const dialogVisible = ref(false);
const dialogTitle = ref('');

const editRef = ref();
const tablepage = ref();
// 搜索框
const SearchList = {
    quck: [
        { type: 'yearpick', label: '', key: 'DateYear', isclarable: false, default: moment().format("YYYY") },
    ],
};
// table-page
const tableParams = ref({
    url: '/api/Manage/GetTargetPage',
    listQuery: { DateYear: moment().format("YYYY") },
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
        { name: '计划入洗量(吨)', key: 'PlanRx', width: '' },
        { name: '实际入洗量(吨)', key: 'PracticalRx', width: '' },
        { name: '计划吨煤加工费(元/吨)', key: 'PlanProcesPrice', width: '' },
        { name: '实际吨煤加工费(元/吨)', key: 'PracticalProcesPrice', width: '' },
        { name: '计划利润(元)', key: 'PlanProfit', width: '' },
        { name: '实际利润(元)', key: 'PracticalProfit', width: '' },
        { name: '销售成本(元)', key: 'SalesRevenue', width: '' },
        { name: '降低措施', key: 'Remark', width: '' },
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
    tableParams.value.listQuery = { ...data }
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
    dialogTitle.value = '新增经营指标';
    dialogVisible.value = true;
    nextTick(() => {
        editRef.value.initEdit();
    });
};

const myMethods = {
    // 修改
    handleEdit(row) {
        dialogTitle.value = '修改经营指标';
        dialogVisible.value = true;
        nextTick(() => {
            editRef.value.initEdit(row);
        });
    },
    // 删除
    handleDel(row) {
        DelManageyTarget(row.Id).then((res) => {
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
</script>
<style></style>