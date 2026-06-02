<template>
    <div class="ma w-screen-lg">
        <el-descriptions class="margin-top" title="基本信息" :column="2" border>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-code" class="mr-1" />
                        申请编号
                    </div>
                </template>
                <span>
                    {{ baseData.Code || '自动生成' }}
                </span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        状态
                    </div>
                </template>
                <span>
                    <el-tag type="warning">{{ baseData.State }}</el-tag>
                </span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        紧急程度
                    </div>
                </template>
                {{ baseData.Urgency }}

            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        申请人
                    </div>
                </template>
                {{ baseData.CreateUserName }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-code" class="mr-1" />
                        申请单位
                    </div>
                </template>
                {{ baseData.ApplyUnit }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-company" class="mr-1" />
                        有限空间单位
                    </div>
                </template>
                {{ baseData.LimitedControlUnit }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        有限空间名称
                    </div>
                </template>
                {{ baseData.LimitedControlName }}
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        有限空间介质
                    </div>
                </template>
                {{ baseData.LimitedControlMedia }}
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        开始时间
                    </div>
                </template>
                <el-tag type="success"> {{ moment(baseData.BeginTime).format('YYYY-MM-DD HH:mm:ss') }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        结束时间
                    </div>
                </template>
                <el-tag type="success"> {{ moment(baseData.EndTime).format('YYYY-MM-DD HH:mm:ss') }}</el-tag>
            </el-descriptions-item>


            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        作业单位负责人
                    </div>
                </template>
                {{ baseData.ResponsiblePerson }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        监护人
                    </div>
                </template>
                {{ baseData.Supervisor }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        危害原因标识
                    </div>
                </template>
                {{ baseData.WorkshopLeader }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        车间领导
                    </div>
                </template>
                {{ baseData.HazardReason }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        签字意见
                    </div>
                </template>
                {{ baseData.SignatureOpinion }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        工作内容
                    </div>
                </template>
                <span v-html="baseData.WorkContent"></span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        其他特殊作业
                    </div>
                </template>
                <span v-html="baseData.SpecialWork"></span>

            </el-descriptions-item>
        </el-descriptions>
    </div>
</template>

<script setup>
import moment from 'moment';
import { GetCloseWorkApplyById } from '@/api/safety';
import { ElMessage, ElDescriptions, ElDescriptionsItem, ElTag } from 'element-plus';

const baseData = ref({})

const init = (rowId) => {
    GetCloseWorkApplyById(rowId).then((res) => {
        if (res.code === 200) {
            baseData.value = JSON.parse(res.data);
        } else {
            ElMessage.error('获取详情失败' + res.msg);
        }
    });
}

defineExpose({
    init
})
</script>

<style scoped>
:deep(.my-label) {
    width: 190px;
    color: #000;
}
</style>