<template>
  <div class="analyse-page">
    <header class="page-header">
      <div class="page-header__row">
        <div class="page-header__text">
          <h1 class="page-title">数据上传与分析向导</h1>
          <p class="page-subtitle">
            通过分步引导完成表单填写，包括数据上传、参数设置、信息确认和提交分析
          </p>
        </div>
        <div class="page-header__meta">
          <span class="page-header__step">第 {{ active + 1 }} / {{ steps.length }} 步</span>
          <span class="page-header__percent">{{ progressPercent }}%</span>
        </div>
      </div>
      <div class="page-progress" role="progressbar" :aria-valuenow="progressPercent" aria-valuemin="0" aria-valuemax="100">
        <div class="page-progress__bar" :style="{ width: `${progressPercent}%` }"></div>
      </div>
    </header>

    <div class="analyse-layout">
      <aside class="step-sidebar">
        <div class="step-navigation">
          <h3 class="nav-title">填写步骤</h3>
          <div class="step-list">
            <div
              v-for="(item, index) in steps"
              :key="index"
              class="step-item"
              :class="{
                active: active === index,
                completed: active > index,
                disabled: active < index,
              }"
            >
              <div class="step-icon">
                <span>{{ index + 1 }}</span>
              </div>
              <div class="step-content">
                <div class="step-title">{{ item.title }}</div>
                <div class="step-description">{{ item.desc }}</div>
              </div>
            </div>
          </div>
          <div class="nav-tips">
            <p class="info-text">每个步骤完成后可进入下一步</p>
            <p class="info-text">预计用时 3–5 分钟</p>
          </div>
        </div>
      </aside>

      <main class="step-main">
        <el-card shadow="never" class="step-card">
          <template #header>
            <div class="card-header" :class="{ 'card-header--import': active === 1 }">
              <div class="card-header__main">
                <div class="card-title">{{ steps[active].title }}</div>
                <div class="card-desc">{{ steps[active].desc }}</div>
                <p v-if="active === 1 && hasImportData" class="card-header__status">已导入，请在下方表格核对数据</p>
              </div>
              <div v-if="active === 1" class="card-header__actions">
                <el-button type="primary" @click="uploadDialogVisible = true">
                  <el-icon class="card-header__btn-icon"><Upload /></el-icon>
                  导入 Excel
                </el-button>
              </div>
            </div>
          </template>
          <div class="step-body">
            <div class="basic-form-wrap" v-show="active === 0">
              <el-form :model="form" :rules="rules" label-width="auto" class="analyse-form">
                <el-form-item label="集团考核">
                  <el-input
                    v-model="form.Remark"
                    placeholder=""
                    class="analyse-form__control"
                    :formatter="formatValue"
                    :parser="parseValue"
                  >
                    <template #suffix>
                      <span>% </span>
                    </template>
                  </el-input>
                </el-form-item>
                <el-form-item label="日期">
                  <el-date-picker
                    class="analyse-form__control analyse-form__control--date"
                    :clearable="false"
                    v-model="form.Month"
                    type="month"
                    placeholder="请选择月份"
                    format="YYYY-MM"
                    value-format="YYYY-MM"
                    :disabled-date="disabledFutureMonths"
                  />
                </el-form-item>
              </el-form>
            </div>
            <div class="import-step" v-show="active === 1">
              <div class="analyse-data-panel">
                <div class="analyse-data-panel__tabs-wrap">
                  <div class="db-tabs db-tabs--main analyse-data-tabs" role="tablist" aria-label="导入数据表">
                    <button
                      v-for="tab in importDataTabs"
                      :key="tab.key"
                      type="button"
                      class="db-tab"
                      role="tab"
                      :aria-selected="activeName === tab.key"
                      :class="{ 'db-tab--active': activeName === tab.key }"
                      @click="activeName = tab.key"
                    >
                      {{ tab.label }}
                    </button>
                  </div>
                </div>
                <div class="analyse-data-panel__body">
                  <div v-show="activeName === 'first'" class="analyse-data-pane">
                  <el-table
                    :data="productionIndicators"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="ProductionIndicator" label="生产指标" align="center" />
                    <el-table-column prop="Value" label="月指标" align="center">
                      <template #default="scope">{{ scope.row.Value.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="AnnualPlan" label="年度计划" align="center">
                      <template #default="scope">{{ scope.row.AnnualPlan.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="VsPlan" label="比计划" align="center">
                      <template #default="scope">{{ scope.row.VsPlan.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Remark" label="备注" align="center" />
                  </el-table>
                  </div>
                  <div v-show="activeName === 'second'" class="analyse-data-pane">
                  <el-table
                    :data="coalAshStats"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="MineType" label="矿别" align="center" />
                    <el-table-column prop="CoalTransferAmount" label="原煤调入量（万吨）" align="center">
                      <template #default="scope">{{ scope.row.CoalTransferAmount.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="MonthlyAsh" label="月度灰分（%）" align="center">
                      <template #default="scope">{{ scope.row.MonthlyAsh.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="PlannedAsh" label="计划灰分（%）" align="center">
                      <template #default="scope">{{ scope.row.PlannedAsh.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="VsPlan" label="比计划" align="center">
                      <template #default="scope">{{ scope.row.VsPlan.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Remark" label="备注" align="center" />
                  </el-table>
                  </div>
                  <div v-show="activeName === 'third'" class="analyse-data-pane">
                  <el-table
                    :data="cleanCoalStats"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="Region" label="区域" align="center" />
                    <el-table-column prop="CoalType" label="煤种" align="center" />
                    <el-table-column prop="QualifiedRate" label="精煤灰分区间合格率（%）" align="center">
                      <template #default="scope">{{ scope.row.QualifiedRate.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="AvgAshContent" label="外运精煤平均灰分（%）" align="center">
                      <template #default="scope">{{ scope.row.AvgAshContent.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="QualifiedRatePlan" label="精煤灰分区间合格率计划（%）" align="center">
                      <template #default="scope">{{ scope.row.QualifiedRatePlan.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Remark" label="备注" align="center" />
                  </el-table>
                  </div>
                  <div v-show="activeName === 'fourth'" class="analyse-data-pane">
                  <el-table
                    :data="cleanCoalMoistureStats"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="Region" label="区域" align="center" />
                    <el-table-column prop="ActualMoisture" label="实际" align="center">
                      <template #default="scope">{{ scope.row.ActualMoisture.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="StandardMoisture" label="考核" align="center">
                      <template #default="scope">{{ scope.row.StandardMoisture.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="VsStandard" label="比考核" align="center">
                      <template #default="scope">{{ scope.row.VsStandard.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Remark" label="备注" align="center" />
                  </el-table>
                  </div>
                  <div v-show="activeName === 'fifth'" class="analyse-data-pane">
                  <el-table
                    :data="hourlyProcessingStats"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="Region" label="区域" align="center" />
                    <el-table-column prop="ActualProcessing" label="实际" align="center">
                      <template #default="scope">{{ scope.row.ActualProcessing.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="StandardProcessing" label="考核" align="center">
                      <template #default="scope">{{ scope.row.StandardProcessing.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="VsStandard" label="比考核" align="center">
                      <template #default="scope">{{ scope.row.VsStandard.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Remark" label="备注" align="center" />
                  </el-table>
                  </div>
                  <div v-show="activeName === 'sixth'" class="analyse-data-pane">
                  <el-table
                    :data="bulkMaterialConsumption"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="ItemName" label="项目" align="center" />
                    <el-table-column prop="EastRegionConsumption" label="东区" align="center">
                      <template #default="scope">{{ scope.row.EastRegionConsumption.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="WestRegionConsumption" label="西区" align="center">
                      <template #default="scope">{{ scope.row.WestRegionConsumption.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="EastRegionStandard" label="东区考核指标" align="center">
                      <template #default="scope">{{ scope.row.EastRegionStandard.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="WestRegionStandard" label="西区考核指标" align="center">
                      <template #default="scope">{{ scope.row.WestRegionStandard.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Remark" label="备注" align="center" />
                  </el-table>
                  </div>
                  <div v-show="activeName === 'seventh'" class="analyse-data-pane">
                  <el-table
                    :data="bulkMaterialStats"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="Objname" label="主材名称" align="center" />
                    <el-table-column prop="Eastvalue" label="东区消耗(吨)" align="center">
                      <template #default="scope">{{ scope.row.Eastvalue.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Westvalue" label="西区消耗(吨)" align="center">
                      <template #default="scope">{{ scope.row.Westvalue.toFixed(2) }}</template>
                    </el-table-column>
                    <el-table-column prop="Sumvalue" label="合计" align="center">
                      <template #default="scope">{{ scope.row.Sumvalue.toFixed(2) }}</template>
                    </el-table-column>
                  </el-table>
                  </div>
                  <div v-show="activeName === 'eighth'" class="analyse-data-pane">
                  <el-table
                    :data="managerList"
                    stripe
                    border
                    class="analyse-import-table"
                  >
                    <el-table-column prop="ManagerName" label="管理内容" align="center" />
                    <el-table-column prop="RemarkBad" label="问题措施" align="center" />
                    <el-table-column prop="RemarkGood" label="亮点" align="center" />
                  </el-table>
                  </div>
                </div>
              </div>
            </div>
            <div class="" v-show="active === 2">
              <el-table
                :data="tableData"
                stripe
                border
                class="analyse-import-table"
                :span-method="objectSpanMethod"
              >
                <el-table-column prop="IndicatorType" label="指标类型" width="100" align="center" />
                <el-table-column prop="IndicatorName" label="指标名称" width="" align="center" />
                <el-table-column prop="ScoringModel" label="评分模型" width="180" align="center">
                  <template #default="scope">
                    <div v-if="scope.row.IndicatorType == '管理'">/</div>
                    <div v-else>{{ scope.row.ScoringModel }}</div>
                  </template>
                </el-table-column>
                <el-table-column prop="" label="优秀区间" width="180" align="center">
                  <template #default="scope">
                    <div v-if="scope.row.IndicatorType == '管理'">/</div>
                    <div v-else>
                      <span>{{
                        `${scope.row.ScoringModel == '区间评分' ? '≥' : '≤'}${scope.row.ExcellentMin}${scope.row.Remark} (${scope.row.ExcellentScoreMin} -${scope.row.ExcellentScoreMax}分)`
                      }}</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column prop="" label="良好区间" width="180" align="center">
                  <template #default="scope">
                    <div v-if="scope.row.IndicatorType == '管理'">/</div>
                    <div v-else>
                      <span>{{
                        `${scope.row.GoodMin}-${scope.row.GoodMax}${scope.row.Remark} (${scope.row.GoodScoreMin} -${scope.row.GoodScoreMax}分)`
                      }}</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column prop="" label="合格区间" width="180" align="center">
                  <template #default="scope">
                    <div v-if="scope.row.IndicatorType == '管理'">/</div>
                    <div v-else>
                      <span>{{
                        `${scope.row.QualifiedMin}-${scope.row.QualifiedMax}${scope.row.Remark} (${scope.row.QualifiedScoreMin} -${scope.row.QualifiedScoreMax}分)`
                      }}</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column prop="" label="不合格区间" width="180" align="center">
                  <template #default="scope">
                    <div v-if="scope.row.IndicatorType == '管理'">/</div>
                    <div v-else>
                      <span>{{
                        `${scope.row.ScoringModel == '区间评分' ? '＞' : '＜'} ${scope.row.UnqualifiedMax}${scope.row.Remark} (${scope.row.UnqualifiedScoreMin} -${scope.row.UnqualifiedScoreMax}分)`
                      }}</span>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-show="active === 3">
              <el-table
                :data="scoreList"
                stripe
                border
                class="analyse-import-table"
              >
                <el-table-column prop="IndicatorType" label="指标类型" width="100" align="center" />
                <el-table-column prop="IndicatorName" label="指标名称" width="" align="center" />
                <el-table-column prop="ActualValue" label="实际数值" width="" align="center">
                  <template #default="scope">
                    {{ scope.row.ActualValue ? scope.row.ActualValue.toFixed(2) : '/' }}
                  </template>
                </el-table-column>
                <el-table-column prop="ScoreRange" label="评分区间" width="" align="center" />
                <el-table-column prop="IndicatorScore" label="指标评分" width="" align="center">
                  <template #default="scope">{{ scope.row.IndicatorScore.toFixed(2) }}</template>
                </el-table-column>
                <el-table-column prop="WeightRatio" label="权重比例" width="" align="center">
                  <template #default="scope">
                    {{ scope.row.WeightRatio ? scope.row.WeightRatio.toFixed(2) : '/' }}
                  </template>
                </el-table-column>
                <el-table-column prop="ActualScore" label="实际评分" width="" align="center">
                  <template #default="scope">{{ scope.row.ActualScore.toFixed(2) }}</template>
                </el-table-column>
              </el-table>
            </div>
          </div>
          <footer class="analyse-footer">
            <div class="analyse-footer__steps">
              <el-button v-show="active !== 0" @click="prevStep">上一步</el-button>
              <el-button v-show="active < 2" type="primary" @click="nextStep">下一步</el-button>
              <el-button v-show="active === 2" type="success" @click="submitData">提交分析</el-button>
              <el-button v-show="active === 3" type="success" @click="handleExportDoc">导出文档</el-button>
            </div>
            <el-button class="analyse-footer__close" @click="handleClose">关闭</el-button>
          </footer>
        </el-card>
      </main>
    </div>

    <Dialog
      v-model="uploadDialogVisible"
      title="导入 Excel 数据"
      :width="uploadDialogWidth"
      :max-height="uploadDialogMaxHeight"
      :fullscreen="false"
      append-to-body
    >
      <el-upload
        class="analyse-upload-dialog"
        accept=".xls,.xlsx"
        :limit="1"
        drag
        :action="uploadAction"
        :headers="uploadHeaders"
        :show-file-list="true"
        :on-success="onDialogUploadSuccess"
        :on-exceed="onUploadExceed"
      >
        <el-icon class="analyse-upload-dialog__icon"><Upload /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或 <em>点击选择</em></div>
        <template #tip>
          <div class="el-upload__tip">支持 .xls / .xlsx，单次上传 1 个文件</div>
        </template>
      </el-upload>
      <template #footer>
        <el-button @click="uploadDialogVisible = false">关闭</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { GetScoreStandard, SaveScoreAll, GetManageWord } from '@/api/productScore'
import { Dialog } from '@/components/Dialog'
import { Upload } from '@element-plus/icons-vue'
import moment from 'moment'
import { computed, ref, reactive, onMounted } from 'vue'
import {
  ElButton,
  ElCard,
  ElDatePicker,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElTable,
  ElTableColumn,
  ElUpload,
} from 'element-plus'
import { scoreApiBase, scoreUploadHeaders, parseScorePayload, lastMonthStr } from '../_shared.js'

const emit = defineEmits(['close'])

const uploadDialogVisible = ref(false)
const uploadDialogWidth = 'calc(520 * 100vw / var(--design-w))'
const uploadDialogMaxHeight = 'calc(420 * 100vh / var(--design-h))'
const uploadAction = scoreApiBase() + '/api/Score/UploadTaskSupervisorExcel'
const uploadHeaders = scoreUploadHeaders()

const steps = [
  { title: '基本信息', desc: '填写基本信息' },
  { title: '导入数据', desc: '导入Excel数据进行确认' },
  { title: '评分标准', desc: '生产信息评分标准' },
  { title: '完成', desc: '生成得分信息' },
]
const activeName = ref('first')
const active = ref(0)

const importDataTabs = [
  { key: 'first', label: '主要生产指标统计表' },
  { key: 'second', label: '原煤量与灰分统计表' },
  { key: 'third', label: '精煤区间合格率与外运平均灰分统计表' },
  { key: 'fourth', label: '精煤水分统计表' },
  { key: 'fifth', label: '东西区主洗台时处理量统计表' },
  { key: 'sixth', label: '大宗物资消耗量统计表' },
  { key: 'seventh', label: '主材消耗' },
  { key: 'eighth', label: '管理' },
]

const progressPercent = computed(() => {
  if (steps.length <= 1) return 100
  return Math.round((active.value / (steps.length - 1)) * 100)
})

const form = reactive({
  TotalScore: 0,
  ScoreStandardId: 0,
  Month: moment().format('YYYY-MM'),
  Remark: '1.98',
})
const rules = reactive({
  Month: [{ required: true, message: '请选择月份', trigger: 'change' }],
})
const scoreList = ref([])
const tableData = ref([])
const productionIndicators = ref([])
const coalAshStats = ref([])
const cleanCoalStats = ref([])
const cleanCoalMoistureStats = ref([])
const hourlyProcessingStats = ref([])
const bulkMaterialConsumption = ref([])
const bulkMaterialStats = ref([])
const managerList = ref([])

const hasImportData = computed(
  () =>
    productionIndicators.value.length > 0 ||
    coalAshStats.value.length > 0 ||
    cleanCoalStats.value.length > 0 ||
    cleanCoalMoistureStats.value.length > 0 ||
    hourlyProcessingStats.value.length > 0 ||
    bulkMaterialConsumption.value.length > 0 ||
    bulkMaterialStats.value.length > 0 ||
    managerList.value.length > 0
)

const nextStep = () => {
  if (active.value++ > 3) active.value = 3
}

const prevStep = () => {
  if (active.value-- < 0) active.value = 0
}

const submitData = () => {
  if (!form.ScoreStandardId || tableData.value.length === 0) {
    return ElMessage.warning(
      '评分标准未设定：请先在「评分设定」或「指标权重」中配置并保存（写入 t_score_standard / t_score_detail），再提交导入分析'
    )
  }
  if (
    productionIndicators.value.length == 0 &&
    coalAshStats.value.length == 0 &&
    cleanCoalStats.value.length == 0 &&
    cleanCoalMoistureStats.value.length == 0 &&
    hourlyProcessingStats.value.length == 0 &&
    bulkMaterialConsumption.value.length == 0 &&
    bulkMaterialStats.value.length == 0
  ) {
    return ElMessage.warning('未监测到需要评分的数据，请上传excel文件！')
  }

  SaveScoreAll({
    baseData: form,
    productionIndicators: productionIndicators.value,
    coalAsh: coalAshStats.value,
    cleanCoal: cleanCoalStats.value,
    cleanCoalMoisture: cleanCoalMoistureStats.value,
    hourlyProcessing: hourlyProcessingStats.value,
    bulkMaterialConsumption: bulkMaterialConsumption.value,
    bulkMaterial: bulkMaterialStats.value,
    managerList: managerList.value,
  }).then((res) => {
    const data = parseScorePayload(res.data)
    scoreList.value = data
    ElMessage({ message: '保存成功', type: 'success' })
    nextStep()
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

const handleUploadSuccess = (response) => {
  if (response?.code == 400) {
    ElMessage.error('上传文件失败：' + (response.msg || '未知错误'))
    return false
  }
  const data = parseScorePayload(response?.data)
  if (!data) {
    ElMessage.error('上传返回数据无效')
    return false
  }
  productionIndicators.value = data.list1 || []
  coalAshStats.value = data.list2 || []
  cleanCoalStats.value = data.list3 || []
  cleanCoalMoistureStats.value = data.list4 || []
  hourlyProcessingStats.value = data.list5 || []
  bulkMaterialConsumption.value = data.list6 || []
  bulkMaterialStats.value = data.list7 || []
  managerList.value = data.list8 || []
  return true
}

const onDialogUploadSuccess = (response) => {
  if (handleUploadSuccess(response)) {
    ElMessage.success('导入成功')
    uploadDialogVisible.value = false
  }
}

const onUploadExceed = () => {
  ElMessage.warning('单次仅可上传 1 个文件，请先移除已选文件')
}

const handleClose = () => {
  emit('close')
}

const disabledFutureMonths = (time) => {
  const currentDate = new Date()
  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth()

  const selectedYear = time.getFullYear()
  const selectedMonth = time.getMonth()

  if (selectedYear > currentYear) return true
  if (selectedYear === currentYear && selectedMonth >= currentMonth) return true
  return false
}

onMounted(() => {
  form.Month = lastMonthStr()
  GetScoreStandard().then((res) => {
    const data = parseScorePayload(res.data)
    tableData.value = data.list
    form.ScoreStandardId = data.data.Id
  })
})

const formatValue = (value) => `${value}`

const parseValue = (value) =>
  value
    .replace(/[^\d.]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^(\d*\.\d*?)\..*$/, '$1')

const handleExportDoc = () => {
  GetManageWord(form.Month).then((res) => {
    window.open(`${scoreApiBase()}${res.msg}`, '_blank')
  })
}
</script>

<style scoped lang="less">
.analyse-page {
  --analyse-primary: #1890ff;
  --analyse-primary-bg: #e8f4ff;
  --analyse-success: #52c41a;
  --analyse-success-bg: #f6ffed;
  --analyse-border: #e8eef4;
  --analyse-text: #303133;
  --analyse-text-secondary: #909399;
  --analyse-font: max(13px, calc(14 * 100vw / var(--design-w)));
  --analyse-font-sm: max(12px, calc(13 * 100vw / var(--design-w)));
  --analyse-title-font: max(17px, calc(19 * 100vw / var(--design-w)));
  --analyse-heading-font: max(14px, calc(15 * 100vw / var(--design-w)));
  --analyse-card-title-font: max(15px, calc(16 * 100vw / var(--design-w)));
  --analyse-radius: calc(8 * 100vw / var(--design-w));
  --analyse-sidebar-w: clamp(220px, 22vw, 280px);
  --analyse-control-width: calc(200 * 100vw / var(--design-w));
  --analyse-date-width: max(140, calc(140 * 100vw / var(--design-w)));
  --app-filter-control-font-size: var(--analyse-font);
  --app-filter-control-height: max(34px, calc(36 * 100vh / var(--design-h)));
  --app-filter-control-min-height-px: 32px;
  --app-control-input-font-size: var(--app-filter-control-font-size);
  --app-control-input-height: var(--app-filter-control-height);
  --app-control-input-min-height-px: 32px;
  --app-control-input-padding-x: calc(12 * 100vw / var(--design-w));
  --app-control-input-padding-y: calc(7 * 100vh / var(--design-h));
  --app-control-input-icon-size: max(14px, calc(15 * 100vw / var(--design-w)));
  --app-control-btn-height: var(--app-filter-control-height);
  --app-control-btn-font-size: var(--app-filter-control-font-size);
  --app-control-btn-min-height-px: 32px;
  --app-control-btn-padding-x: calc(16 * 100vw / var(--design-w));
  --app-control-btn-padding-y: calc(6 * 100vh / var(--design-h));

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  background: #f5f7fa;
  font-size: var(--analyse-font);
  line-height: 1.5;
  color: var(--analyse-text);
  overflow: hidden;

  :deep(.el-input),
  :deep(.el-date-editor) {
    height: max(var(--app-control-input-min-height-px), var(--app-filter-control-height));
    vertical-align: middle;

    .el-input__wrapper {
      min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
      padding: var(--app-control-input-padding-y) var(--app-control-input-padding-x);
      box-sizing: border-box;
      border-radius: var(--app-filter-bar-radius, 4px);
    }

    .el-input__inner {
      font-size: var(--app-control-input-font-size);
      height: auto;
      line-height: 1.45;
      padding: 0;
      box-sizing: border-box;
    }

    .el-input__prefix,
    .el-input__suffix {
      font-size: var(--app-control-input-icon-size);

      .el-icon,
      svg {
        width: 1em;
        height: 1em;
        font-size: var(--app-control-input-icon-size);
      }
    }
  }
}

.page-header {
  flex-shrink: 0;
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.page-header__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  margin-bottom: calc(10 * 100vh / var(--design-h));
}

.page-header__text {
  flex: 1;
  min-width: 0;
}

.page-title {
  margin: 0 0 calc(4 * 100vh / var(--design-h));
  font-size: var(--analyse-title-font);
  font-weight: 600;
  color: var(--analyse-text);
  line-height: 1.4;
}

.page-subtitle {
  margin: 0;
  font-size: var(--analyse-font);
  color: var(--analyse-text-secondary);
  line-height: 1.55;
}

.page-header__meta {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: calc(4 * 100vh / var(--design-h));
  font-size: var(--analyse-font);
  color: var(--analyse-text-secondary);
}

.page-header__percent {
  font-size: max(18px, calc(22 * 100vw / var(--design-w)));
  font-weight: 600;
  color: var(--analyse-primary);
  line-height: 1.2;
}

.page-progress {
  height: calc(4 * 100vh / var(--design-h));
  min-height: 3px;
  border-radius: 100px;
  background: #e8eef4;
  overflow: hidden;
}

.page-progress__bar {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #69b1ff 0%, var(--analyse-primary) 100%);
  transition: width 0.25s ease;
}

.analyse-layout {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: calc(14 * 100vw / var(--design-w));
  align-items: stretch;
}

.step-sidebar {
  flex: 0 0 var(--analyse-sidebar-w);
  width: var(--analyse-sidebar-w);
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.step-navigation {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: var(--analyse-radius);
  padding: calc(14 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border: 1px solid var(--analyse-border);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);
  overflow: hidden;
}

.nav-title {
  margin: 0 0 calc(10 * 100vh / var(--design-h));
  font-size: var(--analyse-heading-font);
  font-weight: 600;
  color: var(--analyse-text);
  flex-shrink: 0;
}

.step-list {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(8 * 100vh / var(--design-h));
  overflow-y: auto;
  margin-bottom: calc(10 * 100vh / var(--design-h));
}

.nav-tips {
  flex-shrink: 0;
  padding-top: calc(10 * 100vh / var(--design-h));
  border-top: 1px solid var(--analyse-border);
}

.step-item {
  border: 1px solid var(--analyse-border);
  border-radius: calc(6 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
  display: flex;
  align-items: flex-start;
  gap: calc(10 * 100vw / var(--design-w));
  background: #fff;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
}

.step-item.completed {
  border-color: rgba(82, 196, 26, 0.35);
  background: var(--analyse-success-bg);
}

.step-item.active {
  border-color: rgba(24, 144, 255, 0.45);
  background: var(--analyse-primary-bg);
  box-shadow: 0 0 0 1px rgba(24, 144, 255, 0.12);
}

.step-item.disabled {
  opacity: 0.55;
  background: #fafafa;
}

.step-icon {
  width: calc(32 * 100vw / var(--design-w));
  height: calc(32 * 100vw / var(--design-w));
  min-width: 28px;
  min-height: 28px;
  border-radius: 50%;
  background: #f0f2f5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: var(--analyse-font-sm);
  color: var(--analyse-text-secondary);
  flex-shrink: 0;
}

.step-item.completed .step-icon {
  background: var(--analyse-success);
  color: #fff;
}

.step-item.active .step-icon {
  background: var(--analyse-primary);
  color: #fff;
}

.step-content {
  flex: 1;
  min-width: 0;
}

.step-title {
  font-weight: 600;
  font-size: var(--analyse-font);
  color: var(--analyse-text);
  margin-bottom: calc(2 * 100vh / var(--design-h));
}

.step-description {
  font-size: var(--analyse-font-sm);
  color: var(--analyse-text-secondary);
  line-height: 1.45;
}

.info-text {
  margin: 0 0 calc(4 * 100vh / var(--design-h));
  color: var(--analyse-text-secondary);
  font-size: var(--analyse-font-sm);
  line-height: 1.55;

  &:last-child {
    margin-bottom: 0;
  }
}

.app-control-btn() {
  --el-button-size: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
  box-sizing: border-box;
  min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height)) !important;
  height: auto !important;
  padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x) !important;
  font-size: var(--app-control-btn-font-size);
  line-height: 1.45;
  border-radius: var(--app-filter-bar-radius, 4px);
}

.step-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.step-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: none;
  border-radius: var(--analyse-radius);
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w))
    rgba(15, 35, 75, 0.05);

  :deep(.el-card__header) {
    flex-shrink: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    background: #fafbfc;
    border-bottom: 1px solid var(--analyse-border);
  }

  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 0;
    overflow: hidden;
  }

  :deep(.el-table) {
    font-size: var(--analyse-font);
    --el-table-border-color: var(--analyse-border);
    --el-table-header-bg-color: #f5f8fb;
  }

  :deep(.el-table .cell) {
    padding: calc(9 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    line-height: 1.5;
    font-size: var(--analyse-font);
  }

  :deep(.el-table th.el-table__cell) {
    background: #f5f8fb !important;
    color: #606266;
    font-weight: 600;
    font-size: var(--analyse-font);
  }

  :deep(.el-table td.el-table__cell) {
    color: var(--analyse-text);
    font-size: var(--analyse-font);
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) {
    background: #fafbfc;
  }
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(12 * 100vw / var(--design-w));
}

.card-header__main {
  flex: 1;
  min-width: 0;
}

.card-header__actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  align-self: center;

  :deep(.el-button) {
    .app-control-btn();
    margin: 0;
  }
}

.card-header__btn-icon {
  margin-right: calc(4 * 100vw / var(--design-w));
  font-size: max(15px, calc(16 * 100vw / var(--design-w)));
}

.card-header__status {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: var(--analyse-font-sm);
  color: var(--analyse-success);
  line-height: 1.5;
}

.card-header__hint {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: var(--analyse-font-sm);
  color: var(--analyse-text-secondary);
  line-height: 1.5;
}

.card-title {
  font-size: var(--analyse-card-title-font);
  font-weight: 600;
  color: var(--analyse-text);
  margin-bottom: calc(4 * 100vh / var(--design-h));
}

.card-desc {
  font-size: var(--analyse-font);
  color: var(--analyse-text-secondary);
}

.step-body {
  flex: 1;
  min-height: 0;
  box-sizing: border-box;
  padding: calc(14 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  overflow: auto;
}

.analyse-footer {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: calc(10 * 100vw / var(--design-w));
  padding: calc(10 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  border-top: 1px solid var(--analyse-border);
  background: #fafbfc;

  &__steps {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: calc(10 * 100vw / var(--design-w));
    flex: 1;
    min-width: 0;
    justify-content: flex-end;
  }

  &__close {
    flex-shrink: 0;
    margin-left: auto;
  }

  :deep(.el-button) {
    .app-control-btn();
    margin: 0;
  }
}

.analyse-form {
  max-width: calc(560 * 100vw / var(--design-w));

  :deep(.el-form-item) {
    margin-bottom: calc(18 * 100vh / var(--design-h));

    &:last-child {
      margin-bottom: 0;
    }
  }

  .analyse-form__control {
    width: var(--analyse-control-width);
    max-width: 100%;
  }

  .analyse-form__control--date {
    width: var(--analyse-date-width);
    max-width: 100%;
  }

  :deep(.analyse-form__control--date.el-date-editor) {
    width: var(--analyse-date-width) !important;
    flex: 0 0 auto;
  }

  :deep(.el-form-item__label) {
    font-size: var(--analyse-font);
    color: var(--analyse-text);
    padding-right: calc(12 * 100vw / var(--design-w));
    line-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
  }
}

.basic-form-wrap {
  width: min(100%, calc(520 * 100vw / var(--design-w)));
  margin: calc(4 * 100vh / var(--design-h)) auto 0;
  padding: calc(16 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  background: #fafbfc;
  border-radius: calc(6 * 100vw / var(--design-w));
  border: 1px solid var(--analyse-border);
}

.analyse-upload-dialog {
  --analyse-font: max(13px, calc(14 * 100vw / var(--design-w)));
  --analyse-font-sm: max(12px, calc(13 * 100vw / var(--design-w)));
  width: 100%;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    width: 100%;
    padding: calc(28 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
    border-color: #d9dee6;
    background: #fafbfc;
    transition: border-color 0.2s, background 0.2s;
  }

  :deep(.el-upload-dragger:hover) {
    border-color: var(--analyse-primary);
    background: var(--analyse-primary-bg);
  }

  &__icon {
    margin-bottom: calc(8 * 100vh / var(--design-h));
    font-size: calc(40 * 100vw / var(--design-w));
    color: var(--analyse-primary);
  }

  :deep(.el-upload__text) {
    font-size: var(--analyse-font);
    color: #606266;
  }

  :deep(.el-upload__text em) {
    color: var(--analyse-primary);
    font-style: normal;
    font-weight: 600;
  }

  :deep(.el-upload__tip) {
    margin-top: calc(8 * 100vh / var(--design-h));
    font-size: var(--analyse-font-sm);
    color: var(--analyse-text-secondary);
  }
}

.import-step {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.analyse-data-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--analyse-border);
  border-radius: calc(6 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;
}

.analyse-data-panel__tabs-wrap {
  flex-shrink: 0;
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-bottom: 1px solid var(--analyse-border);
  background: #fafbfc;
  overflow-x: auto;
}

.analyse-data-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0;
  min-width: min-content;

  .db-tab {
    min-width: calc(72 * 100vw / var(--design-w));
    max-width: calc(220 * 100vw / var(--design-w));
    padding: var(--app-control-btn-padding-y) calc(14 * 100vw / var(--design-w));
    font-size: var(--analyse-font);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.analyse-data-panel__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

.analyse-data-pane {
  min-height: min(calc(320 * 100vh / var(--design-h)), 48vh);
}

.db-tabs {
  display: inline-flex;
  align-items: stretch;
  flex-shrink: 0;
  box-sizing: border-box;
  padding: calc(2 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
  border: 1px solid #e4e7ed;
  border-radius: calc(4 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;
}

.db-tabs--main {
  display: inline-flex;
  align-items: stretch;
  align-self: flex-start;
  flex-shrink: 0;
  max-width: 100%;
  flex-wrap: wrap;
}

.db-tab {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: max(var(--app-filter-control-min-height-px), var(--app-filter-control-height));
  padding: var(--app-control-btn-padding-y) calc(16 * 100vw / var(--design-w));
  border: none;
  border-radius: 0;
  background: transparent;
  font-size: var(--analyse-font);
  font-weight: 400;
  line-height: 1.4;
  color: #909399;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.2s, color 0.2s;

  &:hover:not(.db-tab--active) {
    color: #606266;
  }
}

.db-tab--active {
  background: #e8f4ff;
  color: #1890ff;
  font-weight: 500;

  &:first-child {
    border-radius: calc(3 * 100vw / var(--design-w)) 0 0 calc(3 * 100vw / var(--design-w));
  }

  &:last-child {
    border-radius: 0 calc(3 * 100vw / var(--design-w)) calc(3 * 100vw / var(--design-w)) 0;
  }
}

.analyse-import-table {
  width: 100%;
}

@media (max-width: 1100px) {
  .analyse-page {
    --analyse-sidebar-w: 100%;
    overflow: auto;
  }

  .analyse-layout {
    flex-direction: column;
    min-height: auto;
  }

  .step-sidebar {
    flex: none;
    width: 100%;
    max-height: calc(280 * 100vh / var(--design-h));
  }

  .step-navigation {
    max-height: calc(280 * 100vh / var(--design-h));
  }

  .step-list {
    flex: none;
    max-height: calc(160 * 100vh / var(--design-h));
  }

  .step-main {
    min-height: calc(420 * 100vh / var(--design-h));
  }

  .page-header__row {
    flex-direction: column;
  }

  .page-header__meta {
    flex-direction: row;
    align-items: center;
    width: 100%;
    justify-content: space-between;
  }
}
</style>
