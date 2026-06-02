<template>
    <div>
        
        <el-card class="mt-1">
            <TablePage ref="tablepage" :tableParams="tableParams" @button-handle="handleButtonEvent" />
        </el-card>
    </div>

</template>

<script setup>
import { Plus } from '@element-plus/icons-vue';

import { nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';



const dialogTableVal = ref({});
const dialogVisible = ref(false);
const dialogVisible_zsk = ref(false);
const dialogTitle = ref('');
const closeDialog = () => {
  dialogVisible.value = false; // 关闭对话框
  reloadTable();
};
const editRef = ref();
const infoRef = ref();

const tablepage = ref();

const tableParams = ref({
    url: '/api/Analysis/GetMediumlib',    
    
    columns: [
        
        { name: '预警内容', key: 'alertContent', width: '' },
        { name: '预警策略', key: 'alertStrategy', width: ''},
        { name: '可能原因', key: 'possibleReason', width: '' },    
        { name: '排查任务', key: 'checkTask', width: '' },    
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
    dialogTitle.value = '新增异常原因';
    dialogVisible.value = true;
    nextTick(() => {
        editRef.value.initEdit();
    });
    
};
const handleDialogInfo = () => {
    
    dialogVisible_zsk.value = true;
    nextTick(() => {
        infoRef.value.initEdit();
    });
    
};

const myMethods = {
    
    handleEdit(row) {    
    dialogTitle.value = '编辑异常原因';
    dialogTableVal.value = JSON.parse(JSON.stringify(row));    
    dialogVisible.value = true;
    nextTick(() => {
            editRef.value.initEdit(row);
        });
  },
    handleDel(row) {
        MediumDelete(row.id).then((res) => {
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
