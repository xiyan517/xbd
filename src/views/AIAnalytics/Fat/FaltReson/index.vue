<template>
    <div>
        <el-card>
            <!-- <SearchBox @search="search" :searchList="SearchList" /> -->
            <el-button class="ml-1" type="primary" round @click="handleDialogValue()" :icon="Plus">新建</el-button>
        </el-card>
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
    </div>
    <!-- 修改添加 -->
    <Dialog
:title="dialogTitle" v-model="dialogVisible" :dialogTableVal="dialogTableVal" :close-on-click-modal="false" :destroy-on-close="true"
            :append-to-body="true" width="520px" height="500px">
            <edit ref="editRef" @close-dialog="closeDialog" />
        </Dialog>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import { Plus } from '@element-plus/icons-vue';
import moment from 'moment';
import { nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';
import edit from './edit.vue';
import { FlatConfigReasonDelete } from '@/api/aIAnalytics'


const dialogTableVal = ref({});
const dialogVisible = ref(false);
const dialogTitle = ref('');
const closeDialog = () => {
  dialogVisible.value = false; // 关闭对话框
  reloadTable();
};
const editRef = ref();

const tablepage = ref();

const tableParams = ref({
    url: '/api/Analysis/GetReasonFlatConfig',    
    toolbar: [
        { methods: 'handleEdit', name: '修改', key: 2, type: 'primary', iconame: 'svg-icon:jurs-edit' },
        { methods: 'handleDel', name: '删除', key: 3, type: 'danger', iconame: 'svg-icon:jurs-delete' },        
    ],
    columns: [
        { name: '原因类别', key: 'causeCategory', width: '' },
        { name: '异常原因', key: 'exceptionCause', width: '' },
        { name: '数据指标', key: 'dataIndicator', width: ''  },
        { name: '指标单位', key: 'indicatorUnit', width: '' },
        { name: '启用停用', key: 'enableDisable', width: '' , switch: 'true' },
          
    ],
});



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
    dialogTitle.value = '新增异常原因配置';
    dialogVisible.value = true;
    nextTick(() => {
        editRef.value.initEdit();
    });
    
};

const myMethods = {
    
    handleEdit(row) {    
    dialogTitle.value = '编辑异常原因配置';
    dialogTableVal.value = JSON.parse(JSON.stringify(row));    
    dialogVisible.value = true;
    nextTick(() => {
            editRef.value.initEdit(row);
        });
  },
    handleDel(row) {
        FlatConfigReasonDelete(row.id).then((res) => {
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
