<template>
    <div>
        <!-- {{ formData }} -->
        <el-form
ref="ruleFormRef" style="width: 85%; margin: auto" :model="formData" :rules="rules" label-width="auto"
            status-icon>
            <el-form-item label="月份" prop="Month">
                <el-date-picker
v-model="formData.Month" type="month" placeholder="请选择月份" value-format="YYYY-MM-DD"
                    style="width: 210px;" />
            </el-form-item>
            <el-divider border-style="dashed"><span class="color-blue">维修</span> </el-divider>
            <el-form-item label="内部单位维修(元)" prop="InternalMaintain">
                <el-input-number
v-model="formData.InternalMaintain" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="外部返厂或招标维修(元)" prop="EpibolyMaintain">
                <el-input-number
v-model="formData.EpibolyMaintain" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-divider border-style="dashed"><span class="color-blue">土建工程</span></el-divider>
            <el-form-item label="内部维修(元)" prop="InternalCivilWorks">
                <el-input-number
v-model="formData.InternalCivilWorks" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label=" 外部维修(元)" prop="EpibolyCivilWorks">
                <el-input-number
v-model="formData.EpibolyCivilWorks" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-divider border-style="dashed"><span class="color-blue">其他</span></el-divider>
            <el-form-item label="运输(元)" prop="Transportation">
                <el-input-number
v-model="formData.Transportation" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="杂项(元)" prop="Other">
                <el-input-number v-model="formData.Other" :precision="2" :step="0.1" :min="0" style="width: 210px;" />
            </el-form-item>
            <el-form-item label="备注" prop="Remark">
                <el-input v-model="formData.Remark" type="textarea" rows="3" />
            </el-form-item>

            <!-- 按钮右对齐 -->
            <el-form-item class="flex">
                <div class="flex-1"></div>
                <el-button type="primary" @click="submitForm()">提交</el-button>
                <el-button @click="closeDialog">取消</el-button>
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup>
import moment from 'moment';
import { SaveManageyRepair } from '@/api/manage';
import { ElMessage, ElDivider } from 'element-plus';

const emit = defineEmits(['closeDialog'])
const ruleFormRef = ref()
const formData = ref({
    Id: 0,
    Month: moment().format('YYYY-MM-01'),// 月份/时间
    InternalMaintain: 0, // 内部单位维修(元)
    EpibolyMaintain: 0, // 外部返厂或招标维修(元)
    InternalCivilWorks: 0, // 土建工程-内部维修(元)
    EpibolyCivilWorks: 0, // 土建工程-外部维修(元)
    Transportation: 0, // 运输(元)
    Other: 0, // 其他(元)
    Remark: "",// 备注
});

const rules = reactive({
    Month: [{ required: true, message: '请选择月份', trigger: 'change' }],
});

const initEdit = (row) => {
    if (row) {
        formData.value = Object.assign({}, row)
    }
}
const submitForm = () => {
    ruleFormRef.value.validate(valid => {
        if (valid) {
            SaveManageyRepair(formData.value).then(res => {
                console.log("res", res);
                if (res.code == 200) {
                    ElMessage.success(res.data)
                    emit("closeDialog")
                } else {
                    ElMessage.warning(res.msg)
                }
            })
        } else {
            return ElMessage.warning("必填项不能为空")
        }
    })
}
const closeDialog = () => {
    emit("closeDialog")
}
defineExpose({
    initEdit
})
</script>

<style></style>