<template>
    <div>
        <!-- {{ formData }} -->
        <el-form
ref="ruleFormRef" style="width: 85%; margin: auto" :model="formData" :rules="rules" label-width="auto"
            status-icon>
            <!-- <el-form-item label="工艺系统" prop="processSystem">
                <el-select v-model="formData.processSystem" placeholder="请选择"  style="width: 210px">
                    <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-form-item> -->
            <el-form-item label="原因类别" prop="causeCategory">                
                <el-input v-model="formData.causeCategory"  style="width: 210px;" />
            </el-form-item>
            <el-form-item label="异常原因" prop="exceptionCause">                
                <el-input v-model="formData.exceptionCause"  style="width: 210px;" />
            </el-form-item>
            <el-form-item label="数据指标" prop="dataIndicator">                
                <el-input v-model="formData.dataIndicator"  style="width: 210px;" />
            </el-form-item>
            <el-form-item label="指标单位" prop="indicatorUnit">                
                <el-input v-model="formData.indicatorUnit"  style="width: 210px;" />
            </el-form-item>
            <!-- <el-form-item label="优先级" prop="priority">
                <el-select v-model="formData.priority" placeholder="请选择"  style="width: 210px">
                    <el-option v-for="item in level" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-form-item> -->
            <!-- <el-form-item label="平均带煤量(t/h)" prop="avgCoalVolumeStandard">
                <el-input-number
v-model="formData.avgCoalVolumeStandard" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="有效带煤量(t/h)" prop="validCoalVolumeStandard">
                <el-input-number
v-model="formData.validCoalVolumeStandard" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item> -->
            <el-form-item label="启用停用" prop="enableDisable">
                <el-switch v-model="formData.enableDisable" width="20px" height="15px" />                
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
import { SaveFlatReasonConfig } from '@/api/aIAnalytics';
import { ElMessage,ElSwitch } from 'element-plus';
import { object } from 'vue-types';
import { defineEmits, ref, defineProps, onMounted } from 'vue';

const options = [
  {
    value: '压滤系统',
    label: '压滤系统',
  },
  {
    value: '主洗系统',
    label: '主洗系统',
  },
  {
    value: '原煤系统',
    label: '原煤系统',
  }
]

const level = [
  {
    value: '1',
    label: '1',
  },
  {
    value: '2',
    label: '2',
  },
  {
    value: '3',
    label: '3',
  }
]

const emit = defineEmits(['closeDialog'])
const ruleFormRef = ref(null)

const formData = ref({
    Id: 0,
    causeCategory: '',//
    exceptionCause: '',// 
    dataIndicator:  '',// 
    indicatorUnit: '',// 
    enableDisable: true,// 
   
    
});

const rules = reactive({
    causeCategory: [{ required: true, message: '请选择原因类别', trigger: 'change' }],
    exceptionCause: [{ required: true, message: '请输入异常原因', trigger: 'change' }],
    dataIndicator: [{ required: true, message: '请选择数据指标', trigger: 'change' }],
    indicatorUnit: [{ required: true, message: '请选择指标单位', trigger: 'change' }],
    enableDisable: [{ required: true, message: '请选择启用停用', trigger: 'blur' }],
  
});


const initEdit = (row) => {
    if (row) {
        formData.value = Object.assign({}, row)
    }
}
const submitForm = () => {
    ruleFormRef.value.validate(valid => {
        if (valid) {
            SaveFlatReasonConfig(formData.value).then(res => {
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