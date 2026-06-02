<template>
    <div>
        <el-descriptions title="封闭作业申请单" :column="2" style="width: 1100px;" class="ma" border>
            <template #extra>
                <el-button type="primary" @click="submitForm">提交</el-button>
            </template>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        紧急程度
                    </div>
                </template>
                <el-radio-group v-model="formData.Urgency">
                    <el-radio :value="item.value" :key="index" size="small" border v-for="(item, index) in optionsLv">{{
                        item.label
                        }}</el-radio>
                </el-radio-group>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        申请人
                    </div>
                </template>
                <el-input v-model="formData.ApplyName" style="width: 220px" placeholder="请填写申请人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-code" class="mr-1" />
                        申请单位
                    </div>
                </template>
                <el-input v-model="formData.ApplyUnit" style="width: 220px" placeholder="请填写申请单位" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-company" class="mr-1" />
                        有限空间单位
                    </div>
                </template>
                <el-input v-model="formData.LimitedControlUnit" style="width: 220px" placeholder="请填写有限空间单位" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        有限空间名称
                    </div>
                </template>
                <el-input v-model="formData.LimitedControlName" style="width: 220px" placeholder="请填写有限空间名称" />
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        有限空间介质
                    </div>
                </template>
                <el-input v-model="formData.LimitedControlMedia" style="width: 220px" placeholder="请填写有限空间介质" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        开始时间
                    </div>
                </template>
                <el-date-picker
v-model="formData.BeginTime" type="datetime" placeholder="请选择开始时间"
                    format="YYYY-MM-DD HH:mm:ss" value-format="YYYY-MM-DDTHH:mm:ss" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        结束时间
                    </div>
                </template>
                <el-date-picker
v-model="formData.EndTime" format="YYYY-MM-DD HH:mm:ss"
                    value-format="YYYY-MM-DDTHH:mm:ss" type="datetime" placeholder="请选择结束时间" />
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        作业单位负责人
                    </div>
                </template>
                <el-input v-model="formData.ResponsiblePerson" style="width: 220px" placeholder="请填写作业单位负责人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        监护人
                    </div>
                </template>
                <el-input v-model="formData.Supervisor" style="width: 220px" placeholder="请填写监护人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        危害原因标识
                    </div>
                </template>
                <el-input v-model="formData.WorkshopLeader" style="width: 220px" placeholder="请填写危害原因标识" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        车间领导
                    </div>
                </template>
                <el-input v-model="formData.HazardReason" style="width: 220px" placeholder="请填写车间领导" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        签字意见
                    </div>
                </template>
                <el-input v-model="formData.SignatureOpinion" type="textarea" rows="4" placeholder="请填写签字意见" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        工作内容
                    </div>
                </template>
                <Editor v-model="formData.WorkContent" editorId="SpecialWork" height="300px" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        其他特殊作业
                    </div>
                </template>
                <Editor v-model="formData.SpecialWork" editorId="SpecialWork" height="300px" />
            </el-descriptions-item>


        </el-descriptions>
    </div>
</template>

<script setup>
import Editor from '@/components/Editor/src/Editor.vue';
import { GetCloseWorkApplyById, SaveClosedworkApply } from '@/api/safety';
import { ElMessage, ElDescriptions, ElDescriptionsItem, ElRadio, ElRadioGroup } from 'element-plus';
import moment from 'moment';
const emit = defineEmits(['closeDialog'])
const formData = ref({
    Urgency: '正常',
    ApplyName: "",
    Code: '',
    ApplyUnit: '',
    State: "申请中",
    LimitedControlUnit: '',
    LimitedControlName: '',
    LimitedControlMedia: '',
    BeginTime: moment().format('YYYY-MM-DDTHH:mm:ss'),
    EndTime: moment().format('YYYY-MM-DDTHH:mm:ss'),
    WorkContent: "",
    ResponsiblePerson: "",
    Supervisor: "",
    SpecialWork: "",
    HazardReason: "",
    WorkshopLeader: "",
    SignatureOpinion: "",

});

const optionsLv = [
    { label: '正常', value: '正常' },
    { label: '重要', value: '重要' },
    { label: '紧急', value: '紧急' },
]
// 初始化数据
const initEdit = (rowId) => {
    if (rowId) {
        GetCloseWorkApplyById(rowId).then(res => {
            if (res.code == 200) {
                formData.value = JSON.parse(res.data)
            } else {
                ElMessage.error(res.msg)
            }
        });
    }
}
const submitForm = () => {
    console.log("提交")
    if (!formData.value.ApplyName) {
        return ElMessage.warning("请填写申请人")
    }
    if (!formData.value.ApplyUnit) {
        return ElMessage.warning("申请单位不可为空")
    }
    if (!formData.value.LimitedControlUnit) {
        return ElMessage.warning("有限空间单位不可为空")
    }
    if (!formData.value.LimitedControlName) {
        return ElMessage.warning("有限空间名称不可为空")
    }
    if (!formData.value.LimitedControlMedia) {
        return ElMessage.warning("有限空间介质不可为空")
    }
    if (!formData.value.WorkContent) {
        return ElMessage.warning("工作内容不可为空")
    }
    if (!formData.value.ResponsiblePerson) {
        return ElMessage.warning("作业单位负责人不可为空")
    }
    if (!formData.value.Supervisor) {
        return ElMessage.warning("监护人不可为空")
    }
    SaveClosedworkApply(formData.value).then(res => {
        console.log("ssssssss", res);
        if (res.code == 200) {
            emit("closeDialog")
        } else {
            ElMessage.error(res.msg)
        }
    });

}

const closeDialog = () => {
    emit("closeDialog")
}
defineExpose({
    initEdit
})

onMounted(() => {

})

</script>

<style scoped>
:deep(.my-label) {
    width: 190px;
    color: #000;
    /* background: var(--el-color-success-light-9) !important; */
}
</style>