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
            <el-form-item label="计划原煤量(吨)" prop="PlanRawCoal">
                <el-input-number
v-model="formData.PlanRawCoal" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="实际原煤量(吨)" prop="PracticalRawCoal">
                <el-input-number
v-model="formData.PracticalRawCoal" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="计划精煤量(吨)" prop="PlanCleanCoal">
                <el-input-number
v-model="formData.PlanCleanCoal" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="实际精煤量(吨)" prop="PracticalCleanCoal">
                <el-input-number
v-model="formData.PracticalCleanCoal" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="销售收入(元)" prop="SaleMoney">
                <el-input-number
v-model="formData.SaleMoney" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="利润(元)" prop="Profit">
                <el-input-number v-model="formData.Profit" :precision="2" :step="0.1" :min="0" style="width: 210px;" />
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
import { SaveManageyOutsource } from '@/api/manage';
import { ElMessage } from 'element-plus';

const emit = defineEmits(['closeDialog'])
const ruleFormRef = ref()
const formData = ref({
    Id: 0,
    Month: moment().format('YYYY-MM-01'),// 月份/时间
    PlanRawCoal: 0, //计划原煤量
    PracticalRawCoal: 0, // 实际原煤量
    PlanCleanCoal: 0, // 计划精煤量
    PracticalCleanCoal: 0, // 实际精煤量
    SaleMoney: 0, // 销售收入
    Profit: 0, // 利润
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
            SaveManageyOutsource(formData.value).then(res => {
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