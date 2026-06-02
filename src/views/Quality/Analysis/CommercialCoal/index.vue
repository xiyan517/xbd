<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" />
            <el-button class="ml-1" type="primary" @click="handleAdd()" :icon="Plus" round>添加</el-button>
            <el-button class="ml-1" type="primary" @click="handleImport()" :icon="Upload" round>导入</el-button>
        </el-card>
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
        <!-- 修改添加 -->
        <Dialog
:title="dialogTitle" v-model="dialogVisible" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" width="820px">
            <edit ref="editRef" @close-dialog="closeDialog" />
        </Dialog>

        <!-- 详情 -->
        <Dialog
:title="'详情'" v-model="dialogVisibleInfo" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" width="1250px">
            <info ref="infoRef" @close-dialog="closeDialog" />
        </Dialog>

        <!-- 导入数据 -->
        <Dialog
:title="'导入数据'" v-model="dialogVisibleImport" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" width="400px">
            <div>
                <el-upload
:headers="headersUpload" accept=".xls,.xlsx" :limit="1" class="upload-demo" drag
                    :action="baseUrl + '/api/Quality/UploadQualityAmsCoalExcel'" multiple show-file-list
                    :on-success="handleUploadSuccess" :on-error="handleUploadError">
                    <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                    <div class="el-upload__text">
                        拖动文件或 <em>点击上传</em>
                    </div>
                    <template #tip>
                        <div class="el-upload__tip">
                        </div>
                    </template>
                </el-upload>
            </div>
        </Dialog>
    </div>
</template>
<script setup>
import { Dialog } from '@/components/Dialog'
import moment from 'moment';
import { DelQualityAmsCoal } from '@/api/quality';
import edit from './edit.vue';
import info from './info.vue';
import { Plus, Delete, Upload, UploadFilled } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox, ElUpload, ElIcon } from 'element-plus';
import { useUserStoreWithOut } from '@/store/modules/user'

let userStore = useUserStoreWithOut()
const headersUpload = {
    Authorization: `Bearer ${userStore.getToken || ''}`
}
const baseUrl = import.meta.env.VITE_API_BASE_PATH

const dialogVisible = ref(false);
const dialogVisibleInfo = ref(false);
const dialogVisibleImport = ref(false);
const dialogTitle = ref('');

const editRef = ref();
const infoRef = ref();
const tablepage = ref();
// 搜索框
const SearchList = {
    quck: [
        {
            type: 'input',
            placeholder: '请输入矿别名称',
            label: '矿别',
            key: 'CoalName',
        },
        { type: 'timepick', label: '', key: 'DateRange', isclarable: false, default: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")] },
    ],
};
// table-page
const tableParams = ref({
    url: '/api/Quality/GetQualityAmsCoalPage',
    listQuery: { CoalName: "", DateRange: [moment().format("YYYY-MM-01"), moment().format("YYYY-MM-DD")]},
    toolbar: [
        { methods: 'handleInfo', name: '详情', key: 4, type: 'primary', iconame: 'svg-icon:jurs-detail' },
        { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },
    ],
    columns: [
        {
            name: '日期', key: 'Date', width: '', formatter: (row, index) => {
                return moment(row.Date).format('YYYY-MM-DD');
            },
        },
        { name: '时间', key: 'Time', width: '' },
        { name: '矿别', key: 'CoalName', width: '', tagtype: "warning" },
        { name: '灰分(Ad)', key: 'Hf', width: '' },
        { name: '挥发分(Vd)', key: 'Hff', width: '' },
        { name: '挥发分(Vdaf)', key: 'VHff', width: '' },
        { name: '全水分(Mt)', key: 'Qsf', width: '' },
        { name: '干燥基全硫(St,d)', key: 'Gzjql', width: '' },
        { name: '发热量(Qnet,ar)', key: 'Frl', width: '' },
        { name: '胶质层厚度(Y)', key: 'Jzchd', width: '' },
        { name: '粘结指数(GR.I)', key: 'Njzs', width: '' },
        {
            name: '检测报告', key: 'IsReport', width: '', tagtype: "success", formatter: (row, index) => {
                return row.IsReport ? '有' : '无';
            },
        },
        // { name: '备注', key: 'Remark', width: '' },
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
    dialogTitle.value = '新增产品煤分析';
    dialogVisible.value = true;
    nextTick(() => {
        editRef.value.initEdit();
    });
};

// 导入
const handleImport = () => {
    dialogVisibleImport.value = true
};

// 导入成功
const handleUploadSuccess = (response, file, fileList) => {
    if (response.code === 200) {
        ElMessage.success('导入成功');
        reloadTable()
    } else {
        ElMessage.error('导入失败' + response.msg);
    }
}
// 导入失败
const handleUploadError = (error, file, fileList) => {
    ElMessage.error('上传文件失败：' + error.message);
}

const myMethods = {
    // 修改
    handleEdit(row) {
        dialogTitle.value = '修改产品煤分析';
        dialogVisible.value = true;
        nextTick(() => {
            editRef.value.initEdit(row.Id);
        });
    },
    // 删除
    handleDel(row) {
        DelQualityAmsCoal(row.Id).then((res) => {
            if (res.code === 200) {
                ElMessage.success('删除成功');
            } else {
                ElMessage.error('删除失败' + res.msg);
            }
            reloadTable();
        });
    },
    // 查看详情
    handleInfo(row) {
        dialogVisibleInfo.value = true
        nextTick(() => {
            infoRef.value.init(row);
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