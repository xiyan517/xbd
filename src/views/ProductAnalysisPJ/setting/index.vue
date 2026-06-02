<template>
  <div class="content-page">
    <el-card shadow="never" class="page-card page-card--main">
      <div class="content-layout content-layout--main">
        <div class="content-head">
          <h2 class="content-title">评分设定</h2>
          <div class="content-toolbar">
            <el-button type="primary" @click="handleSave">保存设定</el-button>
            <el-button v-if="showImportButton" type="success" @click="handleAdd">添加新指标</el-button>
          </div>
        </div>

        <div class="content-section content-section--table">
          <div class="content-table-panel">
            <div class="content-table-panel__head">
              <div class="content-subtitle">评分范围设定</div>
              <p class="content-section__desc">
                根据数据类型建立评分模型，按照模型要求设定指标的评分范围，评价实际数据与参考指标间的差异。
              </p>
            </div>
            <div class="content-table-panel__body">
              <TablePage
                ref="settingTableRef"
                class="content-section__table"
                :row-number="false"
                :table-height="0"
                :table-params="settingTableParams"
                @button-handle="onSettingTableButton"
              />
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <Dialog
      v-model="dialogVisible"
      title="编辑评分范围"
      class="setting-score-dialog"
      :width="settingDialogWidth"
      append-to-body
    >
        <el-form :model="form" :label-width="settingFormLabelWidth" class="setting-dialog-form">
          <el-form-item label="指标类型">
            <el-select
              v-model="form.IndicatorType"
              :disabled="form.Id > 0"
              placeholder="请选择指标类型"
              @change="changeIndicatorType"
            >
              <el-option
                v-for="(item, index) in options"
                :key="index"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="指标名称">
            <el-input v-model="form.IndicatorName" />
          </el-form-item>
          <p class="setting-form-hint">* 管理默认 100 分，无需填写区间内容</p>
          <el-form-item label="评分模型">
            <el-radio-group v-model="form.ScoringModel">
              <el-radio value="区间评分" label="区间评分">区间评分</el-radio>
              <el-radio value="反向区间" label="反向区间">反向区间</el-radio>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="优秀区间" class="setting-form-item--range">
            <div class="setting-form-range">
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.ExcellentMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '≥' : '≤' }}</span>
                  </template>
                </el-input>
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.ExcellentMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '≥' : '≤' }}</span>
                  </template>
                </el-input>
                <el-input v-model="form.Remark" class="setting-form-range__input setting-form-range__input--unit" placeholder="单位" />
              </div>
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.ExcellentScoreMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.ExcellentScoreMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <el-input class="setting-form-range__input setting-form-range__input--unit" disabled placeholder="分" />
              </div>
            </div>
          </el-form-item>
          <el-form-item label="良好区间" class="setting-form-item--range">
            <div class="setting-form-range">
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.GoodMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '＞' : '＜' }}</span>
                  </template>
                </el-input>
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.GoodMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '≥' : '≤' }}</span>
                  </template>
                </el-input>
                <el-input v-model="form.Remark" class="setting-form-range__input setting-form-range__input--unit" placeholder="单位" />
              </div>
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.GoodScoreMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.GoodScoreMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <el-input class="setting-form-range__input setting-form-range__input--unit" disabled placeholder="分" />
              </div>
            </div>
          </el-form-item>
          <el-form-item label="合格区间" class="setting-form-item--range">
            <div class="setting-form-range">
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.QualifiedMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '＞' : '＜' }}</span>
                  </template>
                </el-input>
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.QualifiedMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '≥' : '≤' }}</span>
                  </template>
                </el-input>
                <el-input v-model="form.Remark" class="setting-form-range__input setting-form-range__input--unit" placeholder="单位" />
              </div>
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.QualifiedScoreMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.QualifiedScoreMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <el-input class="setting-form-range__input setting-form-range__input--unit" disabled placeholder="分" />
              </div>
            </div>
          </el-form-item>
          <el-form-item label="不合格区间" class="setting-form-item--range">
            <div class="setting-form-range">
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.UnqualifiedMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '＞' : '＜' }}</span>
                  </template>
                </el-input>
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.UnqualifiedMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                >
                  <template #prefix>
                    <span>{{ form.ScoringModel === '区间评分' ? '≥' : '≤' }}</span>
                  </template>
                </el-input>
                <el-input v-model="form.Remark" class="setting-form-range__input setting-form-range__input--unit" placeholder="单位" />
              </div>
              <div class="setting-form-range__row">
                <el-input
                  v-model="form.UnqualifiedScoreMax"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <span class="setting-form-range__sep">-</span>
                <el-input
                  v-model="form.UnqualifiedScoreMin"
                  class="setting-form-range__input"
                  :formatter="formatValue"
                  :parser="parseValue"
                />
                <el-input class="setting-form-range__input setting-form-range__input--unit" disabled placeholder="分" />
              </div>
            </div>
          </el-form-item>
        </el-form>
      <template #footer>
        <div class="setting-dialog__footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="SubmitAdd">确定</el-button>
        </div>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ElButton, ElCard, ElForm, ElFormItem, ElInput, ElMessage, ElOption, ElSelect } from 'element-plus'
import { GetScoreStandard, GetScoreIndicatorType, SaveScoreIndicator } from '@/api/productScore'
import { Dialog } from '@/components/Dialog'
import { isScoreAdmin, parseScorePayload } from '../_shared.js'

const settingDialogWidth = 'calc(520 * 100vw / var(--design-w))'
const settingFormLabelWidth = 'calc(88 * 100vw / var(--design-w))'

const baseData = ref({
  IndicatorType: '管理',
  IndicatorName: '',
  ScoringModel: '区间评分',
})
const settingTableRef = ref()
const tableData = ref([])
const dialogVisible = ref(false)
const options = ref([])
const form = ref({})
const editIndex = ref(-1)
const showImportButton = ref(false)

const formatValue = (value) => `${value}`

const parseValue = (value) =>
  value
    .replace(/[^\d.]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^(\d*\.\d*?)\..*$/, '$1')

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatManageSlash(row) {
  return row.IndicatorType === '管理' ? '/' : ''
}

function formatScoringModel(row) {
  const slash = formatManageSlash(row)
  if (slash) return slash
  return escapeHtml(row.ScoringModel ?? '')
}

function formatExcellentRange(row) {
  const slash = formatManageSlash(row)
  if (slash) return slash
  const op = row.ScoringModel === '区间评分' ? '≥' : '≤'
  return escapeHtml(
    `${op}${row.ExcellentMin}${row.Remark} (${row.ExcellentScoreMin} -${row.ExcellentScoreMax}分)`,
  )
}

function formatGoodRange(row) {
  const slash = formatManageSlash(row)
  if (slash) return slash
  return escapeHtml(
    `${row.GoodMin}-${row.GoodMax}${row.Remark} (${row.GoodScoreMin} -${row.GoodScoreMax}分)`,
  )
}

function formatQualifiedRange(row) {
  const slash = formatManageSlash(row)
  if (slash) return slash
  return escapeHtml(
    `${row.QualifiedMin}-${row.QualifiedMax}${row.Remark} (${row.QualifiedScoreMin} -${row.QualifiedScoreMax}分)`,
  )
}

function formatUnqualifiedRange(row) {
  const slash = formatManageSlash(row)
  if (slash) return slash
  const op = row.ScoringModel === '区间评分' ? '＞' : '＜'
  return escapeHtml(
    `${op} ${row.UnqualifiedMax}${row.Remark} (${row.UnqualifiedScoreMin} -${row.UnqualifiedScoreMax}分)`,
  )
}

const settingTableParams = computed(() => ({
  rows: tableData.value,
  spanMethod: objectSpanMethod,
  toolbar: [
    { methods: 'edit', name: '修改', type: 'primary' },
    { methods: 'del', name: '删除', type: 'danger' },
  ],
  columns: [
    { name: '指标类型', key: 'IndicatorType', align: 'center' },
    { name: '指标名称', key: 'IndicatorName', align: 'center' },
    { name: '评分模型', key: 'ScoringModel', align: 'center', formatter: formatScoringModel },
    { name: '优秀区间', key: 'ExcellentMin', align: 'center', formatter: formatExcellentRange },
    { name: '良好区间', key: 'GoodMin', align: 'center', formatter: formatGoodRange },
    { name: '合格区间', key: 'QualifiedMin', align: 'center', formatter: formatQualifiedRange },
    { name: '不合格区间', key: 'UnqualifiedMin', align: 'center', formatter: formatUnqualifiedRange },
  ],
}))

const reloadSettingTable = () => {
  nextTick(() => settingTableRef.value?.reloadTable())
}

const onSettingTableButton = (row, methods) => {
  const index = tableData.value.indexOf(row)
  if (index < 0) return
  if (methods === 'edit') handleEdit(row, index)
  else if (methods === 'del') handleDel(row, index)
}

const handleEdit = (row, index) => {
  editIndex.value = index
  form.value = Object.assign({}, row)
  dialogVisible.value = true
}

const handleDel = (row, index) => {
  const type = row.IndicatorType
  const sameTypeRows = tableData.value.filter((item) => item.IndicatorType === type)

  if (sameTypeRows.length <= 1) {
    ElMessage.warning(`${type} 至少保留一项，不能全部删除`)
    return
  }

  if (!row.Id) {
    return ElMessage.warning('该数据为默认数据，请修改内容无需删除')
  }
  tableData.value.splice(index, 1)
  handleSave()
}

const handleAdd = () => {
  form.value = {
    IndicatorType: '管理',
    IndicatorName: '',
    ScoringModel: '区间评分',
  }
  dialogVisible.value = true
}

const changeIndicatorType = (value) => {
  if (value == '管理') {
    form.value = {
      Id: form.value.Id,
      IndicatorType: '管理',
      IndicatorName: form.value.IndicatorName,
      ScoringModel: '',
      ExcellentMin: '',
      ExcellentMax: '',
      ExcellentScoreMin: '',
      ExcellentScoreMax: '',
      GoodMin: '',
      GoodMax: '',
      GoodScoreMin: '',
      GoodScoreMax: '',
      QualifiedMin: '',
      QualifiedMax: '',
      QualifiedScoreMin: '',
      QualifiedScoreMax: '',
      UnqualifiedMin: '',
      UnqualifiedMax: '',
      UnqualifiedScoreMin: '',
      UnqualifiedScoreMax: '',
      Remark: '',
    }
  } else {
    form.value = {
      IndicatorType: form.value.IndicatorType,
      IndicatorName: '',
      ScoringModel: form.value.ScoringModel,
      ExcellentMin: 95,
      ExcellentMax: 100,
      ExcellentScoreMin: 90,
      ExcellentScoreMax: 100,
      GoodMin: 85,
      GoodMax: 95,
      GoodScoreMin: 80,
      GoodScoreMax: 90,
      QualifiedMin: 70,
      QualifiedMax: 85,
      QualifiedScoreMin: 60,
      QualifiedScoreMax: 80,
      UnqualifiedMin: 0,
      UnqualifiedMax: 70,
      UnqualifiedScoreMin: 0,
      UnqualifiedScoreMax: 60,
      Remark: '%',
    }
  }
}

const SubmitAdd = () => {
  if (form.value.IndicatorType == '管理') {
    if (!form.value.IndicatorName) {
      ElMessage.warning('请填写指标名称')
      return
    }
    if (editIndex.value != -1) {
      tableData.value[editIndex.value] = {
        Id: form.value.Id,
        IndicatorType: '管理',
        IndicatorName: form.value.IndicatorName,
        ScoringModel: form.value.ScoringModel,
        Weight: form.value.Weight || 0,
      }
    } else {
      tableData.value.push({
        Id: form.value.Id,
        IndicatorType: '管理',
        IndicatorName: form.value.IndicatorName,
        ScoringModel: form.value.ScoringModel,
        Weight: 0,
      })
    }
  } else {
    if (!form.value.IndicatorName) {
      ElMessage.warning('请填写指标名称')
      return
    }

    if (
      form.value.ExcellentMin === null ||
      form.value.ExcellentMin === '' ||
      form.value.ExcellentMin === undefined ||
      form.value.ExcellentMax === null ||
      form.value.ExcellentMax === '' ||
      form.value.ExcellentMax === undefined ||
      form.value.ExcellentScoreMin === null ||
      form.value.ExcellentScoreMin === '' ||
      form.value.ExcellentScoreMin === undefined ||
      form.value.ExcellentScoreMax === null ||
      form.value.ExcellentScoreMax === '' ||
      form.value.ExcellentScoreMax === undefined
    ) {
      ElMessage.warning('请填写优秀区间指标范围')
      return
    }
    if (
      form.value.GoodMin === null ||
      form.value.GoodMin === '' ||
      form.value.GoodMin === undefined ||
      form.value.GoodMax === null ||
      form.value.GoodMax === '' ||
      form.value.GoodMax === undefined ||
      form.value.GoodScoreMin === null ||
      form.value.GoodScoreMin === '' ||
      form.value.GoodScoreMin === undefined ||
      form.value.GoodScoreMax === null ||
      form.value.GoodScoreMax === '' ||
      form.value.GoodScoreMax === undefined
    ) {
      ElMessage.warning('请填写良好区间指标范围')
      return
    }
    if (
      form.value.QualifiedMin === null ||
      form.value.QualifiedMin === '' ||
      form.value.QualifiedMin === undefined ||
      form.value.QualifiedMax === null ||
      form.value.QualifiedMax === '' ||
      form.value.QualifiedMax === undefined ||
      form.value.QualifiedScoreMin === null ||
      form.value.QualifiedScoreMin === '' ||
      form.value.QualifiedScoreMin === undefined ||
      form.value.QualifiedScoreMax === null ||
      form.value.QualifiedScoreMax === '' ||
      form.value.QualifiedScoreMax === undefined
    ) {
      ElMessage.warning('请填写合格区间指标范围')
      return
    }

    if (
      form.value.UnqualifiedMin === null ||
      form.value.UnqualifiedMin === '' ||
      form.value.UnqualifiedMin === undefined ||
      form.value.UnqualifiedMax === null ||
      form.value.UnqualifiedMax === '' ||
      form.value.UnqualifiedMax === undefined ||
      form.value.UnqualifiedScoreMin === null ||
      form.value.UnqualifiedScoreMin === '' ||
      form.value.UnqualifiedScoreMin === undefined ||
      form.value.UnqualifiedScoreMax === null ||
      form.value.UnqualifiedScoreMax === '' ||
      form.value.UnqualifiedScoreMax === undefined
    ) {
      ElMessage.warning('请填写不合格区间指标范围')
      return
    }

    if (editIndex.value != -1) {
      tableData.value[editIndex.value] = form.value
    } else {
      tableData.value.push(form.value)
    }
  }
  editIndex.value = -1
  dialogVisible.value = false
  handleSave()
}

const handleSave = () => {
  const data = { data: baseData.value, list: tableData.value }
  SaveScoreIndicator(data).then(() => {
    ElMessage.success('保存成功')
    initData()
  })
}

const objectSpanMethod = ({ row, column, rowIndex, columnIndex }) => {
  if (columnIndex === 0) {
    const indicatorType = row.IndicatorType
    let rowspan = 1

    if (rowIndex > 0 && tableData.value[rowIndex - 1].IndicatorType === indicatorType) {
      return [0, 0]
    }

    for (let i = rowIndex + 1; i < tableData.value.length; i++) {
      if (tableData.value[i].IndicatorType === indicatorType) {
        rowspan++
      } else {
        break
      }
    }
    return [rowspan, 1]
  }
}

const initData = () => {
  GetScoreStandard().then((res) => {
    const data = parseScorePayload(res.data)
    tableData.value = data.list
    baseData.value = data.data
    reloadSettingTable()
  })
}

onMounted(() => {
  GetScoreIndicatorType().then((res) => {
    const data = parseScorePayload(res.data)
    options.value = data.map((a) => ({
      value: a,
      label: a,
    }))
  })
  initData()
  if (isScoreAdmin()) {
    showImportButton.value = true
  }
})
</script>

<style scoped lang="less">
.content-page {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  margin: 1vw;
  min-height: calc(var(--app-page-fill-height) - 2vw);
  overflow: auto;
}

.page-card--main {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.page-card {
  flex-shrink: 0;
  margin: 0;
  overflow: hidden;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: none;

  :deep(.el-card__body) {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: inherit;
  }
}

.content-layout {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  gap: calc(16 * 100vh / var(--design-h));
}

.content-layout--main {
  min-height: calc(520 * 100vh / var(--design-h));
}

.content-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
  flex-wrap: wrap;
  flex-shrink: 0;
}

.content-title {
  margin: 0;
  flex-shrink: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.content-toolbar {
  --app-filter-control-font-size: calc(13 * 100vw / var(--design-w));
  --app-filter-control-height: calc(32 * 100vh / var(--design-h));
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 28px;
  --app-control-input-padding-x: calc(10 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(6 * 100vh / var(--design-h));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 28px;
  --app-control-btn-padding-x: calc(14 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(5 * 100vh / var(--design-h));

  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--app-filter-bar-item-gap, calc(12 * 100vw / var(--design-w)));
  font-size: var(--app-filter-control-font-size);

  :deep(.el-button) {
    --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
    height: auto !important;
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
    font-size: var(--app-control-btn-font-size);
    line-height: 1.4;
    border-radius: var(--app-filter-bar-radius, 4px);
  }
}

.content-section {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
}

.content-section--table {
  flex: 1;
  min-height: calc(320 * 100vh / var(--design-h));
  padding: 0;
  display: flex;
  flex-direction: column;
}

.content-table-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: linear-gradient(180deg, #fafbfc 0%, #fff 100%);
}

.content-table-panel__head {
  flex-shrink: 0;

  .content-section__desc {
    margin: calc(6 * 100vh / var(--design-h)) 0 0;
  }

  .content-subtitle {
    margin: 0;
    font-size: max(14px, calc(15 * 100vw / var(--design-w)));
    font-weight: 600;
    color: #303133;
    line-height: 1.4;
  }
}

.content-section__desc {
  margin: 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
  line-height: 1.55;
}

.content-table-panel__body {
  box-sizing: border-box;
  flex: 1;
  min-height: calc(280 * 100vh / var(--design-h));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid #e8eef4;
  background: #fff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    0 calc(1 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);

  .content-section__table,
  :deep(.v-tablepage) {
    flex: 1;
    width: 100%;
    min-height: 0;
    height: 100% !important;
    display: flex;
    flex-direction: column;
  }

  :deep(.v-tablepage__table) {
    flex: 1;
    min-height: 0;
    height: 100%;
    overflow: hidden;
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
}

.setting-form-hint {
  margin: calc(2 * 100vh / var(--design-h)) 0 calc(8 * 100vh / var(--design-h));
  padding-left: calc(88 * 100vw / var(--design-w));
  font-size: calc(13 * 100vw / var(--design-w));
  color: #cf1322;
  line-height: 1.5;
}

.setting-dialog__footer {
  display: flex;
  justify-content: flex-end;
  gap: calc(10 * 100vw / var(--design-w));

  :deep(.el-button) {
    --setting-dialog-btn-h: calc(30 * 100vh / var(--design-h));
    --setting-dialog-btn-font: calc(13 * 100vw / var(--design-w));
    --el-button-size: max(26px, var(--setting-dialog-btn-h));
    min-height: max(26px, var(--setting-dialog-btn-h)) !important;
    height: max(26px, var(--setting-dialog-btn-h)) !important;
    padding: calc(5 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w)) !important;
    font-size: var(--setting-dialog-btn-font);
    border-radius: var(--app-filter-bar-radius);
  }
}

.setting-dialog-form {
  --setting-form-control-width: calc(280 * 100vw / var(--design-w));
  --setting-form-range-input-w: calc(88 * 100vw / var(--design-w));
  --setting-form-range-unit-w: calc(56 * 100vw / var(--design-w));
  --setting-form-font-size: calc(13 * 100vw / var(--design-w));
  --setting-form-control-height: calc(32 * 100vh / var(--design-h));
  --setting-form-control-min-h: 28px;
  --setting-form-input-px: calc(10 * 100vw / var(--design-w));
  --setting-form-input-py: calc(6 * 100vh / var(--design-h));

  :deep(.el-form-item) {
    display: flex;
    align-items: center;
    margin-bottom: calc(10 * 100vh / var(--design-h));
    margin-right: 0;
  }

  :deep(.setting-form-item--range) {
    align-items: flex-start;
    margin-bottom: calc(8 * 100vh / var(--design-h));

    .el-form-item__label {
      padding-top: calc(4 * 100vh / var(--design-h));
    }
  }

  :deep(.el-form-item__label) {
    font-size: var(--setting-form-font-size);
    font-weight: 400;
    line-height: 1.4;
    color: #333;
    padding-right: calc(8 * 100vw / var(--design-w));
  }

  :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
    width: var(--setting-form-control-width);
    max-width: 100%;
  }

  :deep(.setting-form-item--range .el-form-item__content) {
    width: 100%;
    max-width: calc(360 * 100vw / var(--design-w));
  }

  :deep(.el-input) {
    width: 100%;
  }

  :deep(.el-select) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: max(var(--setting-form-control-min-h), var(--setting-form-control-height));
    padding: var(--setting-form-input-py) var(--setting-form-input-px);
    font-size: var(--setting-form-font-size);
    border-radius: var(--app-filter-bar-radius);
    box-sizing: border-box;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-input__inner) {
    font-size: var(--setting-form-font-size);
    line-height: 1.4;
    color: #333;
  }

  :deep(.el-input__inner::placeholder) {
    color: #a8abb2;
  }

  :deep(.el-input__prefix) {
    font-size: var(--setting-form-font-size);
    color: #606266;
  }

  :deep(.el-radio) {
    height: max(var(--setting-form-control-min-h), var(--setting-form-control-height));
    margin-right: calc(16 * 100vw / var(--design-w));

    .el-radio__label {
      font-size: var(--setting-form-font-size);
      color: #333;
    }
  }

  .setting-form-range {
    display: flex;
    flex-direction: column;
    gap: calc(6 * 100vh / var(--design-h));
    width: 100%;

    &__row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: calc(8 * 100vw / var(--design-w));
    }

    &__sep {
      flex-shrink: 0;
      font-size: var(--setting-form-font-size);
      color: #909399;
      line-height: 1;
    }

    &__input {
      width: var(--setting-form-range-input-w) !important;
      flex-shrink: 0;

      &--unit {
        width: var(--setting-form-range-unit-w) !important;
      }
    }
  }
}
</style>

<style lang="less">
/* 编辑弹窗：随内容撑开，内容区不出现内部滚动条 */
.el-dialog.app-dialog.setting-score-dialog {
  --app-dialog-body-max-height: none;

  display: flex;
  flex-direction: column;
  max-height: 92vh;
  margin: auto !important;
  overflow: hidden;

  .el-dialog__body {
    flex: 0 1 auto;
    max-height: none !important;
    overflow: visible !important;
  }

  .app-dialog__body {
    overflow: visible;
  }
}
</style>
