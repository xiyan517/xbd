<template>
    <el-descriptions border :column="columnNum" :size="sizeDes">
        <template #title>
            <div class="flex justify-between">
                <span class='border-5 pl-3 border-l-style-solid border-blue'>{{ titleDes }}</span>
            </div>
        </template>
        <el-descriptions-item
v-for="(item, index) in desList" :key="index" :rowspan="item.rowspan || 1"
            :span="item.colSpan || 1" :label="item.label" :width="item.cloWidth" label-align="right"
            align="item.colAlign || 'center'">
            <el-image v-if="item.showtype == 'img'" style="width: 100px;" :src="baseUrl + item.value" />
            <el-tag v-else-if="item.showtype == 'tag'">
                {{ item.value }}
            </el-tag>
            <span v-else v-html="item.value"></span>
        </el-descriptions-item>
    </el-descriptions>
</template>
<script setup>
import { ref, reactive, watch, onMounted, computed } from 'vue';
import { ElTag, ElImage, ElDescriptions, ElDescriptionsItem } from 'element-plus';

const baseUrl = import.meta.env.VITE_API_BASE_PATH
const props = defineProps({
    // 列表数据
    desList: {
        type: Array,
        default: () => {
            return [
                // { rowspan: 1, label: '姓名', value: '王小虎', showtype: "text/tag/img", cloWidth: "140", colAlign: "center", colSpan: 1 }
            ]
        },
    },
    // 标题
    titleDes: {
        type: String,
        default: () => {
            return ""
        },
    },
    // 表格列数
    columnNum: {
        type: Number,
        default: () => {
            return 3
        },
    },
    // 尺寸
    sizeDes: {
        type: String,
        default: () => {
            return "default" //'' | 'large' | 'default' | 'small'
        },
    },
});


onMounted(() => {
    // reloadTable();
});

</script>

<style lang="less" scoped></style>