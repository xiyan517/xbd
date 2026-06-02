<template>
  <div>
    <el-card>
      <SearchBox @search="search" :searchList="SearchList" ref="searchBoxRef" />
      <el-button class="ml-1" type="primary" @click="handleAdd()" :icon="Plus" round>添加</el-button>
    </el-card>
    <el-card class="mt-1" id="printMe">
      <div class="font-bold text-center">月度价格标准</div>
      <el-table
class="mt-4" style="width: 100%" :data="tableData" border :height="tablePageHeight + 'px'"
        ref="mytablepage"
        :header-cell-style="{ background: 'var(--header-bg, #eef1f6)', color: 'var(--header-color, #606266)' }">
        <!-- <el-table-column label="序号" align="center" fixed width="80" v-if="rowNumber" type="index" /> -->
        <el-table-column label="月份" align="center" fixed width="120" prop="Month">
          <template #default="scope">{{ moment(scope.row.Month).format("MM") }}</template>
        </el-table-column>
        <el-table-column
v-for="(th, key) in dataColumns" :key="key" :prop="th.key" :label="th.name" :align="'center'"
          :show-overflow-tooltip="true" />
        <el-table-column label="加工费" align="center" :show-overflow-tooltip="true" prop="ProcesPrice" />
        <el-table-column label="入洗价格" align="center" :show-overflow-tooltip="true" prop="RawCoalPrice" />
        <el-table-column label="备注" align="center" :show-overflow-tooltip="true" prop="Remark" />
        <el-table-column label="创建人" align="center" :show-overflow-tooltip="true" prop="UserName" />
        <el-table-column label="创建时间" align="center" :show-overflow-tooltip="true" prop="CreateDate">
          <template #default="scope">{{ moment(scope.row.CreateDate).format("YYYY-MM-DD") }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" fixed="right" width="150">
          <template #default="scope">
            <el-button :size="'small'" :type="'primary'" plain @click="handleEdit(scope.row, index)" :class="'ml-1'">
              <span v-text="'修改'"></span>
            </el-button>
            <el-button :size="'small'" :type="'danger'" plain @click="handleDel(scope.row, index)" :class="'ml-1'">
              <span v-text="'删除'"></span>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <Dialog
:title="dialogTitle" v-model="dialogVisible" :close-on-click-modal="false" :destroy-on-close="true"
      :append-to-body="true" width="520px">
      <edit ref="editRef" @close-dialog="closeDialog" :dataColumns="dataColumns" />
    </Dialog>

  </div>
</template>

<script setup>
import { Dialog } from '@/components/Dialog'
import edit from './edit.vue';
import moment from 'moment';
import { DelPriceStandard, GetPriceStandardTitle, GetPriceStandardPage } from '@/api/manage';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
// 搜索框
const SearchList = {
  quck: [
    { type: 'yearpick', label: '', key: 'DateYear', isclarable: false, default: moment().format("YYYY") },
  ],
};
const dialogVisible = ref(false)
const dialogTitle = ref('')
const editRef = ref()
const dataColumns = ref([])
const tableData = ref([])
const tablePageHeight = window.innerHeight - 375;

// 搜索按钮回调事件
function search(data) {
  console.log('search', data);
  GetPriceStandardPage(data.DateYear).then(res => {
    console.log("res", res)
    let data = JSON.parse(res.data)
    let list = data.map(el => {
      if (el.CoalPriceStr) {
        let strData = JSON.parse(el.CoalPriceStr)
        el = { ...el, ...strData }
      }
      return el
    })
    tableData.value = list
  })
}

function handleAdd() {
  dialogTitle.value = '新增月度价格标准'
  dialogVisible.value = true
  nextTick(() => {
    editRef.value.initEdit()
  })
}

function handleEdit(row, index) {
  dialogTitle.value = '修改月度价格标准'
  dialogVisible.value = true
  nextTick(() => {
    editRef.value.initEdit(row)
  })
}

function handleDel(row, index) {
  ElMessageBox.confirm(`确定要执行${name}吗？`, '是否继续?', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    DelPriceStandard(row.Id).then(res => {
      if (res.code === 200) {
        ElMessage.success('删除成功');
        closeDialog()
      } else {
        ElMessage.error('删除失败' + res.msg);
      }
    })
  }).catch(() => {
    ElMessage({
      type: 'info',
      message: '取消操作！',
    });
  });
}
function closeDialog() {
  dialogVisible.value = false
  search({ DateYear: moment().format("YYYY") })
}
onMounted(() => {
  GetPriceStandardTitle().then(res => {
    // console.log("res", res);
    dataColumns.value = JSON.parse(res.data)
  })
  search({ DateYear: moment().format("YYYY") })
})
</script>

<style></style>