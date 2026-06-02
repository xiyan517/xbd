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
                        动火等级
                    </div>
                </template>
                {{ baseData.HotLv }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        申请人
                    </div>
                </template>
                {{ baseData.ApplyName }}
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
                        车间名称
                    </div>
                </template>
                {{ baseData.WorkShop }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        动火区域
                    </div>
                </template>
                {{ baseData.Address }}
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        动火方式
                    </div>
                </template>
                {{ baseData.HotWay }}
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
                        动火人
                    </div>
                </template>
                {{ baseData.HotMan }}
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        责任人
                    </div>
                </template>
                {{ baseData.PersonLiable }}
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        工作内容
                    </div>
                </template>
                <span v-html="baseData.SpecialWork"></span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        临时动火作业安全规定
                    </div>
                </template>
                <span v-html="baseData.Clause"></span>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        备注
                    </div>
                </template>
                {{ baseData.Remark }}
            </el-descriptions-item>
        </el-descriptions>
    </div>
</template>

<script setup>
import moment from 'moment';
import { GetHotworkApplyById } from '@/api/safety';
import { ElMessage, ElDescriptions, ElDescriptionsItem, ElTag } from 'element-plus';

const baseData = ref({})

const init = (rowId) => {
    GetHotworkApplyById(rowId).then((res) => {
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