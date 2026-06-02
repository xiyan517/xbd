<template>
    <div>
        <el-descriptions title="动火申请单" :column="2" style="width: 1100px;" class="ma" border>
            <template #extra>
                <el-button type="primary" @click="submitForm">提交</el-button>
            </template>
            <!-- <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-code" class="mr-1" />
                        申请编号
                    </div>
                </template>
                <span>
                    {{ formData.Code || '自动生成' }}
                </span>
            </el-descriptions-item> -->
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        动火等级
                    </div>
                </template>
                <el-radio-group v-model="formData.HotLv">
                    <el-radio :value="item.value" :key="index" size="small" border v-for="(item, index) in optionsLv">{{
                        item.label
                        }}</el-radio>
                </el-radio-group>
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        申请人
                    </div>
                </template>
                <el-input v-model="formData.ApplyName" style="width: 220px" placeholder="请填写申请人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-code" class="mr-1" />
                        申请单位
                    </div>
                </template>
                <el-input v-model="formData.ApplyUnit" style="width: 220px" placeholder="请填写申请单位" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-company" class="mr-1" />
                        车间名称
                    </div>
                </template>
                <el-input v-model="formData.WorkShop" style="width: 220px" placeholder="请填写车间名称" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        动火区域
                    </div>
                </template>
                <el-input v-model="formData.Address" style="width: 220px" placeholder="请填写动火区域" />
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        动火方式
                    </div>
                </template>
                <el-input v-model="formData.HotWay" style="width: 220px" placeholder="请填写动火方式" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        开始时间
                    </div>
                </template>
                <el-date-picker
v-model="formData.BeginTime" type="datetime" placeholder="请选择开始时间"
                    format="YYYY-MM-DD HH:mm:ss" value-format="YYYY-MM-DD HH:mm:ss" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-time" class="mr-1" />
                        结束时间
                    </div>
                </template>
                <el-date-picker v-model="formData.EndTime" type="datetime" placeholder="请选择结束时间" />
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        动火人
                    </div>
                </template>
                <el-input v-model="formData.HotMan" style="width: 220px" placeholder="请填写动火人" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" :label-class-name="'my-label'">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        责任人
                    </div>
                </template>
                <el-input v-model="formData.PersonLiable" style="width: 220px" placeholder="请填写责任人" />
            </el-descriptions-item>

            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        工作内容
                    </div>
                </template>
                <Editor v-model="formData.SpecialWork" editorId="SpecialWork" height="300px" />
                <!-- <el-input v-model="formData.SpecialWork" type="textarea" rows="5" placeholder="请填写工作内容" /> -->
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        临时动火作业安全规定
                    </div>
                </template>
                <Editor v-model="formData.Clause" editorId="Clause" height="300px" />
            </el-descriptions-item>
            <el-descriptions-item label-align="right" align="left" span="2">
                <template #label>
                    <div>
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        备注
                    </div>
                </template>
                <el-input v-model="formData.Remark" type="textarea" :rows="5" placeholder="请填写备注信息" />
                <!-- <Editor v-model="formData.Remark" editorId="Remark" height="300px" /> -->
            </el-descriptions-item>
        </el-descriptions>
    </div>
</template>

<script setup>
import Editor from '@/components/Editor/src/Editor.vue';
import { GetHotworkApplyById, SaveHotworkApply } from '@/api/safety';
import { ElMessage, ElDescriptions, ElDescriptionsItem, ElRadio, ElRadioGroup } from 'element-plus';
import moment from 'moment';
const emit = defineEmits(['closeDialog'])
const formData = ref({
    ApplyName: "",
    Code: '',
    HotLv: '二级动火',
    ApplyUnit: '',
    State: "申请中",
    WorkShop: '',
    Address: '',
    HotWay: '',
    BeginTime: moment().format('YYYY-MM-DDTHH:mm:ss'),
    EndTime: moment().add(2, "hour").format('YYYY-MM-DDTHH:mm:ss'),
    HotMan: "",
    SpecialWork: "",
    Clause: "<p><strong>动火前“八不”:</strong></p><p> &nbsp; &nbsp;1、防火、灭火措施没落实不动火:</p><p> &nbsp; &nbsp;2、周围的杂物和易燃品、危险品未清除不动火:</p><p> &nbsp; &nbsp;3、附近难以移动和易燃结构物未采取安全措施不动火:</p><p> &nbsp; &nbsp;4、凡盛装过油类等易燃、可燃液体的容器、管道用后未清洗干净不动火</p><p> &nbsp; &nbsp;5、在进行高空焊接作业时，未清除地面的可燃物品和采取相应防护措施不动火</p><p> &nbsp; &nbsp;6、储存易燃易爆物品的仓库、车间和场所未采取安全措施，危险性未拔除不动火临时</p><p> &nbsp; &nbsp;7、未配备灭火器材或器材不足不动火</p><p> &nbsp; &nbsp;8、现场安全负责人不在场不动火。</p><p><strong> &nbsp; &nbsp;作业动火中“四要”:</strong></p><p> &nbsp; &nbsp;1、现场负责人要坚守岗位</p><p> &nbsp; &nbsp;2、现场负责人和动火作业人要加强观察、精心操作，发现不安全苗头时，立即停止动火</p><p> &nbsp; &nbsp;3、一旦发生火灾或爆炸事故时要立即报警组织扑救:4、动火作业人要严格执行安全操作规程</p>",
    Remark: `1.动火单位需根据动火规则要求，动火前先与动火单位确认动火安全，动火单位确认动火安全后，需对现场采取一定预防措施。\n2.申请单位施工人员必须具备相关的施工人员上岗资格证明及消防上岗证备注。\n3.施工完成后，经管理部门复查验收后，方可离开。`
});

const optionsLv = [
    { label: '一级动火', value: '一级动火' },
    { label: '二级动火', value: '二级动火' },
    { label: '特级动火', value: '特级动火' },
]
// 初始化数据
const initEdit = (rowId) => {
    if (rowId) {
        GetHotworkApplyById(rowId).then(res => {
            if (res.code == 200) {
                formData.value = JSON.parse(res.data)
            } else {
                ElMessage.error(res.msg)
            }
        });
    }
}
const submitForm = () => {
    console.log("提交")
    if (!formData.value.ApplyName) {
        return ElMessage.warning("请填写申请人")
    }
    if (!formData.value.ApplyUnit) {
        return ElMessage.warning("申请单位不可为空")
    }
    if (!formData.value.Address) {
        return ElMessage.warning("动火区域不可为空")
    }
    if (!formData.value.HotWay) {
        return ElMessage.warning("动火方式不可为空")
    }
    if (!formData.value.HotMan) {
        return ElMessage.warning("动火人不可为空")
    }
    if (!formData.value.PersonLiable) {
        return ElMessage.warning("责任人不可为空")
    }
    SaveHotworkApply(formData.value).then(res => {
        console.log("ssssssss", res);
        if (res.code == 200) {
            emit("closeDialog")
        } else {
            ElMessage.error(res.msg)
        }
    });

}

const closeDialog = () => {
    emit("closeDialog")
}
defineExpose({
    initEdit
})

onMounted(() => {

})

</script>

<style scoped>
:deep(.my-label) {
    width: 190px;
    color: #000;
    /* background: var(--el-color-success-light-9) !important; */
}
</style>