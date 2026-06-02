<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
            <!-- <el-button class="ml-1" type="primary" round @click="handleDialogValue()" :icon="Plus">异常原因配置</el-button> -->
        </el-card>
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
    </div>
    <Dialog
v-if="dialogVisible" v-model="dialogVisible" :dialogTitle="dialogTitle" :dialogTableVal="dialogTableVal"
        :isDetail="isDetail" @init-list="reloadTable" />
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue';
import moment from 'moment';
import { nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';
import Dialog from './component/dialog.vue'
import { AlarmAnalysisDelete } from '@/api/aIAnalytics'

const dialogVisible = ref(false);
const dialogTableVal = ref({});
const dialogTitle = ref('');
const isDetail = ref(false);


//#region 表格数据
const tablepage = ref();
// 搜索框
const SearchList = {
    quck: [
        {
            type: 'select',
            placeholder: '请选择',
            label: '产品',
            key: 'cpType',            
            options: [
                { label: '精煤', value: '精煤' },
                { label: '入洗原煤', value: '入洗原煤' },
                { label: '入仓原煤', value: '入仓原煤' },
            ]
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};

const tableParams = ref({
    url: '/api/Analysis/GetTechAlarmAnalysis',
    listQuery: { cpType: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    toolbar: [
        
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
    ],
    columns: [
        { name: '生产日期', key: 'prodDate', width: '' },
        { name: '班次', key: 'shift', width: '' },
        { name: '产品', key: 'product', width: '' },
        { name: '检测项', key: 'item', width: '' },
        {
            name: '智能预警内容', key: 'warningContent', width: '',
            formatter: (row, index) => {
                return `<span style="color: #09b5ee">${row.warningContent}</span>`; // 设置浅蓝色
            },
        },
        {
            name: '智能分析原因', key: 'analysisReason', width: '',
            formatter: (row, index) => {
                return `<span style="color: #09b5ee">${row.warningContent}</span>`; // 设置浅蓝色
            },
        },
        {
            name: '预警时间', key: 'warningTime', width: '',
            formatter: (row, index) => {
                return moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss');
            },
        }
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

//#endregion

// 按钮回调事件
const handleButtonEvent = (row, methods) => {
    console.log('handleButtonEvent------->', row, methods);
    if (myMethods[methods] && typeof myMethods[methods] === 'function') {
        myMethods[methods](row);
    } else {
        console.error(` ${methods} 方法未定义！`);
    }
};

// 添加
// const handleDialogValue = () => {
//     isDetail.value = false
//     dialogTitle.value = '新增排产计划';
//     dialogTableVal.value = {}
//     dialogVisible.value = true;
// };

const myMethods = {
    
    async handleDel(row) {
        await AlarmAnalysisDelete(row.id).then((res) => {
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
