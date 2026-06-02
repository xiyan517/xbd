<template>
    <el-card>
        <template #header>
            <div class="card-header flex">
                <span class="flex-1 color-blue font-bold font-size-7">{{ userName }}</span>
                <!-- <el-button :icon="UploadFilled" type="primary" @click="upLoadFile" plain>上传报告</el-button> -->
                <el-button :icon="CircleCheck" type="primary" plain @click="saveData">保存</el-button>
            </div>
        </template>
        <div>
            <div class="flex items-center m-5">
                <span class="font-bold mr-5 font-size-4">健康状态:</span>
                <el-radio-group v-model="baseData.HealthState">
                    <el-radio value="健康" border>健康</el-radio>
                    <el-radio value="良好" border>良好</el-radio>
                    <el-radio value="一般" border>一般</el-radio>
                    <el-radio value="较差" border>较差</el-radio>
                </el-radio-group>
            </div>
            <div class="flex items-center m-5">
                <span class="font-bold mr-8 font-size-4">职业病:</span>
                <el-input
v-model="baseData.Disease" style="width: 300px;" placeholder="请输入职业病" type="textarea"
                    :rows="2" />
            </div>
            <div style="width: 70%;margin: auto;">
                <div class="text-center mb-2 color-blue font-bold">
                    上传报告
                </div>
                <el-upload
class="upload-demo" drag :action="baseUrl + '/api/Upload/Upload'" multiple show-file-list
                    :on-success="handleUploadSuccess" :on-error="handleUploadError" :on-remove="handleRemove">
                    <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                    <div class="el-upload__text">
                        拖动文件或 <em>点击上传</em>
                    </div>
                    <template #tip>
                        <div class="el-upload__tip">
                            <!-- jpg/png files with a size less than 500kb -->
                        </div>
                    </template>
                </el-upload>
            </div>
        </div>
        <el-divider content-position="center">体检报告</el-divider>
        <div>
            <el-table
:data="historyFileList" border :header-cell-style="{ background: '#eef1f6', color: '#606266' }"
                :row-style="{ height: 40 + 'px' }" :cell-style="{ padding: 0 + 'px' }" :stretch="true"
                style="width: 100%;">
                <el-table-column label="序号" align="center" fixed width="80" type="index" />
                <el-table-column prop="FileName" label="文件名称" :align="'center'" show-overflow-tooltip />
                <el-table-column prop="FileSize" label="文件大小" :align="'center'">
                    <template #default="scope">
                        {{ (Number(scope.row.FileSize) / 1024).toFixed(2) }}MB
                    </template>
                </el-table-column>
                <el-table-column prop="FileType" label="文件类型" :align="'center'" show-overflow-tooltip />
                <el-table-column :fixed="'right'" label="操作" align="center" :width="120">
                    <template #default="scope">
                        <el-button
type="success" :icon="Download" circle plain size="small"
                            @click="handleDownLoad(scope.row, scope.$index)" />
                    </template>
                </el-table-column>
            </el-table>
        </div>
    </el-card>
</template>

<script setup>
import { SaveSafetyHealth } from '@/api/safety'
import { Download, UploadFilled, CircleCheck } from '@element-plus/icons-vue';
import { ElRadioGroup, ElRadio, ElDivider, ElMessage, ElUpload, ElIcon } from 'element-plus';
import { GetFileList } from '@/api/common'
const emit = defineEmits(['closeDialog'])
const baseUrl = import.meta.env.VITE_API_BASE_PATH
const userName = ref("")
const historyFileList = ref([]) // 附件列表
const fileList = ref([]) // 上传文件列表
const baseData = ref({
    HealthState: "健康",
    Disease: "",
    UserId: 0
})
const init = (row) => {
    userName.value = row.UserName
    baseData.value = {
        HealthState: row.HealthState || "健康",
        Disease: row.Disease || "无",
        UserId: row.Id
    }

    // console.log(row)
    // 获取附件记录
    GetFileList("职业健康", row.Id).then(res => {
        // console.log(res)
        historyFileList.value = JSON.parse(res.data)
    })

}

const handleUploadSuccess = (res) => {
    console.log("上传成功", res)
    fileList.value.push(res.data)
}

const handleUploadError = (e) => {
    console.log("上传失败", e)
}

const handleRemove = (file, fileList) => {
    console.log(file, fileList);
    fileList.value = [...fileList]
    console.log("移除文件");
}

const saveData = () => {
    let files = fileList.value.map(el => {
        return {
            FileName: el.fileName,
            FileSize: el.size,
            FilePath: el.fileUrl,
            FileType: el.contentType,
            Source: "职业健康",
        }
    })

    let data = {
        data: baseData.value,
        fileList: files
    }

    console.log("保存数据")
    SaveSafetyHealth(data).then(res => {
        console.log(res)
        if (res.code == 200) {
            ElMessage.success("保存成功")
            closeDialog()
        } else {
            ElMessage.error(res.msg)
        }
    })
}

// 下载文件
const handleDownLoad = (row, index) => {
    // console.log(row, index);

    window.open(baseUrl + row.FilePath)
}

const closeDialog = () => {
    emit("closeDialog")
}
defineExpose({
    init
})
</script>

<style></style>