<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
        </el-card>
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" />
        </el-card>
    </div>
</template>
<script setup>
import moment from 'moment';

const dialogVisibleInfo = ref(false);

const infoRef = ref();
const tablepage = ref();
// 搜索框
const SearchList = {
    quck: [
        {
            type: 'input',
            placeholder: '请输入内容',
            label: '内容',
            key: 'Content',
        },
        {
            type: 'input',
            placeholder: '请输入详情',
            label: '详情',
            key: 'Detail',
        },
        {
            type: 'select',
            placeholder: '请输入报警等级',
            label: '报警等级',
            key: 'AlarmLv',
            options: [{ key: "一级报警", value: "一级报警" }, { key: "二级报警", value: "二级报警" }, { key: "三级报警", value: "三级报警" }, { key: "四级报警", value: "四级报警" }]
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};
// table-page
const tableParams = ref({
    url: '/api/Safety/GetSafetyAlarmPage',
    listQuery: { Content: "", Detail: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    toolbar: [],
    columns: [
        { name: '报警等级', key: 'AlarmLv', width: '' },
        { name: '报警类型', key: 'AlarmType', width: '' },
        { name: '内容', key: 'Content', width: '' },
        { name: '详情', key: 'Detail', width: '' },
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
        { name: '时长', key: 'Duration', width: '' },
        { name: '备注', key: 'Remark', width: '' },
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

</script>
<style></style>