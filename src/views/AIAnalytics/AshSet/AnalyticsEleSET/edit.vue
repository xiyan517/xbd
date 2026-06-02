<template>
    <div>
        <!-- {{ formData }} -->
        <el-form
ref="ruleFormRef" style="width: 85%; margin: auto" :model="formData" :rules="rules" label-width="auto"
            status-icon>
            <el-form-item label="产品" prop="coalSort">
                <el-select v-model="formData.coalSort" placeholder="请选择"  style="width: 210px">
                    <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-form-item>
            <el-form-item label="异常原因" prop="abnormalReason">                
                <el-input v-model="formData.abnormalReason"  style="width: 210px;" />
            </el-form-item>
            <el-form-item label="自动分析" prop="startSwitch">
                <el-switch v-model="formData.startSwitch" width="20px" height="15px" />                
            </el-form-item>
            <el-form-item label="优先级" prop="priority">
                <el-select v-model="formData.priority" placeholder="请选择"  style="width: 210px">
                    <el-option v-for="item in level" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-form-item>
            <el-form-item label="数值上限" prop="upperLimit">
                <el-input-number
v-model="formData.upperLimit" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
            </el-form-item>
            <el-form-item label="数值下限" prop="lowerLimit">
                <el-input-number
v-model="formData.lowerLimit" :precision="2" :step="0.1" :min="0"
                    style="width: 210px;" />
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
import { SaveAlarmConfig } from '@/api/aIAnalytics';
import { ElMessage,ElSwitch } from 'element-plus';
import { object } from 'vue-types';
import { defineEmits, ref, defineProps, onMounted } from 'vue';

const options = [
  {
    value: '精煤',
    label: '精煤',
  },
  {
    value: '矸石',
    label: '矸石',
  },
  {
    value: '原煤',
    label: '原煤',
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
    coalSort: '',//产品
    abnormalReason: '',// 异常原因 
    startSwitch:  true,// 自动分析
    priority: 1,// 优先级
    upperLimit: 0,// 上限    
    lowerLimit: 0,// 下限
    
});

const rules = reactive({
  coalSort: [{ required: true, message: '请选择产品', trigger: 'change' }],
  abnormalReason: [{ required: true, message: '请输入异常原因', trigger: 'blur' }],
  startSwitch: [{ required: true, message: '请选择自动分析', trigger: 'change' }],
  priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
  upperLimit: [{ required: true, message: '请输入数值上限', trigger: 'blur' }],
  lowerLimit: [{ required: true, message: '请输入数值下限', trigger: 'blur' }],
});


const initEdit = (row) => {
    if (row) {
        formData.value = Object.assign({}, row)
    }
}
const submitForm = () => {
    ruleFormRef.value.validate(valid => {
        if (valid) {
            SaveAlarmConfig(formData.value).then(res => {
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