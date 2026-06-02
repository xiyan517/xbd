<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
            <!-- <el-button class="ml-1" type="primary" round @click="handleDialogValue()"  :icon="Plus">异常配置</el-button> -->
            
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
            label: '班制',
            key: 'Shift',
            options: [
                { label: '早班', value: '早班' },
                { label: '中班', value: '中班' },
                { label: '夜班', value: '夜班' },
            ]
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};

const tableParams = ref({
    url: '/api/Analysis/GetFlatCoalAnalysis',
    listQuery: { Shift: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    toolbar: [
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
    ],
    columns: [
        { name: '生产日期', key: 'productionDate', width: '' },
        { name: '班次', key: 'shift', width: '' },
        { name: '系统', key: 'system', width: '' },
        { name: '平均带煤量(t/h)', key: 'avgCoalVolume', width: '' },
        { name: '有效带煤量(t/h)', key: 'validCoalVolume', width: '' },
        { name: '状态', key: 'status', width: '', switch: 'true'},
        {
            name: '异常原因', key: 'exceptionCause', width: '',
            formatter: (row, index) => {
                return `<span style="color: #09b5ee">${row.exceptionCause}</span>`; // 设置浅蓝色
            },
        },

        {
            name: '预警时间', key: 'generationTime', width: '',
            formatter: (row, index) => {
                return moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss');
            },
        }
    ],
});

// 搜索按钮回调事件
function search(data) {
    debugger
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
const handleDialogValue = () => {
    isDetail.value = false
    dialogTitle.value = '异常配置';
    dialogTableVal.value = {}
    dialogVisible.value = true;
};
//开关切换
const handleSwitchChange = async (row) => {
    console.log('handleSwitchChange------->', row);
    //   // 创建新的参数对象
    //   const params = {
    //     id: row.id,
    //     departId: row.departId,
    //     teamName: row.teamName,
    //     teamLeader: row.teamLeader,
    //     isActive: row.isActive,
    //     details: [{ userId: 0 }]
    //   };
    //   await Update(params).then(res => {
    //     if (res.code === 200) {
    //       ElMessage.success('操作成功')
    //     } else {
    //       ElMessage.error('操作失败' + res.msg)
    //     }
    //   }).catch(err => {
    //     ElMessage.error('操作失败')
    //     console.error(err);
    //   })
}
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
