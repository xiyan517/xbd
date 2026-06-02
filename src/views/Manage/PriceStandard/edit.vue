<template>
    <div>
        <el-form
ref="ruleFormRef" style="width: 85%; margin: auto" :model="formData" :rules="rules" label-width="auto"
            status-icon>
            <el-form-item label="月份" prop="Month">
                <el-date-picker
v-model="formData.Month" type="month" placeholder="请选择月份" value-format="YYYY-MM-DD"
                    style="width: 210px;" />
            </el-form-item>
            <el-divider border-style="dashed"><span class="color-blue">产品煤</span> </el-divider>
            <el-form-item v-for="(el) in props.dataColumns" :label="el.name" :prop="el.key" :key="el.Id">
                <el-input-number v-model="coalData[el.key]" :precision="2" :step="0.1" :min="0" style="width: 210px;" />
            </el-form-item>
            <el-divider border-style="dashed"><span class="color-blue">其他</span></el-divider>
            <el-form-item label="加工费(元/吨)" prop="ProcesPrice">
                <el-input-number
v-model="formData.ProcesPrice" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="入洗价格(元/吨)" prop="RawCoalPrice">
                <el-input-number
v-model="formData.RawCoalPrice" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="备注" prop="Remark">
                <el-input v-model="formData.Remark" type="textarea" :rows="3" />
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
import { SavePriceStandard } from '@/api/manage';
import { ElMessage, ElDivider } from 'element-plus';

const props = defineProps({ dataColumns: Array, data: Object })

const emit = defineEmits(['closeDialog'])
const ruleFormRef = ref()
const formData = ref({
    Id: 0,
    Month: moment().format('YYYY-MM-01'),// 月份/时间
    ProcesPrice: 0, // 加工费(元)
    RawCoalPrice: 0, // 入洗价格(元)
    Remark: "",// 备注
});

const coalData = ref({})
const rules = reactive({
    Month: [{ required: true, message: '请选择月份', trigger: 'change' }],
});

const initEdit = (row) => {
    if (row) {
        formData.value = Object.assign({}, row)
        coalData.value = formData.value.CoalPriceStr ? JSON.parse(formData.value.CoalPriceStr) : {}
    }
}
const submitForm = () => {
    ruleFormRef.value.validate(valid => {
        if (valid) {
            formData.value.CoalPriceStr = JSON.stringify(coalData.value)
            SavePriceStandard(formData.value).then(res => {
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