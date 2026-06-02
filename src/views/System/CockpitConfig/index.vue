<template>
  <div class="cc-page" v-loading="loading" element-loading-text="正在加载…">
    <el-card shadow="never" class="page-card">
      <div class="cc-head">
        <h2 class="cc-title">管理座舱基础配置</h2>
        <p class="cc-subtitle">煤仓液位高低位阈值（编码与分类管理「煤仓」TypeCode 一致）</p>
      </div>

      <el-alert class="cc-tip cc-tip--head" type="info" :closable="false" show-icon>
        <template #title>
          KPI、能耗、生产消耗等预警阈值请分别在「数据分析 → 指标目标与预警」「能耗管理 → 预警阈值」中维护。
        </template>
      </el-alert>

      <div class="cc-toolbar">
        <el-button plain :loading="syncing" @click="syncSilo">从分类同步煤仓</el-button>
        <el-button plain :loading="loading" @click="load">刷新</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </div>

      <el-table :data="siloRows" border stripe size="small" class="cc-table">
        <el-table-column prop="siloCode" label="煤仓编码" width="110" />
        <el-table-column prop="siloName" label="名称" min-width="120" />
        <el-table-column label="高位报警%" width="130" align="center">
          <template #default="{ row }">
            <el-input-number v-model="row.highAlarmPct" :min="0" :max="100" :precision="2" controls-position="right" />
          </template>
        </el-table-column>
        <el-table-column label="高位预警%" width="130" align="center">
          <template #default="{ row }">
            <el-input-number v-model="row.highWarnPct" :min="0" :max="100" :precision="2" controls-position="right" />
          </template>
        </el-table-column>
        <el-table-column label="低位预警%" width="130" align="center">
          <template #default="{ row }">
            <el-input-number v-model="row.lowWarnPct" :min="0" :max="100" :precision="2" controls-position="right" />
          </template>
        </el-table-column>
        <el-table-column label="低位报警%" width="130" align="center">
          <template #default="{ row }">
            <el-input-number v-model="row.lowAlarmPct" :min="0" :max="100" :precision="2" controls-position="right" />
          </template>
        </el-table-column>
        <el-table-column label="启用" width="80" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.enabled" />
          </template>
        </el-table-column>
        <el-table-column label="备注" min-width="140">
          <template #default="{ row }">
            <el-input v-model="row.remark" maxlength="200" show-word-limit />
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  cockpitSiloThresholdList,
  cockpitSiloThresholdSave,
  cockpitSiloThresholdSyncTypes
} from '@/api/cockpit'

const loading = ref(false)
const saving = ref(false)
const syncing = ref(false)
const siloRows = ref([])

function mapSilo(list) {
  return (list || []).map((r) => ({
    id: r.id ?? r.Id ?? 0,
    siloCode: r.siloCode ?? r.SiloCode ?? '',
    siloName: r.siloName ?? r.SiloName ?? '',
    highAlarmPct: Number(r.highAlarmPct ?? r.HighAlarmPct ?? 95),
    highWarnPct: Number(r.highWarnPct ?? r.HighWarnPct ?? 85),
    lowWarnPct: Number(r.lowWarnPct ?? r.LowWarnPct ?? 15),
    lowAlarmPct: Number(r.lowAlarmPct ?? r.LowAlarmPct ?? 5),
    enabled: r.enabled ?? r.Enabled ?? true,
    remark: r.remark ?? r.Remark ?? ''
  }))
}

async function load() {
  loading.value = true
  try {
    const res = await cockpitSiloThresholdList()
    siloRows.value = mapSilo(res?.data)
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function syncSilo() {
  syncing.value = true
  try {
    const res = await cockpitSiloThresholdSyncTypes()
    const data = res?.data
    const list = data?.total ?? data
    siloRows.value = mapSilo(Array.isArray(list) ? list : siloRows.value)
    ElMessage.success(`已同步，新增 ${data?.inserted ?? 0} 条`)
  } catch (e) {
    ElMessage.error(e?.message || '同步失败')
  } finally {
    syncing.value = false
  }
}

async function save() {
  saving.value = true
  try {
    await cockpitSiloThresholdSave(siloRows.value)
    ElMessage.success('已保存')
    await load()
  } catch (e) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped lang="less">
.cc-page {
  padding: 12px;
  box-sizing: border-box;
}
.page-card {
  border: none;
}
.cc-head {
  margin-bottom: 16px;
}
.cc-title {
  margin: 0 0 6px;
  font-size: 18px;
  font-weight: 600;
}
.cc-subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.cc-tip--head {
  margin-bottom: 14px;
}
.cc-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
</style>
