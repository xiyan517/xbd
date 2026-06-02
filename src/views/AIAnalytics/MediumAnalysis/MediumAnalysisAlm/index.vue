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
import { AlarmMediumDelete } from '@/api/aIAnalytics'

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
            label: '班次',
            key: 'Shift',            
            options: [
                { label: '早班', value: '早班' },
                { label: '中班', value: '中班' },
                { label: '晚班', value: '晚班' },
            ]
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};

const tableParams = ref({
    url: '/api/Analysis/GetMediumAnalysis',
    listQuery: { Shift: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    toolbar: [
        
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
    ],
    columns: [
        { name: '生产日期', key: 'prodDate', width: '' },
        { name: '班次', key: 'shift', width: '' },
        
        {
            name: '预警内容', key: 'alertContent', width: '',
            formatter: (row, index) => {
                return `<span style="color: #09b5ee">${row.alertContent}</span>`; // 设置浅蓝色
            },
        },
        {
            name: '预警详情', key: 'alertDetail', width: '',
            formatter: (row, index) => {
                return `<span style="color: #09b5ee">${row.alertDetail}</span>`; // 设置浅蓝色
            },
        },
        { name: '可能原因', key: 'possibleReason', width: '' },
        { name: '排查任务', key: 'checkTask', width: '' },
        {
            name: '预警时间', key: 'alertTime', width: '',
            formatter: (row, index) => {
                return moment(row.alertTime).format('YYYY-MM-DD HH:mm:ss');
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
        await AlarmMediumDelete(row.id).then((res) => {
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
