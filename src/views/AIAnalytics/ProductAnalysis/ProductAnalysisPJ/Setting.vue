<template>
  <div class="setting-page">
    <div class="panel">
      <div class="panel-head">
        <div class="panel-title-block">
          <h2 class="panel-title">评分范围设定</h2>
          <p class="panel-desc">根据数据类型建立评分模型，按照模型要求设定指标的评分范围，评价实际数据与参考指标间的差异。</p>
        </div>
        <el-button type="success" plain @click="showNoPermission">添加新指标</el-button>
      </div>
      <el-table
        :data="tableData"
        :span-method="objectSpanMethod"
        :header-cell-style="{ background: '#f8fafc', color: '#0f172a', fontWeight: '600', fontSize: '13px' }"
        class="setting-table"
      >
        <el-table-column prop="indicatorType" label="指标类型" width="100" align="center" />
        <el-table-column prop="indicatorName" label="指标名称" min-width="180" align="center" />
        <el-table-column prop="scoringModel" label="评分模型" width="120" align="center" />
        <el-table-column label="优秀区间" width="220" align="center">
          <template #default="scope">{{ scope.row.excellentRange }}</template>
        </el-table-column>
        <el-table-column label="良好区间" width="220" align="center">
          <template #default="scope">{{ scope.row.goodRange }}</template>
        </el-table-column>
        <el-table-column label="合格区间" width="220" align="center">
          <template #default="scope">{{ scope.row.acceptableRange }}</template>
        </el-table-column>
        <el-table-column label="不合格区间" width="220" align="center">
          <template #default="scope">{{ scope.row.unacceptableRange }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default>
            <el-button size="small" type="primary" plain @click="showNoPermission">修改</el-button>
            <el-button size="small" type="danger" plain @click="showNoPermission">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

function showNoPermission() {
  ElMessage.warning('权限不足')
}

const tableData = ref([
  { indicatorType: '产量', indicatorName: '精煤外销量(万吨)', scoringModel: '区间评分', excellentRange: '≥55万吨 (90-100分)', goodRange: '50-55万吨 (80-90分)', acceptableRange: '45-50万吨 (60-80分)', unacceptableRange: '> 45万吨 (0-60分)' },
  { indicatorType: '产量', indicatorName: '原煤调入量(万吨)', scoringModel: '区间评分', excellentRange: '≥120万吨 (90-100分)', goodRange: '110-120万吨 (80-90分)', acceptableRange: '100-110万吨 (60-80分)', unacceptableRange: '> 100万吨 (0-60分)' },
  { indicatorType: '产量', indicatorName: '精煤产率(折水)(%)', scoringModel: '区间评分', excellentRange: '≥47.7% (90-100分)', goodRange: '45-47.7% (80-90分)', acceptableRange: '44-45% (60-80分)', unacceptableRange: '> 44% (0-60分)' },
  { indicatorType: '效率', indicatorName: '东区主洗台时处理量(t/h)', scoringModel: '区间评分', excellentRange: '≥430t/h (90-100分)', goodRange: '425-430t/h (80-90分)', acceptableRange: '420-425t/h (60-80分)', unacceptableRange: '> 420t/h (0-60分)' },
  { indicatorType: '效率', indicatorName: '西区主洗台时处理量(t/h)', scoringModel: '区间评分', excellentRange: '≥800t/h (90-100分)', goodRange: '780-800t/h (80-90分)', acceptableRange: '760-780t/h (60-80分)', unacceptableRange: '> 750t/h (0-60分)' },
  { indicatorType: '效率', indicatorName: '东区普肥精煤灰分区间合格率(%)', scoringModel: '区间评分', excellentRange: '≥95% (90-100分)', goodRange: '90-95% (80-90分)', acceptableRange: '85-90% (60-80分)', unacceptableRange: '> 85% (0-60分)' },
  { indicatorType: '效率', indicatorName: '西区普焦精煤灰分区间合格率(%)', scoringModel: '区间评分', excellentRange: '≥95% (90-100分)', goodRange: '85-95% (80-90分)', acceptableRange: '70-85% (60-80分)', unacceptableRange: '> 70% (0-60分)' },
  { indicatorType: '效率', indicatorName: '西区高焦精煤灰分区间合格率(%)', scoringModel: '区间评分', excellentRange: '≥95% (90-100分)', goodRange: '85-95% (80-90分)', acceptableRange: '70-85% (60-80分)', unacceptableRange: '> 70% (0-60分)' },
  { indicatorType: '质量', indicatorName: '东区精煤水分(%)', scoringModel: '反向区间', excellentRange: '≤9.7% (90-100分)', goodRange: '9.6-9.7% (80-90分)', acceptableRange: '9.5-9.6% (60-80分)', unacceptableRange: '< 9.4% (0-60分)' },
  { indicatorType: '质量', indicatorName: '西区精煤水分(%)', scoringModel: '反向区间', excellentRange: '≤9.6% (90-100分)', goodRange: '10-9.8% (80-90分)', acceptableRange: '10.2-10% (60-80分)', unacceptableRange: '< 10.2% (0-60分)' },
  { indicatorType: '质量', indicatorName: '原煤灰分(%)', scoringModel: '反向区间', excellentRange: '≤40% (90-100分)', goodRange: '43-40.1% (80-90分)', acceptableRange: '45-43% (60-80分)', unacceptableRange: '< 45% (0-60分)' },
  { indicatorType: '质量', indicatorName: '煤质煤种合格率(%)', scoringModel: '区间评分', excellentRange: '≥95% (90-100分)', goodRange: '90-95% (80-90分)', acceptableRange: '85-90% (60-80分)', unacceptableRange: '> 85% (0-60分)' },
  { indicatorType: '质量', indicatorName: '西区普肥精煤灰分区间合格率(%)', scoringModel: '区间评分', excellentRange: '≥95% (90-100分)', goodRange: '85-95% (80-90分)', acceptableRange: '70-85% (60-80分)', unacceptableRange: '> 70% (0-60分)' },
  { indicatorType: '质量', indicatorName: '西区低肥精煤灰分区间合格率(%)', scoringModel: '区间评分', excellentRange: '≥95% (90-100分)', goodRange: '85-95% (80-90分)', acceptableRange: '70-85% (60-80分)', unacceptableRange: '> 70% (0-60分)' },
  { indicatorType: '质量', indicatorName: '西区1/3焦煤精煤灰分区间合格率(%)', scoringModel: '区间评分', excellentRange: '≥95% (90-100分)', goodRange: '85-95% (80-90分)', acceptableRange: '70-85% (60-80分)', unacceptableRange: '> 70% (0-60分)' },
  { indicatorType: '质量', indicatorName: '东区普肥外运精煤平均灰分(%)', scoringModel: '反向区间', excellentRange: '≤10.7% (90-100分)', goodRange: '11-10.7% (80-90分)', acceptableRange: '12-11% (60-80分)', unacceptableRange: '< 12% (0-60分)' }
])

function objectSpanMethod({ row, column, rowIndex, columnIndex }) {
  if (columnIndex !== 0) return [1, 1]
  const indicatorType = row.indicatorType
  if (rowIndex > 0 && tableData.value[rowIndex - 1].indicatorType === indicatorType) return [0, 0]
  let rowspan = 1
  for (let i = rowIndex + 1; i < tableData.value.length; i++) {
    if (tableData.value[i].indicatorType === indicatorType) rowspan++
    else break
  }
  return [rowspan, 1]
}
</script>

<style scoped>
.setting-page {
  min-height: 400px;
  padding: 0;
}
.panel {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  border: 1px solid #f1f5f9;
}
.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
  gap: 24px;
}
.panel-title-block {
  flex: 1;
}
.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
  margin: 0 0 8px 0;
}
.panel-desc {
  font-size: 13px;
  color: #64748b;
  margin: 0;
  line-height: 1.6;
}
.setting-page :deep(.el-table) {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
.setting-page :deep(.el-table th.el-table__cell),
.setting-page :deep(.el-table td.el-table__cell) {
  padding: 12px 0;
}
.setting-page :deep(.el-button--primary.is-plain) {
  border-color: #2d5a87;
  color: #2d5a87;
}
.setting-page :deep(.el-button--primary.is-plain:hover) {
  background: #f8fafc;
  border-color: #3d7ab5;
  color: #3d7ab5;
}
@media (max-width: 768px) {
  .panel-head {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
