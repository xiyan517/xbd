<template>
    <div>
        <el-card>
            <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
        </el-card>
        <el-card class="mt-1">
            <!-- {{ baseUrl + filePath }} -->
            <vue-office-docx style="min-height: 70vh;" v-if="filePath" :src="baseUrl + filePath" @rendered="rendered"
                @error="errorHandler" />
        </el-card>
    </div>
</template>
<script setup>
import '@vue-office/docx/lib/index.css'
import VueOfficeDocx from '@vue-office/docx'
import moment from 'moment';
import { GetProductAnalysisWord } from '@/api/manage';

const baseUrl = import.meta.env.VITE_API_BASE_PATH
const filePath = ref('')
// 搜索框
const SearchList = {
    quck: [
        { type: 'monthpick', label: '', key: 'ToDay', isclarable: false, default: moment().format("YYYY-MM-DD") },
    ],
};
// 搜索按钮回调事件
function search(data) {
    filePath.value = ""
    GetProductAnalysisWord(data.ToDay).then((res) => {
        filePath.value = res.data
    });
}
const rendered = () => {
    console.log("渲染完成")
}

const errorHandler = () => {
    console.log("渲染失败")
}

onMounted(() => {
    search({ ToDay: moment().format('YYYY-MM-DD') })
})
</script>
  