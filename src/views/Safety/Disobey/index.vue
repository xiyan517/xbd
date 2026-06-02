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
import { AbandonSafetyDisobey } from '@/api/safety';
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
            placeholder: '请输入工程名称',
            label: '工程名称',
            key: 'ProjectName',
        },
        {
            type: 'input',
            placeholder: '请输入被罚单位或个人',
            label: '被罚单位',
            key: 'PenalizedUnit',
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};
// table-page
const tableParams = ref({
    url: '/api/Safety/GetSafetyDisobeyPage',
    listQuery: { ProjectName: '', PenalizedUnit: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    toolbar: [
        { methods: 'handleInfo', name: '详情', key: 4, type: 'primary', iconame: 'svg-icon:jurs-detail' },
        { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
        { methods: 'handleAbandon', name: '作废', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
    ],
    columns: [
        { name: '编号', key: 'Code', width: '' },
        { name: '工程名称', key: 'ProjectName', width: '' },
        {
            name: '处罚日期', key: 'PunishmentDate', width: '', formatter: (row, index) => {
                return moment(row.PunishmentDate).format('YYYY-MM-DD');
            },
        },
        { name: '被罚单位', key: 'PenalizedUnit', width: '' },
        { name: '被处罚人', key: 'PenalizedPerson', width: '' },
        { name: '处罚人', key: 'Issuer', width: '' },
        {
            name: '状态', key: 'State', width: '', formatter: (row, index) => {
                return row.State == '作废' ? `<span style="color:red">${row.State}</span>` : `<span style="color:green">${row.State}</span>`
            },
        },

        {
            name: '录入时间', key: 'CreateDate', width: '', formatter: (row, index) => {
                return moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss');
            },
        },
        { name: '录入人', key: 'CreateName', width: '' },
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
    dialogTitle.value = '新增三违处罚单据';
    dialogVisible.value = true;
    nextTick(() => {
        editRef.value.initEdit();
    });
};

const myMethods = {
    // 修改
    handleEdit(row) {
        if (row.State == "作废")
            return ElMessage.warning('改单据已作废，不可进行修改!!');
        dialogTitle.value = '修改三违处罚单据';
        dialogVisible.value = true;
        nextTick(() => {
            editRef.value.initEdit(row.Id);
        });
    },
    // 作废
    handleAbandon(row) {
        console.log('handleDel', row);
        if (row.State == "作废")
            return ElMessage.warning('改单据已作废，无需重复操作!!');

        AbandonSafetyDisobey(row.Id).then((res) => {
            if (res.code === 200) {
                ElMessage.success(res.msg);
            } else {
                ElMessage.error('删除失败' + res.msg);
            }
            reloadTable();
        });
    },
    handleInfo(row) {
        dialogVisibleInfo.value = true
        nextTick(() => {
            infoRef.value.init(row.Id);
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