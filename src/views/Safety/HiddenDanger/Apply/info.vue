<template>
    <div style="width: 65%;margin: 0 auto;">
        <el-descriptions class="margin-top" title="基本信息" :column="3" border>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-code" class="mr-1" />
                        编号
                    </div>
                </template>
                <span>{{ baseData.Code || "自动生成" }}</span>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        风险等级
                    </div>
                </template>
                <el-tag type="warning">{{ baseData.DangerType }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-state" class="mr-1" />
                        排查类型
                    </div>
                </template>
                <el-tag>
                    {{ baseData.Way }}
                </el-tag>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-equ" class="mr-1" />
                        设备名称
                    </div>
                </template>
                {{ baseData.Equipment }}
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        状态
                    </div>
                </template>
                <el-tag type="success">{{ baseData.State }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        隐患位置
                    </div>
                </template>
                <span>{{ baseData.DangerAddress }}</span>
            </el-descriptions-item>

            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        申请人
                    </div>
                </template>
                <span>{{ baseData.CreateName }}</span>
            </el-descriptions-item>
            <el-descriptions-item :span="2">
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        申请时间
                    </div>
                </template>
                <span>{{ moment(baseData.CreateDate).format('YYYY-MM-DD HH:mm:ss') }}</span>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        隐患信息
                    </div>
                </template>
                <span>{{ baseData.HazardInfo }}</span>
            </el-descriptions-item>
        </el-descriptions>
    </div>
</template>

<script setup>
import moment from 'moment';
import { GetHiddenDangerApplyById } from '@/api/safety';
import { ElMessage, ElDescriptions, ElDescriptionsItem, ElTag } from 'element-plus';

const baseData = ref({})

const init = (rowId) => {
    GetHiddenDangerApplyById(rowId).then((res) => {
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

<style></style>