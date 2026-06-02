<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
            <el-button class="ml-1" type="primary" round @click="handleDialogValue()" :icon="Plus">添加</el-button>
        </el-card>
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
        <Dialog
v-if="dialogVisible" v-model="dialogVisible" :dialogTitle="dialogTitle" :dialogTableVal="dialogTableVal"
            :isDetail="isDetail" @init-list="reloadTable" />
    </div>
</template>
<script setup>
import { Plus } from '@element-plus/icons-vue';
import moment from 'moment';
import { nextTick, onMounted, computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { GetTypeLists } from '@/api/common'
import Dialog from './component/dialog.vue'
import { CoalOutDel } from '@/api/coalOut.js'

const options = ref([])//煤种
const dialogVisible = ref(false);
const dialogTableVal = ref({});
const dialogTitle = ref('')
const isDetail = ref(false)

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1; // 注意：getMonth() 返回的是 0-11 的月份值

const startDate = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-01`;
const endDate = `${currentYear}-${currentMonth.toString().padStart(2, '0')}-${new Date(currentYear, currentMonth, 0).getDate()}`;

//#region 表格数据
const tablepage = ref();
// 搜索框
const SearchList = computed(() => {
    return {
        quck: [
            {
                type: 'timepick',
                placeholder: '请选择日期',
                label: '日期选择',
                key: 'dateRange',
                default: [startDate, endDate],
                isclarable: false
            },
            {
                type: 'input',
                placeholder: '请输入销货地点',
                label: '销货地点',
                key: 'saleLocation'
            },
            {
                type: 'select',
                placeholder: '请选择煤种',
                label: '煤种选择',
                key: 'coalType',
                isclarable: true,
                // default: null,
                options: options.value
            }
        ]
    }
});

// console.log(currentYear.toString(), fiveYearsLater.toString());
// table-page
const tableParams = ref({
    url: '/api/CoalOut/GetCoalOuts',
    listQuery: { saleLocation: '', coalType: '', dateRange: [startDate, endDate] },
    toolbar: [
        // { methods: 'handleJurisdiction', name: '权限', key: 9, type: 'primary', iconame: 'svg-icon:jurs-jurisdiction' },
        { methods: 'handleDetail', name: '详情', key: 2, type: 'warning', iconame: 'svg-icon:jurs-detail' },
        { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' }
    ],
    columns: [
        { name: '煤种', key: 'coalType', width: '' },
        { name: '车数', key: 'carCount', width: '' },
        { name: '外运量(t)', key: 'transportAmount', width: '' },
        { name: '出仓计划', key: 'warehouseOutPlan', width: '' },
        { name: '销货地', key: 'saleLocation', width: '' },
        { name: '状态', key: 'status', width: '' },
        {
            name: '对位时间', key: 'positioningTime', width: '160',
            formatter: (row, index) => {
                return moment(row.positioningTime).format('YYYY-MM-DD HH:mm:ss');
            }
        },
        {
            name: '装车开始时间', key: 'loadStartTime', width: '160',
            formatter: (row, index) => {
                return row.loadStartTime ? moment(row.loadStartTime).format('YYYY-MM-DD HH:mm:ss') : '--';
            }
        },
        {
            name: '装车结束时间', key: 'loadEndTime', width: '160',
            formatter: (row, index) => {
                return row.loadEndTime ? moment(row.loadEndTime).format('YYYY-MM-DD HH:mm:ss') : '--';
            }
        },
        { name: '最后修改人', key: 'updateAccountId', width: '' },
        {
            name: '最后修改时间', key: 'updateTime', width: '',
            formatter: (row, index) => {
                return moment(row.updateTime).format('YYYY-MM-DD HH:mm:ss');
            },
        }
    ],
});

// 搜索按钮回调事件
function search(data) {
    console.log('search', data);
    tableParams.value.listQuery = {
        saleLocation: data.saleLocation,
        coalType: data.coalType,
        dateRange: data.dateRange
    };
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
    // ['handleEdit'](row)
};

// 添加
const handleDialogValue = () => {
    isDetail.value = false
    dialogTitle.value = '新增任务';
    dialogTableVal.value = {}
    dialogVisible.value = true;
};

const myMethods = {

    handleEdit(row) {
        isDetail.value = false
        dialogTitle.value = '编辑任务';
        dialogTableVal.value = JSON.parse(JSON.stringify(row));
        dialogVisible.value = true;
    },
    handleDetail(row) {
        isDetail.value = true
        dialogTitle.value = '任务详情';
        dialogTableVal.value = JSON.parse(JSON.stringify(row));
        dialogVisible.value = true;
    },
    handleDel(row) {
        CoalOutDel(row.id).then(res => {
            if (res.code === 200) {
                ElMessage.success('删除成功')
                reloadTable()
            } else {
                ElMessage.error('删除失败' + res.msg)
            }
        }).catch(err => {
            ElMessage.error('删除失败')
            console.error(err);
        })
    }

}

const RawCoalListFun = async () => {
    await GetTypeLists('产品煤').then(res => {
        if (res.code === 200) {
            options.value = res.data.map(item => ({
                label: item.typeName,
                value: item.typeName
            }))
        } else {
            console.error(res.msg)
        }
    }).catch(err => console.error(err))
}

onMounted(() => {
    RawCoalListFun()
})
</script>