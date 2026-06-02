<template>
    <el-card>
        <el-form
:inline="true" ref="ruleFormRef" :model="baseData" :rules="rules" label-width="auto"
            class="demo-ruleForm" status-icon>
            <el-form-item label="日期" prop="Date">
                <el-date-picker
v-model="baseData.Date" type="date" placeholder="请选择开始时间" format="YYYY-MM-DD"
                    value-format="YYYY-MM-DD" :clearable="false" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="时间" prop="Time">
                <el-time-picker
v-model="baseData.Time" format="HH:mm" value-format="HH:mm" placeholder="请选择时间"
                    style="width: 200px;" />
            </el-form-item>
            <el-form-item label="检测产品" prop="CoalName">
                <el-input v-model="baseData.CoalName" placeholder="请输入检测产品" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="水分" prop="Sf">
                <el-input-number v-model="baseData.Sf" placeholder="请输入水分" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="灰分" prop="Hf">
                <el-input-number v-model="baseData.Hf" placeholder="请输入灰分" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="浮物" prop="Fw">
                <el-input-number v-model="baseData.Fw" placeholder="请输入浮物" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="中间物" prop="Zjw">
                <el-input-number v-model="baseData.Zjw" placeholder="请输入中间物" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="沉物" prop="Cw">
                <el-input-number v-model="baseData.Cw" placeholder="请输入沉物" style="width: 200px;" />
            </el-form-item>
            <br />
            <el-form-item label="备注" prop="Remark" style="width: 350px;">
                <el-input v-model="baseData.Remark" type="textarea" :rows="4" placeholder="请输入备注" />
            </el-form-item>
        </el-form>

        <div class="w-full m-auto flex mt-10">
            <div class="flex-1"></div>
            <el-button type="primary" @click="saveData" class="">保存</el-button>
        </div>
    </el-card>
</template>

<script setup>
import { ElMessage, ElTimePicker } from 'element-plus';
import { SaveQualityProcessCoal, GeQualityProcessCoalById } from '@/api/quality'
import moment from 'moment';
const emit = defineEmits(['closeDialog'])
const baseData = ref({
    Date: moment().format("YYYY-MM-DD"), // 日期
    Time: moment().format("HH:mm"), // 时间
    CoalName: "",// 检测产品
    Sf: 0, // 水分
    Hf: 0, // 灰分
    Fw: 0, // 浮物
    Zjw: 0, // 中间物
    Cw: 0, // 沉物
    Remark: "", // 备注
})
const ruleFormRef = ref()
const rules = {
    Date: [
        { required: true, message: '请输入编号', trigger: 'blur' },
    ],
    Time: [
        { required: true, message: '请输入名称', trigger: 'blur' },
    ],
    CoalName: [
        { required: true, message: '请输入检测产品', trigger: 'blur' },
    ],
}

const initEdit = (rowId) => {
    // console.log("initEdit")
    if (rowId) {
        GeQualityProcessCoalById(rowId).then(res => {
            if (res.code == 200) {
                let data = JSON.parse(res.data)
                // console.log("-----------", data)
                baseData.value = { ...data }
            } else {
                ElMessage.error(res.msg)
            }
        });
    }

}
const saveData = () => {
    ruleFormRef.value.validate((valid, fields) => {
        if (valid) {
            SaveQualityProcessCoal(baseData.value).then(res => {
                if (res.code == 200) {
                    ElMessage.success("保存成功")
                    closeDialog()
                } else {
                    ElMessage.error(res.msg)
                }
            })
        } else {
            ElMessage.error("请完善表单信息")
            console.log('error submit!', fields)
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
    console.log('mounted')
})
</script>

<style></style>