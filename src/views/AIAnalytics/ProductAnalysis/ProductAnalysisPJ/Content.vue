<template>
  <div class="content-page">
    <div class="toolbar">
      <el-date-picker
        v-model="filters.month"
        type="month"
        value-format="YYYY-MM"
        placeholder="选择月份"
        class="toolbar-date"
      />
      <el-button type="primary">查询</el-button>
      <el-button type="success" plain @click="showNoPermission">消耗详细</el-button>
      <el-button type="warning" plain @click="showNoPermission">原煤灰分详情</el-button>
      <el-button type="danger" plain @click="showNoPermission">导出文档</el-button>
    </div>

    <div class="panel table-panel">
      <div class="panel-title">详细评分表</div>
      <p class="panel-desc">查看指标的实际数值、评分区间、指标评分、权重比例、实际评分及指标类型。</p>
      <el-table
        :data="scoreData"
        class="score-table"
        :header-cell-style="{ background: '#f8fafc', color: '#0f172a', fontWeight: '600', fontSize: '13px' }"
      >
        <el-table-column prop="name" label="指标名称" min-width="180" />
        <el-table-column prop="type" label="指标类型" width="90" />
        <el-table-column prop="actualValue" label="实际数值" width="100" />
        <el-table-column prop="scoreRange" label="评分区间" min-width="180" />
        <el-table-column prop="score" label="指标评分" width="100" />
        <el-table-column prop="weight" label="权重比例" width="100" />
        <el-table-column prop="actualScore" label="实际评分" width="100" />
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
      </el-table>
    </div>

    <div class="panel distribution-panel">
      <div class="panel-title">评分分布</div>
      <div class="distribution-grid">
        <div v-for="item in distributionData" :key="item.name" class="dist-card">
          <div class="dist-name">{{ item.name }} <span class="dist-weight">(权重: {{ item.weight }})</span></div>
          <div class="dist-meta">
            得分: {{ item.score }}
            <span :class="['dist-pct', getScoreClass(item.percent)]">({{ item.percent }}%)</span>
          </div>
          <div class="dist-bar">
            <div class="dist-fill" :style="{ width: item.percent + '%' }"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

function showNoPermission() {
  ElMessage.warning('权限不足')
}

const filters = ref('2025-11')

const scoreData = ref([
  { name: '原煤调入量(万吨)', type: '产量', actualValue: '116.8600', scoreRange: '110.00-120.00万吨(80.00-90.00分)', score: '86.86', weight: '100.00%', actualScore: '86.86', remark: '运输原因' },
  { name: '精煤外销量(万吨)', type: '产量', actualValue: '53.7700', scoreRange: '50.00-55.00万吨(80.00-90.00分)', score: '87.54', weight: '100.00%', actualScore: '87.54', remark: '' },
  { name: '精煤产率(折水)(%)', type: '效率', actualValue: '44.5600', scoreRange: '44.00-45.00%(60.00-80.00分)', score: '71.2', weight: '100.00%', actualScore: '71.2', remark: '' },
  { name: '精煤灰分区间合格率(%)', type: '质量', actualValue: '98.4800', scoreRange: '≥90.50%(90.00-100.00分)', score: '100', weight: '100.00%', actualScore: '100', remark: '' },
  { name: '原煤灰分(%)', type: '质量', actualValue: '44.0300', scoreRange: '45.00-43.00%(60.00-80.00分)', score: '69.7', weight: '100.00%', actualScore: '69.7', remark: '' },
  { name: '煤质煤种合格率(%)', type: '质量', actualValue: '100.0000', scoreRange: '≥95.00%(90.00-100.00分)', score: '100', weight: '100.00%', actualScore: '100', remark: '' },
  { name: '东区普肥精煤灰分区间合格率(%)', type: '质量', actualValue: '97.6300', scoreRange: '≥95.00%(90.00-100.00分)', score: '95.26', weight: '100.00%', actualScore: '95.26', remark: '符合' },
  { name: '东区普肥外运精煤平均灰分(%)', type: '质量', actualValue: '10.6800', scoreRange: '≤10.70%(90.00-100.00分)', score: '100', weight: '100.00%', actualScore: '100', remark: '符合' },
  { name: '西区普焦精煤灰分区间合格率(%)', type: '质量', actualValue: '98.7900', scoreRange: '≥95.00%(90.00-100.00分)', score: '97.58', weight: '100.00%', actualScore: '97.58', remark: '精煤灰分区间合格率98.48%,其中东区...' },
  { name: '西区普焦外运精煤平均灰分(%)', type: '质量', actualValue: '10.7200', scoreRange: '>70.00%(0.00-60.00分)', score: '9.19', weight: '100.00%', actualScore: '9.19', remark: '精煤灰分区间合格率98.48%,其中东区...' }
])

const distributionData = ref([
  { name: '产量', weight: '200', score: 87.2, percent: 10.3 },
  { name: '效率', weight: '300', score: 71.2, percent: 8.4 },
  { name: '质量', weight: '1800', score: 96.2, percent: 51.2 },
  { name: '消耗', weight: '800', score: 75.0, percent: 22.7 },
  { name: '管理', weight: '300', score: 92.0, percent: 7.4 }
])

function getScoreClass(percent) {
  if (percent >= 90) return 'good'
  if (percent >= 80) return 'average'
  return 'poor'
}
</script>

<style scoped>
.content-page {
  min-height: 400px;
  padding: 0;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e2e8f0;
  flex-wrap: wrap;
}
.toolbar-date {
  width: 160px;
}
.toolbar-date :deep(.el-input__wrapper) {
  border-radius: 8px;
}
.panel {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  border: 1px solid #f1f5f9;
  margin-bottom: 24px;
}
.panel:last-child {
  margin-bottom: 0;
}
.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f1f5f9;
}
.panel-desc {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 20px 0;
  line-height: 1.5;
}
.content-page :deep(.el-table) {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
.content-page :deep(.el-table th.el-table__cell),
.content-page :deep(.el-table td.el-table__cell) {
  padding: 12px 0;
}
.distribution-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
}
.dist-card {
  background: #f8fafc;
  border-radius: 12px;
  padding: 20px 24px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  transition: box-shadow 0.2s, transform 0.2s;
}
.dist-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}
.dist-name {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 8px;
}
.dist-weight {
  font-weight: 400;
  color: #64748b;
  font-size: 12px;
}
.dist-meta {
  font-size: 13px;
  color: #475569;
  margin-bottom: 10px;
}
.dist-pct {
  font-weight: 600;
  margin-left: 4px;
}
.dist-pct.good { color: #16a34a; }
.dist-pct.average { color: #d97706; }
.dist-pct.poor { color: #dc2626; }
.dist-bar {
  height: 10px;
  background: #e2e8f0;
  border-radius: 6px;
  overflow: hidden;
}
.dist-fill {
  height: 100%;
  background: linear-gradient(90deg, #2d5a87, #3d7ab5);
  border-radius: 6px;
  transition: width 0.3s ease;
}
@media (max-width: 1200px) {
  .distribution-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 768px) {
  .toolbar {
    flex-wrap: wrap;
  }
  .distribution-grid {
    grid-template-columns: 1fr;
  }
}
</style>
