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
        <Dialog
:title="dialogTitle" v-model="dialogVisible" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" width="400px">
            <edit ref="editRef" @close-dialog="closeDialog" />
        </Dialog>

        <!-- 详情 -->
        <el-dialog
:title="'详情'" v-model="dialogVisibleInfo" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" fullscreen>
            <info ref="infoRef" @close-dialog="closeDialog" />
        </el-dialog>
    </div>
</template>
<script setup>
import { Dialog } from '@/components/Dialog'
import { DelHiddenDangerApply, AbandonHiddenDangerApply } from '@/api/safety';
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
            placeholder: '请输入设备名称',
            label: '设备',
            key: 'Equipment',
        }, {
            type: 'select',
            placeholder: '请选择风险类型',
            label: '类型',
            key: 'DangerType',
            options: [
                { label: '低风险', value: '低风险' },
                { label: '中等风险', value: '中等风险' },
                { label: '高风险', value: '高风险' },
                { label: '重大风险', value: '重大风险' },
            ]
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};
// table-page
const tableParams = ref({
    url: '/api/Safety/GetHiddenDangerApply',
    listQuery: { Equipment: '', DangerType: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    toolbar: [
        { methods: 'handleInfo', name: '详情', key: 4, type: 'primary', iconame: 'svg-icon:jurs-detail' },
        { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
    ],
    columns: [
        { name: '编号', key: 'Code', width: '' },
        { name: '风险等级', key: 'DangerType', width: '' },
        { name: '排查类型', key: 'Way', width: '' },
        { name: '设备名称', key: 'Equipment', width: '' },
        { name: '状态', key: 'State', width: '' },
        { name: '隐患位置', key: 'DangerAddress', width: '' },
        { name: '隐患信息', key: 'HazardInfo', width: '' },
        // { name: '备注', key: 'Remark', width: '' },
        { name: '申请人', key: 'CreateName', width: '' },
        {
            name: '申请时间',
            key: 'CreateDate',
            width: '',
            formatter: (row, index) => {
                return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss');
            },
        },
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
    dialogTitle.value = '新增申请';
    dialogVisible.value = true;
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
        await AbandonHiddenDangerApply(row.Id).then((res) => {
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
            editRef.value.initEdit(row);
        });
    },
    // 删除
    handleDel(row) {
        console.log('handleDel', row);
        if (row.State != "申请中")
            return ElMessage.warning('只有状态为申请中的单据可删除!!');

        DelHiddenDangerApply(row.Id).then((res) => {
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