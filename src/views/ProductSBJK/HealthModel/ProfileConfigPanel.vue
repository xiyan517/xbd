<template>
  <div class="profile-config">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="profile-tip"
      title="支持多套方案并存（每套方案在库表 equipment_health_profile 占一行）。编辑后请务必点「保存并重新计算」；保存前页面轮询不会冲掉未保存的新方案。"
    />

    <div class="profile-layout">
      <!-- 左侧：方案列表 -->
      <div class="profile-list-panel">
        <div class="list-head">
          <span class="list-title">评分方案（{{ localBundle.profiles.length }}）</span>
          <el-button type="primary" class="list-head__add" @click="addProfile">新增</el-button>
        </div>
        <div class="profile-list">
          <div
            v-for="p in localBundle.profiles"
            :key="p.key"
            class="profile-card"
            :class="{
              'profile-card--active': p.key === activeKey,
              'profile-card--default': p.key === 'global',
            }"
            @click="selectProfile(p.key)"
          >
            <span class="profile-card__indicator" aria-hidden="true"></span>
            <div class="profile-card__body">
              <div class="profile-card__head">
                <span class="profile-card__name" :title="p.name">{{ p.name }}</span>
                <el-tag
                  v-if="p.key === 'global'"
                  size="small"
                  type="info"
                  effect="plain"
                  class="profile-card__tag"
                >
                  默认
                </el-tag>
              </div>
              <div class="profile-card__meta">
                <span class="profile-card__count">
                  <em class="profile-card__count-num">{{ (p.equipmentIds || []).length }}</em>
                  台设备
                </span>
              </div>
            </div>
            <div class="profile-card__actions" @click.stop>
              <el-button type="primary" link class="profile-card__action" @click="openDetail(p.key)">
                详情
              </el-button>
              <el-button
                v-if="p.key !== 'global'"
                type="danger"
                link
                class="profile-card__action"
                @click="removeProfile(p.key)"
              >
                删除
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：查看 / 编辑 -->
      <div v-if="activeProfile" class="profile-detail-panel">
        <div class="detail-toolbar">
          <div class="detail-toolbar__main">
            <span class="detail-toolbar__accent" aria-hidden="true"></span>
            <h3 class="detail-title" :title="activeProfile.name">{{ activeProfile.name }}</h3>
          </div>
          <div class="detail-toolbar__mode">
            <el-button
              class="detail-toolbar__mode-btn"
              :type="pageMode === 'view' ? 'primary' : 'default'"
              @click="setPageMode('view')"
            >
              查看
            </el-button>
            <el-button
              class="detail-toolbar__mode-btn"
              :type="pageMode === 'edit' ? 'primary' : 'default'"
              @click="setPageMode('edit')"
            >
              编辑
            </el-button>
          </div>
        </div>

        <div class="profile-detail-panel__scroll">
        <!-- 查看：规则摘要 -->
        <template v-if="pageMode === 'view'">
          <div class="panel-block">
            <div class="panel-title">评分规则摘要</div>
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="温度权重">{{ weightPct.temperature }}%</el-descriptions-item>
              <el-descriptions-item label="振动权重">{{ weightPct.vibration }}%</el-descriptions-item>
              <el-descriptions-item label="电流权重">{{ weightPct.current }}%</el-descriptions-item>
              <el-descriptions-item label="告警权重">{{ weightPct.alarm }}%</el-descriptions-item>
              <el-descriptions-item label="高风险">&lt; {{ activeProfile.risk.highBelow }} 分</el-descriptions-item>
              <el-descriptions-item label="中风险">&lt; {{ activeProfile.risk.mediumBelow }} 分</el-descriptions-item>
              <el-descriptions-item label="告警扣分">
                基础 {{ activeProfile.alarm.baseScore }}，每次 -{{ activeProfile.alarm.deductPerAlarm }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
          <div class="panel-block">
            <div class="panel-title">温度阈值（℃）</div>
            <el-table :data="activeProfile.temperature" size="small" class="profile-config-table profile-config-table--border">
              <el-table-column label="小于(℃)" width="100">
                <template #default="{ row }">{{ formatMax(row.max) }}</template>
              </el-table-column>
              <el-table-column prop="score" label="得分" width="72" />
              <el-table-column prop="label" label="说明" />
            </el-table>
          </div>
          <div class="panel-block">
            <div class="panel-title">振动阈值（mm/s）</div>
            <el-table :data="activeProfile.vibration" size="small" class="profile-config-table profile-config-table--border">
              <el-table-column label="小于" width="100">
                <template #default="{ row }">{{ formatMax(row.max) }}</template>
              </el-table-column>
              <el-table-column prop="score" label="得分" width="72" />
              <el-table-column prop="label" label="说明" />
            </el-table>
          </div>
        </template>

        <!-- 编辑：名称 + 规则表单 -->
        <template v-else>
          <el-form :label-width="profileFormLabelWidth" class="profile-meta profile-config-form">
            <el-form-item label="方案名称" required>
              <el-input
                v-model="activeProfile.name"
                placeholder="如：电机、皮带机"
                maxlength="40"
                @input="markDirty"
              />
            </el-form-item>
          </el-form>

          <template v-if="editRules">
            <div class="panel-block">
              <div class="panel-title">维度权重（合计应为 100%）</div>
              <el-form :label-width="profileParamLabelWidth" class="param-form profile-config-form">
                <el-form-item label="温度权重">
                  <el-slider v-model="editRules.weights.temperature" :max="1" :step="0.05" show-input />
                </el-form-item>
                <el-form-item label="振动权重">
                  <el-slider v-model="editRules.weights.vibration" :max="1" :step="0.05" show-input />
                </el-form-item>
                <el-form-item label="电流权重">
                  <el-slider v-model="editRules.weights.current" :max="1" :step="0.05" show-input />
                </el-form-item>
                <el-form-item label="告警权重">
                  <el-slider v-model="editRules.weights.alarm" :max="1" :step="0.05" show-input />
                </el-form-item>
                <el-form-item>
                  <span :class="['weight-sum', weightSumOk ? 'ok' : 'warn']">当前合计：{{ weightSumPct }}%</span>
                </el-form-item>
              </el-form>
            </div>
            <div class="panel-block">
              <div class="panel-title">风险等级阈值</div>
              <el-form label-width="160px" inline>
                <el-form-item label="高风险（分低于）">
                  <el-input-number v-model="editRules.risk.highBelow" :min="0" :max="100" />
                </el-form-item>
                <el-form-item label="中风险（分低于）">
                  <el-input-number v-model="editRules.risk.mediumBelow" :min="0" :max="100" />
                </el-form-item>
              </el-form>
            </div>
            <div class="panel-block">
              <div class="panel-title">告警维度</div>
              <el-form label-width="160px" inline>
                <el-form-item label="无告警基础分">
                  <el-input-number v-model="editRules.alarm.baseScore" :min="0" :max="100" />
                </el-form-item>
                <el-form-item label="每次告警扣分">
                  <el-input-number v-model="editRules.alarm.deductPerAlarm" :min="1" :max="50" />
                </el-form-item>
              </el-form>
            </div>
            <div class="panel-block">
              <div class="panel-title">温度阈值（℃，最后一档 999999=以上）</div>
              <div class="threshold-table-wrap">
                <el-table
                  :data="editRules.temperature"
                  size="small"
                  class="profile-config-table profile-config-table--border threshold-table"
                >
                  <el-table-column label="上限值" width="120">
                    <template #default="{ row }">
                      <el-input-number
                        v-model="row.max"
                        :min="0"
                        :max="999999"
                        :step="0.1"
                        controls-position="right"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column label="得分" width="100">
                    <template #default="{ row }">
                      <el-input-number v-model="row.score" :min="0" :max="100" controls-position="right" />
                    </template>
                  </el-table-column>
                  <el-table-column label="说明" min-width="120">
                    <template #default="{ row }">
                      <el-input v-model="row.label" placeholder="如：理想/预警" />
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="72" align="center">
                    <template #default="{ $index }">
                      <el-button type="danger" link size="small" @click="removeUpperThresholdRow('temperature', $index)">
                        删
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
                <el-button type="primary" link class="threshold-table__add" @click="addUpperThresholdRow('temperature')">
                  + 增加一档
                </el-button>
                <p class="threshold-table__hint">
                  按上限从小到大排列；数值 &lt; 该上限时取本行得分。最后一档填 999999 表示「以上」（非模拟数据）。
                </p>
              </div>
            </div>
            <div class="panel-block">
              <div class="panel-title">振动阈值（mm/s）</div>
              <div class="threshold-table-wrap">
                <el-table
                  :data="editRules.vibration"
                  size="small"
                  class="profile-config-table profile-config-table--border threshold-table"
                >
                  <el-table-column label="上限值" width="120">
                    <template #default="{ row }">
                      <el-input-number
                        v-model="row.max"
                        :min="0"
                        :max="999999"
                        :step="0.1"
                        controls-position="right"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column label="得分" width="100">
                    <template #default="{ row }">
                      <el-input-number v-model="row.score" :min="0" :max="100" controls-position="right" />
                    </template>
                  </el-table-column>
                  <el-table-column label="说明" min-width="120">
                    <template #default="{ row }">
                      <el-input v-model="row.label" placeholder="如：理想/预警" />
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="72" align="center">
                    <template #default="{ $index }">
                      <el-button type="danger" link size="small" @click="removeUpperThresholdRow('vibration', $index)">
                        删
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
                <el-button type="primary" link class="threshold-table__add" @click="addUpperThresholdRow('vibration')">
                  + 增加一档
                </el-button>
                <p class="threshold-table__hint">
                  按上限从小到大排列；数值 &lt; 该上限时取本行得分。最后一档填 999999 表示「以上」（非模拟数据）。
                </p>
              </div>
            </div>
            <div class="panel-block">
              <div class="panel-title">电流区间（A）</div>
              <div class="threshold-table-wrap">
                <el-table
                  :data="editRules.current"
                  size="small"
                  class="profile-config-table profile-config-table--border threshold-table"
                >
                  <el-table-column label="下限(A)" width="120">
                    <template #default="{ row }">
                      <el-input-number
                        v-model="row.min"
                        :min="0"
                        :max="9999"
                        controls-position="right"
                        placeholder="空=不限"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column label="上限(A)" width="120">
                    <template #default="{ row }">
                      <el-input-number v-model="row.max" :min="0" :max="999999" controls-position="right" />
                    </template>
                  </el-table-column>
                  <el-table-column label="得分" width="100">
                    <template #default="{ row }">
                      <el-input-number v-model="row.score" :min="0" :max="100" controls-position="right" />
                    </template>
                  </el-table-column>
                  <el-table-column label="说明" min-width="120">
                    <template #default="{ row }">
                      <el-input v-model="row.label" placeholder="如：正常/过载" />
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="72" align="center">
                    <template #default="{ $index }">
                      <el-button type="danger" link size="small" @click="removeCurrentThresholdRow($index)">删</el-button>
                    </template>
                  </el-table-column>
                </el-table>
                <el-button type="primary" link class="threshold-table__add" @click="addCurrentThresholdRow">+ 增加区间</el-button>
                <p class="threshold-table__hint">
                  电流落在 [下限, 上限] 闭区间内时取该行得分；上限 999999 表示及以上。
                </p>
              </div>
            </div>
          </template>
        </template>

        <!-- 已绑定设备（编辑时可添加/解除绑定） -->
        <div class="panel-block panel-block--bound">
          <div class="panel-title panel-title--bound">
            <span class="panel-title__text">
              已绑定设备
              <em class="panel-block__count">{{ boundDeviceRows.length }}</em>
            </span>
            <el-button
              v-if="pageMode === 'edit'"
              type="primary"
              class="panel-title__btn"
              @click="addDeviceVisible = true"
            >
              添加设备
            </el-button>
          </div>
          <div class="bound-device-table__wrap">
            <TablePage
              ref="boundTableRef"
              class="bound-device-table__page"
              :table-height="0"
              :table-params="boundDeviceTableParams"
              @button-handle="onBoundTableAction"
            />
          </div>
          <p v-if="pageMode === 'view'" class="hint-text panel-block__hint">
            查看模式下仅展示绑定列表；切换「编辑」后可添加或解除设备，修改后请点「保存并重新计算」生效。
          </p>
        </div>
        </div>

        <div class="config-actions">
          <el-button @click="onResetClick">恢复默认</el-button>
          <el-button type="primary" :disabled="pageMode === 'edit' && !weightSumOk" @click="emitSave">
            保存并重新计算
          </el-button>
        </div>
      </div>
      <div v-else class="profile-detail-panel profile-detail-panel--empty">
        <el-empty description="请选择左侧方案" />
      </div>
    </div>

    <!-- 添加设备 -->
    <Dialog
      v-model="addDeviceVisible"
      title="添加设备到当前方案"
      :width="addDeviceDialogWidth"
      :max-height="addDeviceDialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-select
        v-model="addDeviceIds"
        class="profile-dialog-select"
        multiple
        filterable
        :popper-class="profileSelectPopperClass"
        placeholder="仅显示未被其他方案占用的设备"
      >
        <el-option
          v-for="e in availableToAddOptions"
          :key="e.id"
          :label="ownerLabel(e)"
          :value="e.id"
          :disabled="!!getOwnerName(e.id)"
        />
      </el-select>
      <p class="profile-dialog-hint">灰色项已被其他方案占用，需先在对应方案中解除绑定。</p>
      <template #footer>
        <el-button @click="addDeviceVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAddDevices">确定</el-button>
      </template>
    </Dialog>

    <!-- 方案详情弹窗 -->
    <Dialog
      v-model="detailVisible"
      :title="detailDialogTitle"
      :width="profileDetailDialogWidth"
      :max-height="profileDetailDialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <template v-if="detailProfile">
        <el-descriptions :column="2" border size="small" class="profile-dialog-desc">
          <el-descriptions-item label="方案名称">{{ detailProfile.name }}</el-descriptions-item>
          <el-descriptions-item label="绑定设备">{{ (detailProfile.equipmentIds || []).length }} 台</el-descriptions-item>
          <el-descriptions-item label="温度权重">{{ detailWeightPct.temperature }}%</el-descriptions-item>
          <el-descriptions-item label="振动权重">{{ detailWeightPct.vibration }}%</el-descriptions-item>
          <el-descriptions-item label="电流权重">{{ detailWeightPct.current }}%</el-descriptions-item>
          <el-descriptions-item label="告警权重">{{ detailWeightPct.alarm }}%</el-descriptions-item>
        </el-descriptions>
        <div class="app-dialog__section-title">绑定设备列表</div>
        <el-table
          :data="detailDeviceRows"
          size="small"
          class="profile-config-table profile-dialog-detail-table"
          :max-height="detailTableMaxHeight"
        >
          <el-table-column prop="code" label="编号" width="100" />
          <el-table-column prop="name" label="名称" show-overflow-tooltip />
        </el-table>
        <div class="app-dialog__section-title">温度 / 振动阈值档位数</div>
        <p class="profile-dialog-hint profile-dialog-hint--last">
          温度 {{ detailProfile.temperature?.length || 0 }} 档，振动
          {{ detailProfile.vibration?.length || 0 }} 档，电流 {{ detailProfile.current?.length || 0 }} 档
        </p>
      </template>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" @click="editFromDetail">编辑此方案</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox, ElEmpty, ElDescriptions, ElDescriptionsItem } from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { fetchEquipmentOptions } from '../healthDataService'
import { healthConfigDirty } from '../healthMonitoring'
import {
  createProfile,
  profileToEditForm,
  normalizeConfigBundle,
  INFINITY_SENTINEL,
} from '../healthScoreEngine'

const addDeviceDialogWidth = 'calc(520 * 100vw / var(--design-w))'
const addDeviceDialogMaxHeight = 'calc(420 * 100vh / var(--design-h))'
const profileDetailDialogWidth = 'calc(720 * 100vw / var(--design-w))'
const profileDetailDialogMaxHeight = 'calc(600 * 100vh / var(--design-h))'
const profileFormLabelWidth = 'calc(120 * 100vw / var(--design-w))'
const profileParamLabelWidth = 'calc(140 * 100vw / var(--design-w))'
const profileSelectPopperClass = 'profile-config-select-popper'
const boundDeviceTableHeight = 'calc(220 * 100vh / var(--design-h))'
const detailTableMaxHeight = 'calc(200 * 100vh / var(--design-h))'

const props = defineProps({
  modelValue: { type: Object, required: true }
})
const emit = defineEmits(['update:modelValue', 'save', 'reset'])

const localBundle = ref(normalizeConfigBundle(props.modelValue))
const activeKey = ref('global')
const pageMode = ref('view')
const editRules = ref(null)
const equipmentOptions = ref([])
const equipLoading = ref(false)
const addDeviceVisible = ref(false)
const addDeviceIds = ref([])
const detailVisible = ref(false)
const detailKey = ref('')
const boundTableRef = ref(null)
let applyingExternal = false

function escapeAttr(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
}

function formatBoundNameCell(row) {
  const full = row.name || '—'
  if (full === '—') return full
  return `<span class="cell-abbrev" title="${escapeAttr(full)}">${full}</span>`
}

function markDirty() {
  healthConfigDirty.value = true
}

function addUpperThresholdRow(field) {
  if (!editRules.value?.[field]) return
  editRules.value[field] = [...editRules.value[field], { max: 100, score: 80, label: '' }]
  markDirty()
}

function removeUpperThresholdRow(field, index) {
  const list = editRules.value?.[field]
  if (!list || list.length <= 1) return
  editRules.value[field] = list.filter((_, i) => i !== index)
  markDirty()
}

function addCurrentThresholdRow() {
  if (!editRules.value?.current) return
  editRules.value.current = [...editRules.value.current, { min: 0, max: 100, score: 80, label: '' }]
  markDirty()
}

function removeCurrentThresholdRow(index) {
  const list = editRules.value?.current
  if (!list || list.length <= 1) return
  editRules.value.current = list.filter((_, i) => i !== index)
  markDirty()
}

const activeProfile = computed(() =>
  localBundle.value.profiles.find((p) => p.key === activeKey.value)
)

const detailProfile = computed(() =>
  localBundle.value.profiles.find((p) => p.key === detailKey.value)
)

const detailDialogTitle = computed(() => `方案详情：${detailProfile.value?.name || ''}`)

const equipmentMap = computed(() => {
  const m = new Map()
  equipmentOptions.value.forEach((e) => m.set(Number(e.id), e))
  return m
})

function getOwnerName(equipmentId) {
  const id = Number(equipmentId)
  for (const p of localBundle.value.profiles) {
    if (p.key === activeKey.value) continue
    if ((p.equipmentIds || []).includes(id)) return p.name
  }
  return null
}

function getOwnerNameForProfile(equipmentId, profileKey) {
  const id = Number(equipmentId)
  for (const p of localBundle.value.profiles) {
    if (p.key === profileKey) continue
    if ((p.equipmentIds || []).includes(id)) return p.name
  }
  return null
}

function ownerLabel(e) {
  const owner = getOwnerName(e.id)
  return owner ? `${e.label}（已属：${owner}）` : e.label
}

const availableToAddOptions = computed(() => equipmentOptions.value)

const boundDeviceRows = computed(() => {
  const ids = activeProfile.value?.equipmentIds || []
  return ids.map((id) => {
    const e = equipmentMap.value.get(Number(id))
    return {
      id: Number(id),
      code: e?.code || '-',
      name: e?.name || `ID:${id}`,
    }
  })
})

const boundDeviceTableParams = computed(() => ({
  rowNumber: true,
  rows: boundDeviceRows.value,
  toolbar:
    pageMode.value === 'edit'
      ? [
          {
            methods: 'unbind',
            name: '解除绑定',
            type: 'danger',
            iconame: 'svg-icon:jurs-delete',
          },
        ]
      : [],
  columns: [
    { name: '编号', key: 'code', width: '' },
    { name: '名称', key: 'name', align: 'left', formatter: (row) => formatBoundNameCell(row) },
  ],
}))

const detailDeviceRows = computed(() => {
  const ids = detailProfile.value?.equipmentIds || []
  return ids.map((id) => {
    const e = equipmentMap.value.get(Number(id))
    return { code: e?.code || '-', name: e?.name || `ID:${id}` }
  })
})

function formatMax(max) {
  if (max == null || max >= INFINITY_SENTINEL || max === Infinity) return '以上'
  return max
}

function weightPctFromProfile(p) {
  if (!p?.weights) return { temperature: 0, vibration: 0, current: 0, alarm: 0 }
  const w = p.weights
  return {
    temperature: Math.round(w.temperature * 100),
    vibration: Math.round(w.vibration * 100),
    current: Math.round(w.current * 100),
    alarm: Math.round(w.alarm * 100)
  }
}

const weightPct = computed(() => weightPctFromProfile(activeProfile.value))
const detailWeightPct = computed(() => weightPctFromProfile(detailProfile.value))

const weightSumPct = computed(() => {
  const w = editRules.value?.weights
  if (!w) return 0
  return Math.round((w.temperature + w.vibration + w.current + w.alarm) * 1000) / 10
})
const weightSumOk = computed(() => Math.abs(weightSumPct.value - 100) < 0.5)

function loadEditRulesFromActive() {
  const p = activeProfile.value
  editRules.value = p ? profileToEditForm(p) : null
}

function applyEditRulesToActive() {
  if (pageMode.value !== 'edit') return
  const p = activeProfile.value
  if (!p || !editRules.value) return
  const idx = localBundle.value.profiles.findIndex((x) => x.key === p.key)
  if (idx < 0) return
  const target = localBundle.value.profiles[idx]
  target.weights = { ...editRules.value.weights }
  target.risk = { ...editRules.value.risk }
  target.alarm = { ...editRules.value.alarm }
  target.temperature = JSON.parse(JSON.stringify(editRules.value.temperature))
  target.vibration = JSON.parse(JSON.stringify(editRules.value.vibration))
  target.current = JSON.parse(JSON.stringify(editRules.value.current))
  markDirty()
}

function reloadBoundTable() {
  nextTick(() => boundTableRef.value?.reloadTable())
}

function setPageMode(mode) {
  if (pageMode.value === mode) return
  if (pageMode.value === 'edit' && mode === 'view') {
    applyEditRulesToActive()
  }
  pageMode.value = mode
}

function onBoundTableAction(row, methods) {
  if (methods === 'unbind') unbindDevice(row.id)
}

function selectProfile(key) {
  if (key === activeKey.value) return
  applyEditRulesToActive()
  activeKey.value = key
  loadEditRulesFromActive()
}

function unbindDevice(id) {
  const p = activeProfile.value
  if (!p?.equipmentIds) return
  p.equipmentIds = p.equipmentIds.filter((x) => Number(x) !== Number(id))
  markDirty()
  reloadBoundTable()
  ElMessage.success('已解除绑定（保存后生效）')
}

function confirmAddDevices() {
  const p = activeProfile.value
  if (!p) return
  const set = new Set((p.equipmentIds || []).map(Number))
  addDeviceIds.value.forEach((id) => {
    const n = Number(id)
    if (n > 0 && !getOwnerName(n)) set.add(n)
  })
  p.equipmentIds = [...set]
  addDeviceIds.value = []
  addDeviceVisible.value = false
  markDirty()
  reloadBoundTable()
  ElMessage.success('已添加到当前方案')
}

function openDetail(key) {
  detailKey.value = key
  detailVisible.value = true
}

function editFromDetail() {
  detailVisible.value = false
  selectProfile(detailKey.value)
  pageMode.value = 'edit'
  loadEditRulesFromActive()
}

function addProfile() {
  applyEditRulesToActive()
  const key = `p_${Date.now()}`
  localBundle.value.profiles.push(createProfile(key, '新方案'))
  markDirty()
  activeKey.value = key
  pageMode.value = 'edit'
  loadEditRulesFromActive()
  ElMessage.success('已新增方案，请配置名称、设备与规则后保存')
}

async function removeProfile(key) {
  const k = key || activeKey.value
  if (k === 'global') {
    ElMessage.warning('默认方案不可删除')
    return
  }
  try {
    await ElMessageBox.confirm('删除后，该方案下的设备将归入「默认」方案评分（若未在其他方案中）。', '删除方案', {
      type: 'warning'
    })
    applyEditRulesToActive()
    localBundle.value.profiles = localBundle.value.profiles.filter((p) => p.key !== k)
    activeKey.value = 'global'
    loadEditRulesFromActive()
    markDirty()
    ElMessage.success('已删除方案')
  } catch {
    /* cancel */
  }
}

function emitSave() {
  applyEditRulesToActive()
  const bundle = JSON.parse(JSON.stringify(localBundle.value))
  applyingExternal = true
  emit('update:modelValue', bundle)
  emit('save', bundle)
  nextTick(() => {
    applyingExternal = false
  })
}

function emitReset() {
  healthConfigDirty.value = false
  emit('reset')
}

async function onResetClick() {
  try {
    await ElMessageBox.confirm(
      '将恢复为系统默认评分方案并重新计算全厂设备健康分，当前未保存的修改将丢失。是否继续？',
      '恢复默认',
      {
        type: 'warning',
        confirmButtonText: '确定恢复',
        cancelButtonText: '取消',
      },
    )
    emitReset()
  } catch {
    /* 用户取消 */
  }
}

watch(pageMode, (m) => {
  if (m === 'edit') loadEditRulesFromActive()
  reloadBoundTable()
})

watch(activeKey, () => {
  applyEditRulesToActive()
  loadEditRulesFromActive()
  reloadBoundTable()
})

watch(boundDeviceRows, () => {
  reloadBoundTable()
})

watch(
  () => props.modelValue,
  (v) => {
    if (applyingExternal || healthConfigDirty.value) return
    localBundle.value = normalizeConfigBundle(v)
    if (!localBundle.value.profiles.some((p) => p.key === activeKey.value)) {
      activeKey.value = localBundle.value.profiles[0]?.key || 'global'
    }
    loadEditRulesFromActive()
  },
  { deep: true }
)

onMounted(async () => {
  activeKey.value = localBundle.value.defaultProfileKey || localBundle.value.profiles[0]?.key || 'global'
  loadEditRulesFromActive()
  equipLoading.value = true
  try {
    equipmentOptions.value = await fetchEquipmentOptions()
  } catch (e) {
    ElMessage.error(e?.message || '设备列表加载失败')
  } finally {
    equipLoading.value = false
    reloadBoundTable()
  }
})
</script>

<style scoped lang="less">
@import '../sbjk-scroll.less';

.profile-config {
  /* 视口响应字号（TablePage 区域不引用，保持组件默认） */
  --profile-fs-xs: max(12px, calc(12 * 100vw / var(--design-w)));
  --profile-fs-sm: max(13px, calc(13 * 100vw / var(--design-w)));
  --profile-fs-base: max(14px, calc(14 * 100vw / var(--design-w)));
  --profile-fs-md: max(15px, calc(15 * 100vw / var(--design-w)));
  --profile-fs-lg: max(17px, calc(17 * 100vw / var(--design-w)));
  --profile-fs-section: max(15px, calc(15 * 100vw / var(--design-w)));

  display: flex;
  flex-direction: column;
  gap: calc(12 * 100vh / var(--design-h));
  min-width: 0;
  min-height: 0;
  height: 100%;
  box-sizing: border-box;

  :deep(.app-dialog__section-title) {
    font-size: var(--profile-fs-section);
  }
}

.profile-tip {
  flex-shrink: 0;
  margin: 0;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8f4ff;
  background: linear-gradient(90deg, #f8fbff 0%, #fff 100%);

  :deep(.el-alert__title) {
    font-size: var(--profile-fs-base);
    line-height: 1.5;
  }
}

.profile-layout {
  display: flex;
  flex: 1;
  min-height: 0;
  gap: calc(12 * 100vw / var(--design-w));
  align-items: stretch;
}

.profile-list-panel {
  display: flex;
  flex-direction: column;
  width: calc(260 * 100vw / var(--design-w));
  flex-shrink: 0;
  min-height: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  box-sizing: border-box;
}

.list-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
  gap: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.list-title {
  font-size: var(--profile-fs-md);
  font-weight: 600;
  line-height: 1.4;
  color: var(--app-section-title-color, #303133);
}

.list-head__add {
  --el-button-size: max(26px, calc(30 * 100vh / var(--design-h)));
  min-height: max(26px, calc(30 * 100vh / var(--design-h))) !important;
  height: auto !important;
  padding: calc(5 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) !important;
  font-size: var(--profile-fs-base);
  border-radius: var(--app-filter-bar-radius);
}

.profile-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  min-height: 0;
  overflow-y: auto;
  .sbjk-scroll-y();
}

.profile-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  background: #fff;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  cursor: pointer;
  overflow: hidden;
  transition:
    border-color 0.2s,
    box-shadow 0.2s,
    background-color 0.2s;
  box-sizing: border-box;

  &:hover:not(.profile-card--active) {
    border-color: rgba(24, 144, 255, 0.4);
    box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.08);
  }

  &--active {
    border-color: #1890ff;
    background: linear-gradient(90deg, #f0f7ff 0%, #fff 72%);
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
      rgba(24, 144, 255, 0.14);

    .profile-card__indicator {
      opacity: 1;
    }

    .profile-card__name {
      color: #096dd9;
    }

    .profile-card__count-num {
      color: #1890ff;
    }
  }

  &--default:not(.profile-card--active) {
    border-color: rgba(24, 144, 255, 0.18);
    background: linear-gradient(180deg, #fafcff 0%, #fff 100%);
  }
}

.profile-card__indicator {
  position: absolute;
  left: 0;
  top: calc(8 * 100vh / var(--design-h));
  bottom: calc(8 * 100vh / var(--design-h));
  width: calc(3 * 100vw / var(--design-w));
  border-radius: 0 calc(2 * 100vw / var(--design-w)) calc(2 * 100vw / var(--design-w)) 0;
  background: #1890ff;
  opacity: 0;
  transition: opacity 0.2s;
}

.profile-card__body {
  min-width: 0;
}

.profile-card__head {
  display: flex;
  align-items: flex-start;
  gap: calc(6 * 100vw / var(--design-w));
  margin-bottom: calc(6 * 100vh / var(--design-h));
}

.profile-card__name {
  flex: 1;
  min-width: 0;
  font-size: var(--profile-fs-md);
  font-weight: 600;
  line-height: 1.4;
  color: #1e3a5f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s;
}

.profile-card__tag {
  flex-shrink: 0;
  height: auto;
  padding: 0 calc(6 * 100vw / var(--design-w));
  font-size: var(--profile-fs-xs);
  line-height: calc(18 * 100vh / var(--design-h));
}

.profile-card__meta {
  display: flex;
  align-items: center;
}

.profile-card__count {
  display: inline-flex;
  align-items: baseline;
  gap: calc(2 * 100vw / var(--design-w));
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  font-size: var(--profile-fs-sm);
  font-style: normal;
  line-height: 1.4;
  color: #64748b;
  background: #f1f5f9;
  border-radius: calc(10 * 100vw / var(--design-w));
}

.profile-card__count-num {
  font-size: var(--profile-fs-base);
  font-weight: 700;
  font-style: normal;
  color: #475569;
  transition: color 0.2s;
}

.profile-card__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: calc(4 * 100vw / var(--design-w));
  margin: 0 calc(-2 * 100vw / var(--design-w));
  padding-top: calc(6 * 100vh / var(--design-h));
  border-top: 1px dashed #e8eef4;
}

.profile-card__action {
  height: auto !important;
  padding: calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w)) !important;
  font-size: var(--profile-fs-base) !important;
  line-height: 1.4;
}

.profile-detail-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  overflow: hidden;
  box-sizing: border-box;
}

.detail-toolbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(14 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(90deg, #f8fbff 0%, #fff 100%);
  box-sizing: border-box;
}

.detail-toolbar__main {
  display: flex;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  min-width: 0;
  flex: 1;
}

.detail-toolbar__accent {
  flex-shrink: 0;
  width: var(--app-section-title-accent-width);
  height: calc(18 * 100vh / var(--design-h));
  border-radius: calc(2 * 100vw / var(--design-w));
  background-color: var(--el-color-primary);
}

.detail-title {
  margin: 0;
  min-width: 0;
  font-size: var(--profile-fs-lg);
  font-weight: 600;
  line-height: 1.4;
  color: #000;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-toolbar__mode {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: calc(8 * 100vw / var(--design-w));
}

.detail-toolbar__mode-btn {
  --el-button-size: max(28px, calc(32 * 100vh / var(--design-h)));
  min-width: calc(72 * 100vw / var(--design-w));
  min-height: max(28px, calc(32 * 100vh / var(--design-h))) !important;
  height: auto !important;
  margin: 0 !important;
  padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
  font-size: var(--profile-fs-base);
  line-height: 1.4;
  border-radius: var(--app-filter-bar-radius);
}

.profile-detail-panel__scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  .sbjk-scroll-y();

  :deep(.el-descriptions__label),
  :deep(.el-descriptions__content) {
    font-size: var(--profile-fs-base);
  }

  .panel-block :deep(.el-form-item__label) {
    font-size: var(--profile-fs-base);
  }

  .panel-block :deep(.el-input__wrapper),
  .panel-block :deep(.el-input-number .el-input__wrapper) {
    font-size: var(--profile-fs-base);
  }
}

.panel-block {
  margin-bottom: calc(18 * 100vh / var(--design-h));

  &:last-child {
    margin-bottom: 0;
  }
}

.panel-title {
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(8 * 100vw / var(--design-w));
  padding-left: calc(12 * 100vw / var(--design-w));
  margin-bottom: calc(10 * 100vh / var(--design-h));
  font-size: var(--profile-fs-section);
  font-weight: var(--app-section-title-font-weight);
  line-height: 1.4;
  color: var(--app-section-title-color);

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: var(--app-section-title-accent-width);
    height: 1em;
    transform: translateY(-50%);
    background-color: var(--el-color-primary);
    border-radius: calc(2 * 100vw / var(--design-w));
  }
}

.panel-title--bound {
  justify-content: space-between;
  width: 100%;
}

.panel-title__text {
  display: inline-flex;
  align-items: center;
  gap: calc(6 * 100vw / var(--design-w));
}

.panel-block__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: calc(20 * 100vw / var(--design-w));
  padding: 0 calc(6 * 100vw / var(--design-w));
  font-size: var(--profile-fs-sm);
  font-weight: 600;
  font-style: normal;
  line-height: calc(18 * 100vh / var(--design-h));
  color: #1890ff;
  background: #e8f4ff;
  border-radius: calc(10 * 100vw / var(--design-w));
}

.panel-title__btn {
  --el-button-size: max(26px, calc(30 * 100vh / var(--design-h)));
  min-height: max(26px, calc(30 * 100vh / var(--design-h))) !important;
  height: auto !important;
  padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w)) !important;
  font-size: var(--profile-fs-base);
  border-radius: var(--app-filter-bar-radius);
}

.panel-block--bound {
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: rgba(255, 255, 255, 0.65);
  box-sizing: border-box;

  .panel-title {
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }
}

.bound-device-table__wrap {
  height: v-bind(boundDeviceTableHeight);
  min-height: calc(120 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  overflow: hidden;

  .bound-device-table__page,
  :deep(.v-tablepage) {
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100% !important;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    height: 100%;
  }

  :deep(.v-tablepage__table .el-table) {
    width: 100% !important;
    --app-list-table-header-bg: #f5f8fb;
    --app-list-table-row-bg: #fff;
    --app-list-table-row-stripe-bg: #fafbfc;
    --app-list-table-row-hover-bg: #f0f7ff;
  }

  :deep(.v-tablepage__table .el-table__header-wrapper .el-table__cell) {
    color: #606266 !important;
    font-weight: 600;
  }

  :deep(.v-tablepage__table .el-table__body .el-table__cell) {
    color: #303133;
  }

  :deep(.cell-abbrev) {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: middle;
  }
}

.panel-block__hint {
  margin-top: calc(8 * 100vh / var(--design-h));
}

.hint-text {
  margin: calc(8 * 100vh / var(--design-h)) 0 0;
  font-size: var(--profile-fs-sm);
  line-height: 1.55;
  color: #64748b;
}

.profile-dialog-select {
  width: 100%;

  :deep(.el-select__wrapper) {
    font-size: var(--profile-fs-base);
  }
}

.profile-dialog-hint {
  margin: calc(10 * 100vh / var(--design-h)) 0 0;
  font-size: var(--profile-fs-sm);
  line-height: 1.55;
  color: #64748b;

  &--last {
    margin-bottom: 0;
  }
}

.profile-dialog-desc {
  margin-bottom: calc(12 * 100vh / var(--design-h));

  :deep(.el-descriptions__label),
  :deep(.el-descriptions__content) {
    font-size: var(--profile-fs-base);
  }
}

.profile-dialog-detail-table {
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.profile-config-form {
  --profile-form-font-size: var(--profile-fs-base);

  :deep(.el-form-item__label) {
    font-size: var(--profile-form-font-size);
    color: #666;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(28px, calc(32 * 100vh / var(--design-h)));
    font-size: var(--profile-form-font-size);
    border-radius: var(--app-filter-bar-radius);
  }
}

.weight-sum {
  font-size: var(--profile-fs-base);
  font-weight: 600;

  &.ok {
    color: #16a34a;
  }

  &.warn {
    color: #dc2626;
  }
}

.config-actions {
  display: flex;
  flex-shrink: 0;
  justify-content: flex-end;
  align-items: center;
  gap: calc(10 * 100vw / var(--design-w));
  margin-top: auto;
  padding-top: calc(12 * 100vh / var(--design-h));
  border-top: 1px solid #e8eef4;

  :deep(.el-button) {
    --el-button-size: max(28px, calc(32 * 100vh / var(--design-h)));
    min-height: max(28px, calc(32 * 100vh / var(--design-h))) !important;
    height: auto !important;
    padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
    font-size: var(--profile-fs-base);
    border-radius: var(--app-filter-bar-radius);
  }
}

.profile-detail-panel--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(200 * 100vh / var(--design-h));
}

.profile-config-table {
  width: 100%;
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  :deep(.el-table__header-wrapper .el-table__cell) {
    background: #f5f8fb !important;
    color: #606266 !important;
    font-weight: 600;
    font-size: var(--profile-fs-base);
  }

  :deep(.el-table__body .el-table__cell) {
    font-size: var(--profile-fs-base);
    color: #303133;
  }

  &--border {
    :deep(.el-table__cell) {
      border-color: #e8eef4 !important;
    }
  }
}

.threshold-table-wrap {
  width: 100%;
}

.threshold-table {
  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-input__wrapper) {
    min-height: max(28px, calc(30 * 100vh / var(--design-h)));
    font-size: var(--profile-fs-base);
  }
}

.threshold-table__add {
  margin-top: calc(8 * 100vh / var(--design-h));
  padding: calc(2 * 100vh / var(--design-h)) 0 !important;
  font-size: var(--profile-fs-base) !important;
}

.threshold-table__hint {
  margin: calc(8 * 100vh / var(--design-h)) 0 0;
  font-size: var(--profile-fs-sm);
  line-height: 1.55;
  color: #64748b;
}

.profile-dialog-desc :deep(.el-descriptions) {
  --el-descriptions-table-border: 1px solid #e8eef4;
}
</style>

<style lang="less">
.profile-config-select-popper {
  border-radius: calc(6 * 100vw / var(--design-w));

  .el-select-dropdown__item {
    font-size: max(14px, calc(14 * 100vw / var(--design-w)));
    line-height: 1.4;
    padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }
}
</style>
