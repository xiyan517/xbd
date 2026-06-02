<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
            <el-button class="ml-1" type="primary" @click="handleAdd()" :icon="Plus" round>添加</el-button>
            <el-button class="ml-1" type="warning" @click="handleAbandon()" :icon="Delete" round>作废</el-button>
        </el-card>
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
        <!-- 修改添加 -->
        <el-dialog
:title="dialogTitle" v-model="dialogVisible" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" fullscreen>
            <edit ref="editRef" @close-dialog="closeDialog" />
        </el-dialog>

        <!-- 详情 -->
        <el-dialog
:title="'详情'" v-model="dialogVisibleInfo" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" fullscreen>
            <info ref="infoRef" @close-dialog="closeDialog" />
        </el-dialog>
    </div>
</template>
<script setup>
import { DelHotworkApply, AbandonHotworkApply } from '@/api/safety';
import { Plus, Delete } from '@element-plus/icons-vue';
import edit from './edit.vue';
import info from './info.vue';
import moment from 'moment';
import { ElMessage, ElMessageBox } from 'element-plus';

const dialogVisible = ref(false);
const dialogVisibleInfo = ref(false);
const dialogTitle = ref('');

const editRef = ref();
const infoRef = ref();
const tablepage = ref();
// 搜索框
const SearchList = {
    quck: [
        {
            type: 'input',
            placeholder: '请输入申请单位',
            label: '申请单位',
            key: 'ApplyUnit',
        },
        {
            type: 'input',
            placeholder: '请输入动火区域',
            label: '动火区域',
            key: 'Address',
        },
        {
            type: 'input',
            placeholder: '请输入动火方式',
            label: '动火方式',
            key: 'HotWay',
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};
// table-page
const tableParams = ref({
    url: '/api/Safety/GetHotworkApply',
    listQuery: { ApplyUnit: '', Address: "", HotWay: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    toolbar: [
        { methods: 'handleInfo', name: '详情', key: 4, type: 'primary', iconame: 'svg-icon:jurs-detail' },
        { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
    ],
    columns: [
        { name: '申请编号', key: 'Code', width: '' },
        { name: '动火等级', key: 'HotLv', width: '' },
        { name: '申请单位', key: 'ApplyUnit', width: '' },
        { name: '车间名称', key: 'WorkShop', width: '' },
        { name: '动火区域', key: 'Address', width: '' },
        { name: '动火方式', key: 'HotWay', width: '' },
        { name: '状态', key: 'State', width: '' },
        {
            name: '开始时间', key: 'BeginTime', width: '', formatter: (row, index) => {
                return moment(row.BeginTime).format('YYYY-MM-DD HH:mm:ss');
            },
        },
        {
            name: '结束时间', key: 'EndTime', width: '', formatter: (row, index) => {
                return moment(row.EndTime).format('YYYY-MM-DD HH:mm:ss');
            },
        },
        {
            name: '申请时间', key: 'CreateDate', width: '', formatter: (row, index) => {
                return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss');
            },
        },
        { name: '申请人', key: 'ApplyName', width: '' },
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
    dialogTitle.value = '新增动火申请';
    dialogVisible.value = true;
    nextTick(() => {
        editRef.value.initEdit();
    });
};

// 作废
const handleAbandon = () => {
    let row = tablepage.value.SelectRow;
    if (row.State == "已作废") return ElMessage.warning('单据已作废无需重复操作');
    // console.log('row', row);
    ElMessageBox.confirm(`确定要执行作废操作吗？`, '是否继续?', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
    }).then(async () => {
        await AbandonHotworkApply(row.Id).then((res) => {
            if (res.code == 200) {
                ElMessage.success('作废成功!');
                reloadTable();
            } else {
                ElMessage.error(res.msg);
            }
        });
    }).catch(() => {
        ElMessage({
            type: 'info',
            message: '取消操作！',
        });
    });
}
const myMethods = {
    // 修改
    handleEdit(row) {
        // console.log('handleEdit', row);
        if (row.State != "申请中")
            return ElMessage.warning('只有状态为申请中的单据可进行修改操作！！');

        dialogTitle.value = '修改申请';
        dialogVisible.value = true;
        nextTick(() => {
            editRef.value.initEdit(row.Id);
        });
    },
    // 删除
    handleDel(row) {
        console.log('handleDel', row);
        if (row.State != "申请中")
            return ElMessage.warning('只有状态为申请中的单据可删除!!');

        DelHotworkApply(row.Id).then((res) => {
            if (res.code === 200) {
                ElMessage.success('删除成功');
            } else {
                ElMessage.error('删除失败' + res.msg);
            }
            reloadTable();
        });
    },
    handleInfo(row) {
        dialogVisibleInfo.value = true
        nextTick(() => {
            infoRef.value.init(row.Id, false);
        });
    },
};

const closeDialog = () => {
    dialogVisible.value = false;
    dialogVisibleInfo.value = false;
    reloadTable();
};
</script>
<style></style>