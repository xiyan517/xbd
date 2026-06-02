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
            <el-form-item label="计划入洗量(吨)" prop="PlanRx">
                <el-input-number v-model="formData.PlanRx" :precision="2" :step="0.1" :min="0" style="width: 210px;" />
            </el-form-item>
            <el-form-item label="实际入洗量(吨)" prop="PracticalRx">
                <el-input-number
v-model="formData.PracticalRx" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="计划加工费(元/吨)" prop="PlanProcesPrice">
                <el-input-number
v-model="formData.PlanProcesPrice" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="实际加工费(元/吨)" prop="PracticalProcesPrice">
                <el-input-number
v-model="formData.PracticalProcesPrice" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="计划利润(元)" prop="PlanProfit">
                <el-input-number
v-model="formData.PlanProfit" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="实际利润(元)" prop="PracticalProfit">
                <el-input-number
v-model="formData.PracticalProfit" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="销售成本(元)" prop="SalesRevenue">
                <el-input-number
v-model="formData.SalesRevenue" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="降低措施" prop="Remark">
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
import { SaveManageyTarget } from '@/api/manage';
import { ElMessage } from 'element-plus';
import { object } from 'vue-types';

const emit = defineEmits(['closeDialog'])
const ruleFormRef = ref()
const formData = ref({
    Id: 0,
    Month: moment().format('YYYY-MM-01'),// 月份/时间
    PlanRx: 0,// 计划入洗量
    PracticalRx: 0,// 实际入洗量
    PlanProcesPrice: 0,// 计划吨煤加工费
    PracticalProcesPrice: 0,// 实际吨煤加工费
    PlanProfit: 0,// 计划利润
    PracticalProfit: 0,// 实际利润
    SalesRevenue: 0,// 销售成本
    Remark: "",// 降低措施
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
            SaveManageyTarget(formData.value).then(res => {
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