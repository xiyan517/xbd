<template>
    <div v-loading="loading">
        <UniverSheet :sheetData="sheetData" />
    </div>
</template>

<script setup lang="ts">
import { GetAllSheetTypeList } from '@/api/onlineUniver'
import { ElMessage, ElMessageBox } from "element-plus";
import { UniverSheet } from '@/components/UniverSheet'

const loading = ref(false)


const sheetData = ref({})

onMounted(() => {
    // 获取所有excel类型模板名称
    loading.value = true
    GetAllSheetTypeList("Sheet", "生产数据").then((val) => {
        if (val.code == 200) {
            if (val.data.length > 0) {
                sheetData.value = JSON.parse(val.data[0].json)
            }
        } else {
            ElMessage.warning("获取模板失败")
        }
        loading.value = false
    })
})
</script>

<style></style>