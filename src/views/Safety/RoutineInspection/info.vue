<template>
    <div class="ma w-screen-lg">
        <el-descriptions title="三违处罚单" :column="2" style="width: 1100px;" class="ma" border>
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
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        日期
                    </div>
                </template>
                <span>
                    {{ moment(baseData.PunishmentDate).format("YYYY-MM-DD") }}
                </span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        工程名称
                    </div>
                </template>
                <span>{{ baseData.ProjectName }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        被罚单位或个人
                    </div>
                </template>
                <span>{{ baseData.PenalizedUnit }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        被处罚人
                    </div>
                </template>
                <span>{{ baseData.PenalizedPerson }}</span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        处罚人
                    </div>
                </template>
                <span>{{ baseData.Issuer }}</span>
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        “三违”事项
                    </div>
                </template>
                <span v-html="baseData.Irregularities"></span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        处罚意见
                    </div>
                </template>
                <span v-html="baseData.Punishment"></span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        备注
                    </div>
                </template>
                <span v-html="baseData.Remark"></span>
            </el-descriptions-item>
        </el-descriptions>
    </div>
</template>

<script setup>
import moment from 'moment';
import { GetSafetyDisobeyById } from '@/api/safety';
import { ElMessage, ElDescriptions, ElDescriptionsItem } from 'element-plus';
const baseData = ref({})


const init = (rowId) => {
    GetSafetyDisobeyById(rowId).then((res) => {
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