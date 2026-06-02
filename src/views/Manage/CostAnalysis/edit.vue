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
            <el-form-item label="类型" prop="CostType">
                <el-select v-model="formData.CostType" placeholder="请选择成本类型" style="width: 210px">
                    <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-form-item>
            <el-form-item label="金额(元)" prop="SaleMoney">
                <el-input-number v-model="formData.Money" :precision="2" :step="0.1" :min="0" style="width: 210px;" />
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
import { GetCostAnalysisTree, SaveCostAnalysis } from '@/api/manage';
import { ElMessage } from 'element-plus';

const emit = defineEmits(['closeDialog'])
const options = ref([]);
const ruleFormRef = ref()
const formData = ref({
    Id: 0,
    Month: moment().format('YYYY-MM-01'),// 月份/时间
    CostType: "", // 类型
    Money: 0, // 金额(元)
    Remark: "",// 备注
});

const rules = reactive({
    Month: [{ required: true, message: '请选择月份', trigger: 'change' }],
});

const initEdit = (row) => {
    GetCostAnalysisTree().then(res => {
        console.log("GetCostAnalysisTree", res);
        options.value = JSON.parse(res.data).map(el => { return { value: el.TypeName, label: el.TypeName } })
    })
    if (row) {
        formData.value = Object.assign({}, row)
    }
}
const submitForm = () => {
    ruleFormRef.value.validate(valid => {
        if (valid) {
            SaveCostAnalysis(formData.value).then(res => {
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