<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
        </el-card>
        <el-card class="mt-1">
            <div class="flex m-3">
                <el-card class="flex-1 mr-2">
                    <div class="flex flex-items-center">
                        <Icon icon="svg-icon:orther-alluser" size="40" />
                        <div class="ml-3">
                            <div class="color-lightblue font-bold font-size-7">{{ cardData.total }}</div>
                            <div class="color-gray">总人数(人)</div>
                        </div>
                    </div>
                </el-card>
                <el-card class="flex-1 mr-2">
                    <div class="flex flex-items-center">
                        <Icon icon="svg-icon:orther-health" size="40" color="#1afa29" />
                        <div class="ml-3">
                            <div class="font-bold font-size-7" style="color:#1afa29">{{ cardData.jk }}</div>
                            <div class="color-gray">健康人数(人)</div>
                        </div>
                    </div>
                </el-card>
                <el-card class="flex-1 mr-2">
                    <div class="flex flex-items-center">
                        <Icon icon="svg-icon:orther-health" size="40" color="#60a5fa" />
                        <div class="ml-3">
                            <div class="color-blue font-bold font-size-7">{{ cardData.lh }}</div>
                            <div class="color-gray">良好人数(人)</div>
                        </div>
                    </div>
                </el-card>
                <el-card class="flex-1 mr-2">
                    <div class="flex flex-items-center">
                        <Icon icon="svg-icon:orther-health" size="40" color="#f4ea2a" />
                        <div class="ml-3">
                            <div class="font-bold font-size-7" style="color:#f4ea2a">{{ cardData.yb }}</div>
                            <div class="color-gray">一般人数(人)</div>
                        </div>
                    </div>
                </el-card>
                <el-card class="flex-1 mr-2">
                    <div class="flex flex-items-center">
                        <Icon icon="svg-icon:orther-health" size="40" color="red" />
                        <div class="ml-3">
                            <div class="color-red font-bold font-size-7">{{ cardData.jc }}</div>
                            <div class="color-gray">较差人数(人)</div>
                        </div>
                    </div>
                </el-card>
                <el-card class="flex-1">
                    <div class="flex flex-items-center">
                        <Icon icon="svg-icon:orther-illhistory" size="40" color="#d4237a" />
                        <div class="ml-3">
                            <div class="font-bold font-size-7" style="color:#d4237a">{{ cardData.ill }}</div>
                            <div class="color-gray">职业病人数(人)</div>
                        </div>
                    </div>
                </el-card>
            </div>
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
        <Dialog
:title="'详情'" v-model="dialogVisibleInfo" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" width="650px">
            <info ref="infoRef" @close-dialog="closeDialog" />
        </Dialog>
    </div>
</template>
<script setup>
import { Dialog } from '@/components/Dialog'
import moment from 'moment';
import info from './info.vue';
import { GetSafetyUserHealthCard } from '@/api/safety'
const dialogVisibleInfo = ref(false);
const cardData = ref({
    total: 0,
    jk: 0,
    lh: 0,
    yb: 0,
    jc: 0,
    ill: 0,
});
const infoRef = ref();
const tablepage = ref();
// 搜索框
const SearchList = {
    quck: [
        {
            type: 'input',
            placeholder: '请输入实际名称',
            label: '实际名称',
            key: 'UserName',
        },
    ],
};
// table-page
const tableParams = ref({
    url: '/api/Safety/GetSafetyUserHealthPage',
    listQuery: { UserName: "" },
    toolbar: [{ methods: 'handleFile', name: '附件', key: 11, type: 'primary', iconame: 'svg-icon:jurs-file' }],
    columns: [
        { name: '员工', key: 'UserName', width: '' },
        { name: '部门名称', key: 'DepartName', width: '' },
        { name: '岗位名称', key: 'TypeName', width: '' },
        { name: '角色名称', key: 'RoleName', width: '' },
        {
            name: '健康状态', key: 'HealthState', width: '', formatter: (row, index) => {
                return row.HealthState || "健康"
            },
        },
        {
            name: '职业病', key: 'Disease', width: '', formatter: (row, index) => {
                return row.Disease || '无'
            },
        },
        {
            name: '更新时间', key: 'CreateDate', width: '', formatter: (row, index) => {
                return row.CreateDate ? moment(row.CreateDate).format('YYYY-MM-DD HH:mm:ss') : "";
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
const handleButtonEvent = (row, methods) => {
    // console.log('handleButtonEvent------->', row, methods);
    if (myMethods[methods] && typeof myMethods[methods] === 'function') {
        myMethods[methods](row);
    } else {
        console.error(` ${methods} 方法未定义！`);
    }
    // ['handleEdit'](row)
};
const myMethods = {
    // 详情
    handleFile(row) {
        // console.log('handleFile', row);
        dialogVisibleInfo.value = true;
        nextTick(() => {
            infoRef.value.init(row);
        });
    },
};
const closeDialog = () => {
    dialogVisibleInfo.value = false;
    reloadTable();
};

onMounted(() => {
    // 获取健康统计
    GetSafetyUserHealthCard().then(res => {
        console.log(res.data)
        cardData.value = res.data
    })
})
</script>
<style></style>