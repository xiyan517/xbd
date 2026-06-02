<template>
  <div class="weight-page">
    <div class="panel">
      <div class="panel-head">
        <div class="panel-title-block">
          <h2 class="panel-title">指标权重设置</h2>
          <p class="panel-desc">设定指标的权重，结合生产的实际情况以及关注指标的重要程度的不同来设定以及调整不同维度数据的重要性权重。</p>
        </div>
        <el-button type="primary" @click="showNoPermission">保存设定</el-button>
      </div>

      <div class="summary-block">
        <div class="summary-row">
          <div class="summary-item"><span class="summary-label">质量</span><span class="summary-value">1800%</span></div>
          <div class="summary-item"><span class="summary-label">产量</span><span class="summary-value">200%</span></div>
          <div class="summary-item"><span class="summary-label">效率</span><span class="summary-value">300%</span></div>
          <div class="summary-item"><span class="summary-label">消耗</span><span class="summary-value">800%</span></div>
          <div class="summary-item"><span class="summary-label">管理</span><span class="summary-value">300%</span></div>
        </div>
      </div>

      <el-table
        :data="tableData"
        :span-method="objectSpanMethod"
        :header-cell-style="{ background: '#f8fafc', color: '#0f172a', fontWeight: '600', fontSize: '13px' }"
        class="weight-table"
      >
        <el-table-column prop="indicatorType" label="指标类型" width="100" align="center" />
        <el-table-column prop="indicatorName" label="指标名称" min-width="220" align="center" />
        <el-table-column prop="weight" label="当前权重" width="120" align="center">
          <template #default="scope">{{ scope.row.weight }}%</template>
        </el-table-column>
        <el-table-column label="权重调整" align="center" min-width="200">
          <template #default="scope">
            <el-slider v-model="scope.row.weight" :min="0" :max="100" show-stops />
          </template>
        </el-table-column>
        <el-table-column prop="enabled" label="状态" width="100" align="center">
          <template #default="scope">
            <el-switch v-model="scope.row.enabled" />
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
  { indicatorType: '产量', indicatorName: '精煤外销量(万吨)', weight: 100, enabled: true },
  { indicatorType: '产量', indicatorName: '原煤调入量(万吨)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '精煤产率(折水)(%)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '东区主洗台时处理量(t/h)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '西区主洗台时处理量(t/h)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '东区普肥精煤灰分区间合格率(%)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '西区普焦精煤灰分区间合格率(%)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '西区高焦精煤灰分区间合格率(%)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '东区精煤水分(%)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '西区精煤水分(%)', weight: 100, enabled: true },
  { indicatorType: '效率', indicatorName: '原煤灰分(%)', weight: 100, enabled: true }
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
.weight-page {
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
.summary-block {
  margin-bottom: 24px;
  padding: 20px 24px;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.summary-row {
  display: flex;
  flex-wrap: wrap;
  gap: 24px 32px;
}
.summary-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.summary-label {
  font-size: 14px;
  color: #64748b;
}
.summary-value {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}
.weight-page :deep(.el-table) {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
.weight-page :deep(.el-table th.el-table__cell),
.weight-page :deep(.el-table td.el-table__cell) {
  padding: 12px 0;
}
.weight-page :deep(.el-button--primary) {
  background: #2d5a87;
  border-color: #2d5a87;
}
.weight-page :deep(.el-button--primary:hover) {
  background: #1e3a5f;
  border-color: #1e3a5f;
}
.weight-page :deep(.el-slider__runway) {
  background-color: #e2e8f0;
}
.weight-page :deep(.el-slider__bar) {
  background: linear-gradient(90deg, #2d5a87, #3d7ab5);
}
.weight-page :deep(.el-slider__button) {
  border-color: #2d5a87;
  background-color: #2d5a87;
}
@media (max-width: 768px) {
  .panel-head {
    flex-direction: column;
    align-items: stretch;
  }
  .summary-row {
    gap: 16px 20px;
  }
}
</style>
