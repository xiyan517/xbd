<template>
    <div>
        <el-descriptions title="三违处罚单" :column="2" style="width: 1100px;" class="ma" border>
            <template #extra>
                <el-button type="primary" @click="submitForm">提交</el-button>
            </template>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        工程名称
                    </div>
                </template>
                <el-input v-model="formData.ProjectName" style="width: 220px" placeholder="请填写工程名称" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        被罚单位或个人
                    </div>
                </template>
                <el-input v-model="formData.PenalizedUnit" style="width: 220px" placeholder="请填写被罚单位或个人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        被处罚人
                    </div>
                </template>
                <el-input v-model="formData.PenalizedPerson" style="width: 220px" placeholder="请填写被处罚人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        处罚人
                    </div>
                </template>
                <el-input v-model="formData.Issuer" style="width: 220px" placeholder="请填写处罚人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        日期
                    </div>
                </template>
                <el-date-picker v-model="formData.PunishmentDate" type="date" placeholder="请选择开始时间" format="YYYY-MM-DD"
                    value-format="YYYY-MM-DD" :clearable="false" />

            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        “三违”事项
                    </div>
                </template>
                <Editor v-model="formData.Irregularities" editorId="Irregularities" height="300px" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        处罚意见
                    </div>
                </template>
                <Editor v-model="formData.Punishment" editorId="Punishment" height="300px" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        备注
                    </div>
                </template>
                <el-input v-model="formData.Remark" type="textarea" :rows="5" placeholder="请填写备注信息" />
            </el-descriptions-item>
        </el-descriptions>
    </div>
</template>

<script setup>
import Editor from '@/components/Editor/src/Editor.vue';
import { GetSafetyDisobeyById, SaveSafetyDisobey } from '@/api/safety';
import { ElMessage, ElDescriptions, ElDescriptionsItem } from 'element-plus';
import moment from 'moment';
const emit = defineEmits(['closeDialog'])
const formData = ref({
    Code: '',// 编号
    State: '正常', // 当前状态
    Remark: '注:此表适用于项目内部管理，一式两份，处罚单位和被处罚单位各一份。',// 备注
    ProjectName: '', // 工程名称
    PenalizedUnit: '', // 被罚单位或个人
    Irregularities: '', //  违规事项
    Punishment: '', // 处罚意见
    PenalizedPerson: '', // 被处罚人
    Issuer: '', // 处罚人
    PunishmentDate: moment().format("YYYY-MM-DD") // 处罚日期
});

// 初始化数据
const initEdit = (rowId) => {
    if (rowId) {
        GetSafetyDisobeyById(rowId).then(res => {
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
    if (!formData.value.ProjectName) {
        return ElMessage.warning("请填写工程名称")
    }
    if (!formData.value.PenalizedUnit) {
        return ElMessage.warning("请填写被罚单位或个人")
    }
    if (!formData.value.PenalizedPerson) {
        return ElMessage.warning("请填写被处罚人")
    }
    if (!formData.value.Issuer) {
        return ElMessage.warning("请填写处罚人")
    }
    SaveSafetyDisobey(formData.value).then(res => {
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