<template>
  <div v-for="(ruleRow, idx) in rows" :key="idx" class="rule-block">
    <el-card shadow="never" class="mb-12">
      <template #header>
        <div class="rule-head">
          <span class="rule-title">{{ ruleRow.remark?.trim() || defaultTitle(idx) }}</span>
          <el-button v-if="showProduct || rows.length > 1" link type="danger" size="small" @click="emit('remove', idx)">
            删除
          </el-button>
        </div>
      </template>
      <el-form label-width="88px" class="mb-8">
        <el-form-item label="标准名称" required>
          <el-input
            v-model="ruleRow.remark"
            clearable
            placeholder="如：仅灰分、灰分+硫、某某品种全套"
            style="max-width: 360px"
          />
        </el-form-item>
        <el-form-item v-if="showProduct" label="适用品种">
          <el-input
            v-model="ruleRow.productType"
            clearable
            placeholder="留空=全部商品煤品种"
            style="max-width: 200px"
          />
        </el-form-item>
        <el-form-item label="已配指标">
          <template v-if="activeLabels(ruleRow).length">
            <el-tag v-for="t in activeLabels(ruleRow)" :key="t" size="small" class="metric-tag">{{ t }}</el-tag>
          </template>
          <span v-else class="text-muted">未填任何上下限，保存后本条不参与判定</span>
        </el-form-item>
      </el-form>
      <p class="table-hint">只填写需要判定的指标即可（例如只填灰分上下限 = 仅按灰分判合格）；留空的指标不参与本条标准。</p>
      <el-table :data="metricRows(dataType)" border size="small">
        <el-table-column prop="label" label="指标" min-width="160" />
        <el-table-column label="合格下限" width="140">
          <template #default="{ row: m }">
            <el-input-number
              v-model="ruleRow[m.minKey]"
              size="small"
              :controls="false"
              :precision="m.precision"
              placeholder="不限"
              style="width: 100%"
            />
          </template>
        </el-table-column>
        <el-table-column label="合格上限" width="140">
          <template #default="{ row: m }">
            <el-input-number
              v-model="ruleRow[m.maxKey]"
              size="small"
              :controls="false"
              :precision="m.precision"
              placeholder="不限"
              style="width: 100%"
            />
          </template>
        </el-table-column>
        <el-table-column prop="unit" label="单位" width="72" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { COMMERCIAL_STANDARD_METRICS, activeCommercialMetricLabels } from '@/utils/coalStandardMetrics'

const props = defineProps<{
  rows: any[]
  dataType: 'commercial' | 'raw'
  showProduct?: boolean
}>()

const emit = defineEmits<{ remove: [index: number] }>()

const rawMetrics = [
  { label: '灰分(Ad)', minKey: 'ashMin', maxKey: 'ashMax', unit: '%', precision: 2 },
  { label: '干燥基全硫(St,d)', minKey: 'sulfurMin', maxKey: 'sulfurMax', unit: '%', precision: 2 },
  { label: '挥发分(Vd)', minKey: 'volatileVdMin', maxKey: 'volatileVdMax', unit: '%', precision: 2 },
  { label: '挥发分(Vdaf)', minKey: 'volatileVdafMin', maxKey: 'volatileVdafMax', unit: '%', precision: 2 },
  { label: 'G值', minKey: 'gMin', maxKey: 'gMax', unit: '', precision: 0 },
  { label: '胶质层(Y)', minKey: 'yMin', maxKey: 'yMax', unit: 'mm', precision: 0 },
]

function metricRows(dataType: string) {
  return dataType === 'raw' ? rawMetrics : COMMERCIAL_STANDARD_METRICS
}

function activeLabels(row: any) {
  if (props.dataType === 'raw') {
    return rawMetrics
      .filter((m) => row[m.minKey] != null && row[m.minKey] !== '' || row[m.maxKey] != null && row[m.maxKey] !== '')
      .map((m) => m.label)
  }
  return activeCommercialMetricLabels(row)
}

function defaultTitle(idx: number) {
  return props.showProduct ? `标准方案 ${idx + 1}` : '原煤通用标准'
}
</script>

<style scoped>
.rule-block {
  margin-bottom: 4px;
}
.rule-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.rule-title {
  font-weight: 600;
}
.mb-12 {
  margin-bottom: 12px;
}
.mb-8 {
  margin-bottom: 8px;
}
.metric-tag {
  margin-right: 6px;
  margin-bottom: 4px;
}
.text-muted {
  font-size: 13px;
  color: #909399;
}
.table-hint {
  font-size: 12px;
  color: #909399;
  margin: 0 0 8px;
}
</style>
