<template>
    <div>
        <el-card class="box-card">
            <el-form :model="form" :rules="rules" ref="dataFormRef" label-width="170px">

                <el-form-item label="年月" prop="yearMonth">
                    <el-date-picker v-model="form.yearMonth" value-format='YYYY-MM' type='month' placeholder="选择年月" />
                </el-form-item>
                <el-form-item label="煤种" prop="coaltypeName">
                    <el-select
                        v-model="form.coaltypeId"
                        placeholder="请选择煤种"
                        @change="handleCoaltypeChange"
                        :style="{ width: '220px' }"
                    >
                        <el-option v-for="el in option" :key="el.value" :label="el.label" :value="el.value" />
                    </el-select>
                </el-form-item>
                <el-form-item label="方案名称" prop="ashName">
                    <el-input v-model="form.ashName" placeholder="请填写方案名称" :style="{ width: '220px' }" />
                </el-form-item>
                <el-form-item label="下限" prop="lowerLimit">
                    <el-input v-model="form.lowerLimit" placeholder="请填写下限" :style="{ width: '220px' }" />
                </el-form-item>
                <el-form-item label="中间值" prop="midValue">
                    <el-input v-model="form.midValue" placeholder="请填写中间值" :style="{ width: '220px' }" />
                </el-form-item>
                <el-form-item label="上限" prop="upperLimit">
                    <el-input v-model="form.upperLimit" placeholder="请填写上限" :style="{ width: '220px' }" />
                </el-form-item>


                <el-form-item>
                    <el-button type="primary" @click="handleSubmit()">提交</el-button>
                </el-form-item>
            </el-form>

        </el-card>
    </div>
    
</template>

<script lang='ts' setup>
import { GetCoalTypeSelectList, Add, Edit } from "@/api/ashgrade";
import { ElMessage } from "element-plus";
// 验证信息
const rules = {
    ashName: [
        { required: true, message: '请输入方案名称', trigger: 'blur' },
    ],
    lowerLimit: [
        { required: true, message: '请输入下限', trigger: 'blur' },
    ],
    midValue: [
        { required: true, message: '请输入中间值', trigger: 'blur' },
    ],
    upperLimit: [
        { required: true, message: '请输入上限', trigger: 'blur' },
    ],
    coaltypeId: [
        { required: true, message: '请选择煤种', trigger: 'change' },
    ],
    yearMonth: [
        { required: true, message: '请选择年月', trigger: 'change' },
    ]
}
const option = ref([]) as any
const loading = ref(false) // 加载中...
const form = ref({ ashId: 0, ashName: "", lowerLimit: "", midValue: "", upperLimit: "", coaltypeId: null, yearMonth: "" })// 表单信息
const dataFormRef = ref()// 表单ref

function handleSubmit() {
    dataFormRef.value.validate((isValid: boolean) => {
        loading.value = true;
        if (isValid) {
            if (form.value.ashId) {
                Edit(form.value).then((res: any) => {
                    ElMessage.success(res.msg);
                    emit("e-data")
                }).finally(() => (loading.value = false));
            } else {
                Add(form.value).then((res: any) => {
                    ElMessage.success(res.msg);
                    emit("e-data")
                }).finally(() => (loading.value = false));
            }
        } else {
            loading.value = false;
            ElMessage.error("请填写所有必填项");
        }
    })
}

function handleCoaltypeChange() {
    const selectedCoaltype = option.value.find((el: any) => el.value === form.value.coaltypeId);
    if (selectedCoaltype) {
        form.value.ashName = selectedCoaltype.label;
    }
}

const emit = defineEmits(["e-data"]);
// 加载数据
onMounted(() => {
    GetCoalTypeSelectList().then((res) => {
        const list = Array.isArray(res.data) ? res.data : []
        option.value = list.map((item: any) => ({
            label: item.label ?? item.typeName ?? '',
            value: String(item.value ?? item.id ?? '')
        }))
    })
});

function init(row: any) {
    form.value.ashId = row.ashId
    form.value.ashName = row.ashName
    form.value.lowerLimit = row.lowerLimit
    form.value.midValue = row.midValue
    form.value.upperLimit = row.upperLimit
    form.value.coaltypeId = row.coaltypeId
    form.value.yearMonth = row.yearMonth
}
defineExpose({
    init
})
</script>
<style scoped lang='less'></style>