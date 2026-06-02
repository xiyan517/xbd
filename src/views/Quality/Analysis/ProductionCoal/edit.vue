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
            <el-form-item label="矿别" prop="CoalName">
                <el-input v-model="baseData.CoalName" placeholder="请输入矿别" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="灰分(Ad)" prop="Hf">
                <el-input-number v-model="baseData.Hf" placeholder="请输入灰分" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="挥发分(Vd)" prop="Hff">
                <el-input-number v-model="baseData.Hff" placeholder="请输入挥发分" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="挥发分(Vdaf)" prop="VHff">
                <el-input-number v-model="baseData.VHff" placeholder="请输入挥发分" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="干燥基全硫(St,d)" prop="Gzjql">
                <el-input-number v-model="baseData.Gzjql" placeholder="请输入干燥基全硫" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="胶质层厚度(Y)" prop="Jzchd">
                <el-input-number v-model="baseData.Jzchd" placeholder="请输入胶质层厚度" style="width: 200px;" />
            </el-form-item>
            <el-form-item label="G" prop="G">
                <el-input-number v-model="baseData.G" placeholder="请输入G" style="width: 200px;" />
            </el-form-item>
            <br />
            <el-form-item label="备注" prop="Remark" style="width: 600px;">
                <el-input v-model="baseData.Remark" type="textarea" :rows="4" placeholder="请输入备注" />
            </el-form-item>
        </el-form>

        <div style="width: 70%;margin: auto;">
            <el-upload
:file-list="fileList" :limit="1" class="upload-demo" drag
                :action="baseUrl + '/api/Upload/Upload'" multiple show-file-list :on-success="handleUploadSuccess"
                :on-error="handleUploadError" :on-remove="handleRemove">
                <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                <div class="el-upload__text">
                    拖动文件或 <em>点击上传</em>
                </div>
                <template #tip>
                    <div class="el-upload__tip">
                    </div>
                </template>
            </el-upload>
        </div>
        <div class="w-full m-auto flex mt-10">
            <div class="flex-1"></div>
            <el-button type="primary" @click="saveData" class="">保存</el-button>
        </div>
    </el-card>
</template>

<script setup>
import { ElMessage, ElUpload, ElIcon, ElTimePicker } from 'element-plus';
import { UploadFilled } from '@element-plus/icons-vue';
import { SaveQualityRawCoal, GetQualityRawCoalById } from '@/api/quality'
import moment from 'moment';
const emit = defineEmits(['closeDialog'])
const baseUrl = import.meta.env.VITE_API_BASE_PATH
const fileData = ref(null)
const fileList = ref([])
const baseData = ref({
    Date: moment().format("YYYY-MM-DD"), // 日期
    Time: moment().format("HH:mm"), // 时间
    CoalName: "",// 矿别
    VHff: 0, // 挥发分(Vdaf)
    Hff: 0, // 挥发分(Vd)
    Hf: 0, // 灰分(Ad)
    IsReport: false, // 检测报告
    Gzjql: 0, // 干燥基全硫(St,d)
    Batch: "", // 批次号
    G: 0, // G
    Jzchd: 0, // 胶质层厚度(Y)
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
        { required: true, message: '请输入矿别', trigger: 'blur' },
    ],
}

const initEdit = (rowId) => {
    console.log("initEdit")
    if (rowId) {
        GetQualityRawCoalById(rowId).then(res => {
            if (res.code == 200) {
                let data = JSON.parse(res.data)
                // console.log("-----------", data)
                baseData.value = { ...data.data }
                if (data.file) {
                    fileList.value[0] = {
                        name: data.file.FileName,
                        url: data.file.FilePath,
                    }
                    fileData.value = data.file
                } else {
                    fileList.value = []
                    fileData.value = null
                }

            } else {
                ElMessage.error(res.msg)
            }
        });
    }

}

const handleUploadSuccess = (response) => {
    // console.log(response)
    let data = response.data
    fileData.value = {
        FileName: data.fileName,
        FileSize: data.size,
        FileType: data.contentType,
        FilePath: data.fileUrl,
        Source: "生产煤检测",
    }
    baseData.value.IsReport = true
}
const handleUploadError = (err, file, fileList) => {
    console.log(err, file, fileList)
}
const handleRemove = (file, fileList) => {
    console.log(file, fileList)
    fileData.value = null
    baseData.value.IsReport = false
}

const saveData = () => {
    ruleFormRef.value.validate((valid, fields) => {
        if (valid) {
            let data = {
                data: baseData.value,
                fileData: fileData.value
            }
            SaveQualityRawCoal(data).then(res => {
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


<style scoped>
.avatar-uploader .avatar {
    width: 120px;
    height: 120px;
    display: block;
}
</style>

<style>
.avatar-uploader .el-upload {
    border: 1px dashed var(--el-border-color);
    border-radius: 6px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: var(--el-transition-duration-fast);
}

.avatar-uploader .el-upload:hover {
    border-color: var(--el-color-primary);
}

.el-icon.avatar-uploader-icon {
    font-size: 28px;
    color: #8c939d;
    width: 120px;
    height: 120px;
    text-align: center;
}
</style>