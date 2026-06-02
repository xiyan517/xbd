<template>
    <div>
        <el-form
ref="ruleFormRef" style="width: 85%; margin: auto" :model="formData" :rules="rules" label-width="auto"
            status-icon>
            <el-form-item label="编号" prop="Code">
                <el-input v-model="formData.Code" disabled placeholder="自动生成" />
            </el-form-item>
            <el-form-item label="风险等级" prop="DangerType">
                <el-select v-model="formData.DangerType" placeholder="请选择风险等级">
                    <el-option
:label="item.label" :value="item.value" v-for="(item, index) in optionsLv"
                        :key="index" />
                </el-select>
            </el-form-item>
            <el-form-item label="排查类型" prop="Way">
                <el-select v-model="formData.Way" placeholder="请选择排查类型">
                    <el-option
:label="item.label" :value="item.value" v-for="(item, index) in optionsPC"
                        :key="index" />
                </el-select>
            </el-form-item>
            <el-form-item label="设备名称" prop="Equipment">
                <el-select v-model="formData.Equipment" placeholder="请选择设备名称" allow-create filterable>
                    <el-option
:label="item.label" :value="item.value" v-for="(item, index) in optionsEqu"
                        :key="index" />
                </el-select>
            </el-form-item>
            <el-form-item label="隐患位置" prop="DangerAddress">
                <el-select v-model="formData.DangerAddress" placeholder="请选择隐患位置" allow-create filterable>
                    <el-option
:label="item.label" :value="item.value" v-for="(item, index) in optionsAddress"
                        :key="index" />
                </el-select>
            </el-form-item>
            <el-form-item label="隐患信息" prop="HazardInfo">
                <el-input v-model="formData.HazardInfo" type="textarea" />
            </el-form-item>
            <el-form-item label="备注" prop="Remark">
                <el-input v-model="formData.Remark" type="textarea" />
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
import { GetDangerEquipmentList, GetDangerAddressList, SaveHiddenDangerApply } from '@/api/safety';
import { ElMessage } from 'element-plus';
const emit = defineEmits(['closeDialog'])
const ruleFormRef = ref()
const formData = ref({
    Code: '',
    DangerType: '低风险',
    Way: '日常检查',
    State: "申请中",
    Equipment: '',
    DangerAddress: '',
    HazardInfo: "",
    Remark: ''
});

const rules = reactive({
    DangerType: [{ required: true, message: '请选择风险等级', trigger: 'change' }],
    Way: [{ required: true, message: '请选择排查类型', trigger: 'change' }],
    DangerAddress: [{ required: true, message: '请选择隐患位置', trigger: 'change' }],
    HazardInfo: [{ required: true, message: '请填写隐患信息', trigger: 'blur' }],
});

const optionsPC = [
    { label: '综合检查', value: '综合检查' },
    { label: '专业检查', value: '专业检查' },
    { label: '季节性检查', value: '季节性检查' },
    { label: '节假日检查', value: '节假日检查' },
    { label: '日常检查', value: '日常检查' },
]
const optionsEqu = ref([])

const optionsAddress = ref([])

const optionsLv = [
    { label: '低风险', value: '低风险' },
    { label: '中等风险', value: '中等风险' },
    { label: '高风险', value: '高风险' },
    { label: '重大风险', value: '重大风险' },
]
const initEdit = (row) => {
    formData.value = row
}
const submitForm = () => {
    ruleFormRef.value.validate(valid => {
        if (valid) {
            console.log("formData", formData.value);
            SaveHiddenDangerApply(formData.value).then(res => {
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

onMounted(() => {
    // 获取隐患设备
    GetDangerEquipmentList().then(res => {
        console.log("GetDangerEquipmentList", res);
        optionsEqu.value = res.data
    })
    // 获取隐患位置
    GetDangerAddressList().then(res => {
        console.log("GetDangerAddressList", res);
        optionsAddress.value = res.data
    })
})

</script>

<style></style>