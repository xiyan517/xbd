<template>
  <div class="analyse-page" :class="{ 'analyse-page--report-only': reportOnly }">
    <header v-if="reportOnly" class="report-view-header">
      <div class="report-view-header__text">
        <h1 class="report-view-header__title">工艺效果评价报告</h1>
        <p class="report-view-header__subtitle">{{ reportViewSubtitle }}</p>
      </div>
      <el-button class="report-view-header__close" @click="emit('close')">关闭</el-button>
    </header>

    <header v-else class="page-header">
      <div class="page-header__row">
        <div class="page-header__text">
          <h1 class="page-title">{{ pageTitle }}</h1>
          <p class="page-subtitle">{{ pageSubtitle }}</p>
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

    <div class="analyse-layout" :class="{ 'analyse-layout--report-only': reportOnly }">
      <aside v-if="!reportOnly" class="step-sidebar">
        <div class="step-navigation">
          <h3 class="nav-title">填写步骤</h3>
          <div class="step-list">
            <div
              v-for="(item, index) in steps"
              :key="item.key"
              class="step-item"
              :class="{
                active: active === index,
                completed: maxReachedStep > index,
                disabled: !canFreeNavigate && index > maxReachedStep,
              }"
              @click="goStep(index)"
            >
              <div class="step-icon"><span>{{ index + 1 }}</span></div>
              <div class="step-content">
                <div class="step-title">{{ item.title }}</div>
                <div class="step-description">{{ item.desc }}</div>
              </div>
            </div>
          </div>
          <div class="nav-tips">
            <p class="info-text">当前：{{ taskTypeLabel }} · {{ processScopeLabel }}</p>
            <p class="info-text">{{ stepFlowHint }}</p>
            <p v-if="canFreeNavigate" class="info-text">当前模式下可自由切换各步骤</p>
            <p v-else class="info-text">须完成当前步骤内容后，方可进入下一步</p>
          </div>
        </div>
      </aside>

      <main class="step-main" :class="{ 'step-main--report-only': reportOnly }">
        <el-card shadow="never" class="step-card" :class="{ 'step-card--report-only': reportOnly }">
          <template v-if="!reportOnly" #header>
            <div class="card-header">
              <div class="card-header__main">
                <div class="card-title">{{ currentStep.title }}</div>
                <div class="card-desc">{{ currentStep.tableLabel }} · {{ currentStep.desc }}</div>
              </div>
              <el-tag v-if="currentStep.tagType" :type="currentStep.tagType" size="small">{{ currentStep.tagLabel }}</el-tag>
            </div>
          </template>

          <div v-loading="loading" class="step-body">
            <!-- 步骤1：评价任务 -->
            <div v-show="!reportOnly && currentStepKey === 'task'" class="step-scroll-pane">
              <div v-if="isCreate && !readonly" class="basic-form-wrap basic-form-wrap--wide">
                <el-form ref="basicFormRef" :model="draftTask" :rules="taskRules" label-width="110px" class="analyse-form analyse-form--wide">
                  <div class="basic-form-grid">
                    <div class="basic-form-grid__item">
                      <el-form-item label="任务编号">
                        <el-input v-model="draftTask.taskNo" placeholder="留空则系统自动生成" clearable />
                      </el-form-item>
                    </div>
                    <div class="basic-form-grid__item">
                      <el-form-item label="任务名称" prop="taskName">
                        <el-input v-model="draftTask.taskName" placeholder="请输入任务名称" clearable />
                      </el-form-item>
                    </div>
                    <div class="basic-form-grid__item">
                      <el-form-item label="任务类型" prop="taskType">
                        <el-select v-model="draftTask.taskType" placeholder="请选择" clearable @change="onTaskMetaChange">
                          <el-option label="单设备评价" value="单设备评价" />
                          <el-option label="批量评价" value="批量评价" />
                          <el-option label="专项评价" value="专项评价" />
                        </el-select>
                      </el-form-item>
                    </div>
                    <div class="basic-form-grid__item">
                      <el-form-item label="评价范围" prop="processScope">
                        <el-select v-model="draftTask.processScope" placeholder="请选择" clearable @change="onTaskMetaChange">
                          <el-option label="破碎" value="破碎" />
                          <el-option label="筛分" value="筛分" />
                          <el-option label="破碎+筛分" value="破碎+筛分" />
                        </el-select>
                      </el-form-item>
                    </div>
                    <div class="basic-form-grid__item">
                      <el-form-item label="周期开始" prop="periodStart">
                        <el-date-picker v-model="draftTask.periodStart" type="date" value-format="YYYY-MM-DD" />
                      </el-form-item>
                    </div>
                    <div class="basic-form-grid__item">
                      <el-form-item label="周期结束" prop="periodEnd">
                        <el-date-picker v-model="draftTask.periodEnd" type="date" value-format="YYYY-MM-DD" />
                      </el-form-item>
                    </div>
                    <div class="basic-form-grid__item basic-form-grid__item--full">
                      <el-form-item label="备注">
                        <el-input v-model="draftTask.remark" type="textarea" :rows="3" placeholder="选填" />
                      </el-form-item>
                    </div>
                  </div>
                </el-form>
              </div>
              <div v-else-if="task" class="preview-block">
                <el-descriptions :column="2" border>
                  <el-descriptions-item label="任务编号">{{ task.taskNo || '—' }}</el-descriptions-item>
                  <el-descriptions-item label="任务名称">{{ task.taskName || '—' }}</el-descriptions-item>
                  <el-descriptions-item label="任务类型">{{ task.taskType || '—' }}</el-descriptions-item>
                  <el-descriptions-item label="评价范围">{{ task.processScope || '—' }}</el-descriptions-item>
                  <el-descriptions-item label="周期开始">{{ formatDate(task.periodStart) }}</el-descriptions-item>
                  <el-descriptions-item label="周期结束">{{ formatDate(task.periodEnd) }}</el-descriptions-item>
                  <el-descriptions-item label="创建人">{{ task.createdBy || '—' }}</el-descriptions-item>
                  <el-descriptions-item label="创建时间">{{ formatDateTime(task.createdAt) }}</el-descriptions-item>
                  <el-descriptions-item label="更新时间">{{ formatDateTime(task.updatedAt) }}</el-descriptions-item>
                  <el-descriptions-item label="备注" :span="2">{{ task.remark || '—' }}</el-descriptions-item>
                </el-descriptions>
              </div>
              <div v-else class="step-placeholder">
                <div class="step-placeholder__inner">
                  <span class="step-placeholder__title">暂无任务信息</span>
                  <span class="step-placeholder__desc">请先建立评价任务或选择已有任务</span>
                </div>
              </div>
            </div>

            <!-- 步骤2：破碎主数据 -->
            <div v-show="!reportOnly && currentStepKey === 'crushing'" class="step-content-pane">
              <div class="step-data-panel">
                <div class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">破碎主数据录入</span>
                  </div>
                  <div v-if="!readonly" class="step-data-panel__actions">
                    <el-button type="primary" @click="openCrushingDialog()">添加</el-button>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll">
                  <div v-if="!crushingTableData.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">暂无破碎评价记录</span>
                      <span class="step-placeholder__desc">{{ readonly ? '当前任务尚未录入破碎主数据' : '请点击「添加」录入破碎评价记录' }}</span>
                    </div>
                  </div>
                  <div v-else class="crushing-eval-list">
                    <div
                      v-for="(row, index) in crushingTableData"
                      :key="row.id ?? row.sampleNo ?? index"
                      class="crushing-eval-card preview-block"
                    >
                      <div class="crushing-eval-card__head">
                        <span class="crushing-eval-card__title">{{ row.sampleNo || `记录 ${index + 1}` }}</span>
                        <div v-if="!readonly" class="crushing-eval-card__actions">
                          <el-button link type="primary" @click="openCrushingDialog(row, index)">编辑</el-button>
                          <el-button link type="danger" @click="confirmRemoveCrushingEvalRow(row, index)">删除</el-button>
                        </div>
                      </div>
                      <el-descriptions :column="3" border class="crushing-eval-descriptions">
                        <el-descriptions-item label="试验编号">{{ row.sampleNo || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="评价日期">{{ formatDate(row.evalDate) }}</el-descriptions-item>
                        <el-descriptions-item label="班次">{{ row.shiftName || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="设备编号">{{ row.deviceCode || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="要求破碎粒度 d">{{ formatMm(row.requiredCrushSizeD) }}</el-descriptions-item>
                        <el-descriptions-item label="细粒级上限 f">{{ formatMm(row.fineSizeUpperF) }}</el-descriptions-item>
                        <el-descriptions-item label="入料>F+d %">{{ formatPct(row.feedGtDPct, false) }}</el-descriptions-item>
                        <el-descriptions-item label="入料<F-d %">{{ formatPct(row.feedLtDPct, false) }}</el-descriptions-item>
                        <el-descriptions-item label="入料<F-f %">{{ formatPct(row.feedLtFPct, false) }}</el-descriptions-item>
                        <el-descriptions-item label="排料>U+d %">{{ formatPct(row.dischargeGtDPct, false) }}</el-descriptions-item>
                        <el-descriptions-item label="排料<U-d %">{{ formatPct(row.dischargeLtDPct, false) }}</el-descriptions-item>
                        <el-descriptions-item label="排料<U-f %">{{ formatPct(row.dischargeLtFPct, false) }}</el-descriptions-item>
                        <el-descriptions-item label="处理量 t/h">{{ formatNum(row.throughputTph, 't/h') }}</el-descriptions-item>
                        <el-descriptions-item label="转速 rpm">{{ formatNum(row.crusherSpeedRpm, 'rpm') }}</el-descriptions-item>
                        <el-descriptions-item label="电流 A">{{ formatNum(row.crusherCurrentA, 'A') }}</el-descriptions-item>
                        <el-descriptions-item label="齿板间隙 mm">{{ formatMm(row.toothPlateGapMm) }}</el-descriptions-item>
                        <el-descriptions-item label="齿板磨损量 mm">{{ formatMm(row.toothPlateWearMm) }}</el-descriptions-item>
                        <el-descriptions-item label="入料均匀性" :span="3">
                          {{ row.feedUniformity || '—' }}
                        </el-descriptions-item>
                        <el-descriptions-item label="操作调整" :span="3">
                          {{ row.operationAdjustment || '—' }}
                        </el-descriptions-item>
                        <el-descriptions-item label="填报人">{{ row.filler || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="备注" :span="2">{{ row.remark || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="破碎效率 ηp">{{ formatCalcPct(getRowCrushEfficiencyPct(row)) }}</el-descriptions-item>
                        <el-descriptions-item label="细粒级增量 Δ">{{ formatCalcDelta(getRowFineIncrementPct(row)) }}</el-descriptions-item>
                        <el-descriptions-item label="评价结论">{{ getRowCrushingCalcConclusion(row) }}</el-descriptions-item>
                        <el-descriptions-item label="数据类别">{{ CRUSHING_DATA_CATEGORY }}</el-descriptions-item>
                        <el-descriptions-item label="数据来源">{{ CRUSHING_DATA_SOURCE }}</el-descriptions-item>
                        <el-descriptions-item label="创建时间">{{ formatDateTime(row.createdAt) || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="更新时间">{{ formatDateTime(row.updatedAt) || '—' }}</el-descriptions-item>
                      </el-descriptions>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 步骤3：破碎粒级明细 -->
            <div v-show="!reportOnly && currentStepKey === 'crushSize'" class="step-content-pane">
              <div class="step-data-panel">
                <div class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">破碎粒级明细</span>
                    <span class="step-data-panel__hint">按 d、f 划分为 5 档：&lt;f/2、f/2~f、f~d/2、d/2~d、&gt;d（如 d=50、f=13 时为 &lt;6、6~13、13~25、25~50、&gt;50）</span>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll">
                  <div v-if="!crushingEvals.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">暂无关联破碎评价</span>
                      <span class="step-placeholder__desc">请先在「录入破碎主数据」步骤添加记录</span>
                    </div>
                  </div>
                  <div v-else-if="!crushingSizeGroups.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">无法生成粒级结构</span>
                      <span class="step-placeholder__desc">请在破碎主数据中填写「要求破碎粒度 d」与「细粒级上限 f」</span>
                    </div>
                  </div>
                  <div v-else class="crushing-size-list">
                    <div
                      v-for="group in crushingSizeGroups"
                      :key="group.sampleNo"
                      class="crushing-size-card preview-block"
                    >
                      <div class="crushing-size-card__head">
                        <div class="crushing-size-card__head-main">
                          <span class="crushing-size-card__title">{{ group.sampleNo }}</span>
                          <span class="crushing-size-card__meta">
                            要求破碎粒度 d：{{ formatMm(group.d) }} · 细粒级上限 f：{{ formatMm(group.f) }}
                          </span>
                        </div>
                        <div v-if="!readonly" class="crushing-size-card__actions">
                          <el-button link type="primary" @click="openCrushingSizeDialog(group.sampleNo)">编辑</el-button>
                        </div>
                      </div>
                      <el-table :data="group.rows" border stripe size="small" class="crushing-size-table">
                        <el-table-column prop="materialType" label="物料类型" width="100" />
                        <el-table-column prop="sizeFraction" label="粒级" min-width="120" />
                        <el-table-column label="粒级下限/mm" width="110" align="right">
                          <template #default="{ row }">{{ formatSizeBound(row.sizeLowerMm) }}</template>
                        </el-table-column>
                        <el-table-column label="粒级上限/mm" width="110" align="right">
                          <template #default="{ row }">{{ formatSizeBound(row.sizeUpperMm) }}</template>
                        </el-table-column>
                        <el-table-column label="质量/kg" width="100" align="right">
                          <template #default="{ row }">{{ formatNum(row.massKg) }}</template>
                        </el-table-column>
                        <el-table-column label="产率/%" width="100" align="right">
                          <template #default="{ row }">{{ formatPct(getRowCrushingSizeYieldPct(row, group.rows), false) }}</template>
                        </el-table-column>
                        <el-table-column label="灰分/%" width="100" align="right">
                          <template #default="{ row }">{{ formatPct(row.ashPct, false) }}</template>
                        </el-table-column>
                        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
                      </el-table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 步骤4：筛分主数据 -->
            <div v-show="!reportOnly && currentStepKey === 'screening'" class="step-content-pane">
              <div class="step-data-panel">
                <div class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">筛分评价主表</span>
                  </div>
                  <div v-if="!readonly" class="step-data-panel__actions">
                    <el-button type="primary" @click="openScreeningDialog()">添加</el-button>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll">
                  <div v-if="!screeningTableData.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">暂无筛分评价记录</span>
                      <span class="step-placeholder__desc">{{ readonly ? '当前任务尚未录入筛分主数据' : '请点击「添加」录入筛分评价记录' }}</span>
                    </div>
                  </div>
                  <div v-else class="crushing-eval-list">
                    <div
                      v-for="(row, index) in screeningTableData"
                      :key="row.id ?? row.sampleNo ?? index"
                      class="crushing-eval-card preview-block"
                    >
                      <div class="crushing-eval-card__head">
                        <span class="crushing-eval-card__title">{{ row.sampleNo || `记录 ${index + 1}` }}</span>
                        <div v-if="!readonly" class="crushing-eval-card__actions">
                          <el-button link type="primary" @click="openScreeningDialog(row, index)">编辑</el-button>
                          <el-button link type="danger" @click="confirmRemoveScreeningEvalRow(row)">删除</el-button>
                        </div>
                      </div>
                      <el-descriptions :column="3" border class="crushing-eval-descriptions">
                        <el-descriptions-item label="试验编号">{{ row.sampleNo || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="评价日期">{{ formatDate(row.evalDate) }}</el-descriptions-item>
                        <el-descriptions-item label="班次">{{ row.shiftName || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="设备类型">{{ row.deviceType || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="设备名称">{{ row.deviceName || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="设备编号">{{ row.deviceCode || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="设计分级粒度">{{ formatMm(row.designCutSizeMm) }}</el-descriptions-item>
                        <el-descriptions-item label="S25">{{ formatMm(row.s25Mm) }}</el-descriptions-item>
                        <el-descriptions-item label="S50">{{ formatMm(row.s50Mm) }}</el-descriptions-item>
                        <el-descriptions-item label="S75">{{ formatMm(row.s75Mm) }}</el-descriptions-item>
                        <el-descriptions-item label="筛分效率 Si">{{ formatPct(getScreeningPerfField(row, 'screeningEfficiencyPct'), false) }}</el-descriptions-item>
                        <el-descriptions-item label="限上率">{{ formatPct(getScreeningPerfField(row, 'oversizeRatePct'), false) }}</el-descriptions-item>
                        <el-descriptions-item label="限下率">{{ formatPct(getScreeningPerfField(row, 'undersizeRatePct'), false) }}</el-descriptions-item>
                        <el-descriptions-item label="粗粒错配率">{{ formatPct(getScreeningPerfField(row, 'coarseMisplacementPct'), false) }}</el-descriptions-item>
                        <el-descriptions-item label="细粒错配率">{{ formatPct(getScreeningPerfField(row, 'fineMisplacementPct'), false) }}</el-descriptions-item>
                        <el-descriptions-item label="总错配率">{{ formatPct(getScreeningPerfField(row, 'totalMisplacementPct'), false) }}</el-descriptions-item>
                        <el-descriptions-item label="处理量 t/h">{{ formatNum(row.throughputTph, 't/h') }}</el-descriptions-item>
                        <el-descriptions-item label="振幅 mm">{{ formatMm(row.amplitudeMm) }}</el-descriptions-item>
                        <el-descriptions-item label="频率 Hz">{{ formatNum(row.frequencyHz, 'Hz') }}</el-descriptions-item>
                        <el-descriptions-item label="喷水压力 MPa">{{ formatNum(row.sprayPressureMpa, 'MPa') }}</el-descriptions-item>
                        <el-descriptions-item label="筛面压力 MPa">{{ formatNum(row.screenSurfacePressureMpa, 'MPa') }}</el-descriptions-item>
                        <el-descriptions-item label="产品水分">{{ formatPct(row.productMoisturePct, false) }}</el-descriptions-item>
                        <el-descriptions-item label="筛板磨损 mm">{{ formatMm(row.screenPlateWearMm) }}</el-descriptions-item>
                        <el-descriptions-item label="填报人">{{ row.filler || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="备注" :span="2">{{ row.remark || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="Epm">{{ formatMm(getRowScreeningEpmMm(row)) }}</el-descriptions-item>
                        <el-descriptions-item label="评价结论">{{ getRowScreeningCalcConclusion(row) }}</el-descriptions-item>
                        <el-descriptions-item label="数据类别">{{ SCREENING_DATA_CATEGORY }}</el-descriptions-item>
                        <el-descriptions-item label="数据来源">{{ SCREENING_DATA_SOURCE }}</el-descriptions-item>
                        <el-descriptions-item label="创建时间">{{ formatDateTime(row.createdAt) || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="更新时间">{{ formatDateTime(row.updatedAt) || '—' }}</el-descriptions-item>
                      </el-descriptions>
                      <p
                        v-if="describeScreeningPerfGap(row).length"
                        class="crushing-eval-card__perf-gap"
                      >
                        指标未计算：{{ describeScreeningPerfGap(row).join('；') }}
                      </p>
                      <div
                        v-if="screeningPerfUsesSizeDetail && screeningPerfCalcDetailMap[row.sampleNo]?.show"
                        class="screening-perf-calc"
                      >
                        <span class="screening-perf-calc__title">筛分指标计算过程</span>
                        <div class="screening-perf-calc__row">
                          <span class="screening-perf-calc__label">分级粒度 d =</span>
                          <span>{{ screeningPerfCalcDetailMap[row.sampleNo].dText }}</span>
                        </div>
                        <div class="screening-perf-calc__row">
                          <span class="screening-perf-calc__label">质量汇总</span>
                          <span
                            v-for="item in screeningPerfCalcDetailMap[row.sampleNo].basisSpans"
                            :key="item.sym"
                            class="screening-perf-calc__chip"
                          >
                            <span class="screening-perf-calc__sym">{{ item.sym }}</span>
                            <span>{{ item.text }}</span>
                          </span>
                        </div>
                        <div
                          v-for="formula in screeningPerfCalcDetailMap[row.sampleNo].formulaSpans"
                          :key="formula.name"
                          class="screening-perf-calc__row screening-perf-calc__row--formula"
                        >
                          <span class="screening-perf-calc__name">{{ formula.name }}</span>
                          <span class="screening-perf-calc__formula">{{ formula.formula }}</span>
                          <span v-if="formula.expr" class="screening-perf-calc__expr">→ {{ formula.expr }}</span>
                          <span v-else class="screening-perf-calc__expr screening-perf-calc__expr--pending">→ 数据不足，待计算</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 步骤5：筛分粒级明细 -->
            <div v-show="!reportOnly && currentStepKey === 'screenSize'" class="step-content-pane">
              <div class="step-data-panel">
                <div class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">筛分粒级明细</span>
                    <span class="step-data-panel__hint">按设计分级粒度 d 展开入料/筛上/筛下粒级；录入质量后自动计算筛分效率、限上/限下率及错配率</span>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll">
                  <div v-if="!screeningEvalsForSizeStep.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">暂无关联筛分评价</span>
                      <span class="step-placeholder__desc">请先在「录入筛分主数据」添加记录，并填写试验编号与设计分级粒度 d</span>
                    </div>
                  </div>
                  <div v-else-if="!screeningSizeGroups.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">无法生成粒级结构</span>
                      <span class="step-placeholder__desc">请在筛分主数据中填写「设计分级粒度 d」并保存后，再录入粒级明细</span>
                    </div>
                  </div>
                  <div v-else class="crushing-size-list">
                    <div
                      v-for="group in screeningSizeGroups"
                      :key="group.sampleNo"
                      class="crushing-size-card preview-block"
                    >
                      <div class="crushing-size-card__head">
                        <div class="crushing-size-card__head-main">
                          <span class="crushing-size-card__title">{{ group.sampleNo }}</span>
                          <span class="crushing-size-card__meta">
                            设计分级粒度 d：{{ formatMm(group.designCutSizeMm) }}
                            <template v-if="getScreeningPerformanceForSample(group.sampleNo, group.designCutSizeMm)?.hasData">
                              · Si {{ formatPct(getScreeningPerformanceForSample(group.sampleNo, group.designCutSizeMm).screeningEfficiencyPct, false) }}
                              · 限上 {{ formatPct(getScreeningPerformanceForSample(group.sampleNo, group.designCutSizeMm).oversizeRatePct, false) }}
                              · 限下 {{ formatPct(getScreeningPerformanceForSample(group.sampleNo, group.designCutSizeMm).undersizeRatePct, false) }}
                            </template>
                          </span>
                        </div>
                        <div v-if="!readonly" class="crushing-size-card__actions">
                          <el-button link type="primary" @click="openScreeningSizeDialog(group.sampleNo)">编辑</el-button>
                        </div>
                      </div>
                      <el-table :data="group.rows" border stripe size="small" class="crushing-size-table">
                        <el-table-column prop="materialType" label="物料类型" width="88" />
                        <el-table-column prop="sizeFraction" label="粒级" min-width="120" />
                        <el-table-column label="粒级下限/mm" width="100" align="right">
                          <template #default="{ row }">{{ formatSizeBound(row.sizeLowerMm) }}</template>
                        </el-table-column>
                        <el-table-column label="粒级上限/mm" width="100" align="right">
                          <template #default="{ row }">{{ formatSizeBound(row.sizeUpperMm) }}</template>
                        </el-table-column>
                        <el-table-column label="质量/kg" width="96" align="right">
                          <template #default="{ row }">{{ formatNum(row.massKg) }}</template>
                        </el-table-column>
                        <el-table-column label="产率/%" width="88" align="right">
                          <template #default="{ row }">{{ formatPct(getRowScreeningSizeYieldPct(row, group.rows), false) }}</template>
                        </el-table-column>
                        <el-table-column label="灰分/%" width="88" align="right">
                          <template #default="{ row }">{{ formatPct(row.ashPct, false) }}</template>
                        </el-table-column>
                        <el-table-column label="分配率/%" width="88" align="right">
                          <template #default="{ row }">{{ formatPct(getRowScreeningSizeDistributionPct(row, group.rows), false) }}</template>
                        </el-table-column>
                        <el-table-column prop="remark" label="备注" min-width="100" show-overflow-tooltip />
                      </el-table>
                      <div
                        v-if="screeningPerfUsesSizeDetail && screeningPerfCalcDetailMap[group.sampleNo]?.show"
                        class="screening-perf-calc screening-perf-calc--compact"
                      >
                        <span class="screening-perf-calc__title">筛分指标计算过程</span>
                        <div class="screening-perf-calc__row">
                          <span class="screening-perf-calc__label">分级粒度 d =</span>
                          <span>{{ screeningPerfCalcDetailMap[group.sampleNo].dText }}</span>
                        </div>
                        <div class="screening-perf-calc__row">
                          <span class="screening-perf-calc__label">质量汇总</span>
                          <span
                            v-for="item in screeningPerfCalcDetailMap[group.sampleNo].basisSpans"
                            :key="item.sym"
                            class="screening-perf-calc__chip"
                          >
                            <span class="screening-perf-calc__sym">{{ item.sym }}</span>
                            <span>{{ item.text }}</span>
                          </span>
                        </div>
                        <div
                          v-for="formula in screeningPerfCalcDetailMap[group.sampleNo].formulaSpans"
                          :key="formula.name"
                          class="screening-perf-calc__row screening-perf-calc__row--formula"
                        >
                          <span class="screening-perf-calc__name">{{ formula.name }}</span>
                          <span class="screening-perf-calc__formula">{{ formula.formula }}</span>
                          <span v-if="formula.expr" class="screening-perf-calc__expr">→ {{ formula.expr }}</span>
                          <span v-else class="screening-perf-calc__expr screening-perf-calc__expr--pending">→ 数据不足，待计算</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 步骤6：在线运行数据（暂注释，后续再编写）
            <div v-show="!reportOnly && currentStepKey === 'online'" class="step-content-pane">
              <div class="step-data-panel">
                <div class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">在线运行数据</span>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll">
                  <el-table :data="scopedOnlineData" border stripe empty-text="暂无在线运行数据">
                    <el-table-column prop="sourceEvalType" label="来源类型" width="200" />
                    <el-table-column prop="sampleNo" label="试验编号" width="200" />
                    <el-table-column label="采集时间" width="200">
                      <template #default="{ row }">{{ formatDateTime(row.collectTime) }}</template>
                    </el-table-column>
                    <el-table-column prop="deviceName" label="设备名称" width="200" />
                    <el-table-column prop="parameterName" label="参数名称" width="200" />
                    <el-table-column label="参数值" width="200" align="right">
                      <template #default="{ row }">{{ formatParamValue(row) }}</template>
                    </el-table-column>
                    <el-table-column prop="dataSource" label="数据来源" width="200" />
                    <el-table-column prop="collectMethod" label="采集方式" width="200" />
                  </el-table>
                </div>
              </div>
            </div>
            -->

            <!-- 步骤7：评价结果 -->
            <div v-show="!reportOnly && currentStepKey === 'result'" class="step-content-pane">
              <div class="step-data-panel">
                <div class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">评价结果</span>
                    <span class="step-data-panel__hint">根据破碎/筛分主数据按标准指标自动计算实际值、比较结果与评价结论</span>
                  </div>
                  <div v-if="!readonly" class="step-data-panel__actions">
                    <el-button @click="recalculateEvaluationResults">重新计算</el-button>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll">
                  <div v-if="!scopedEvaluationResults.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">暂无评价结果</span>
                      <span class="step-placeholder__desc">请先录入破碎/筛分主数据，再进入本步骤自动计算指标</span>
                    </div>
                  </div>
                  <el-table v-else :data="scopedEvaluationResults" border stripe size="small" class="eval-result-table">
                    <el-table-column prop="sourceEvalType" label="来源类型" width="88" />
                    <el-table-column prop="sampleNo" label="试验编号" width="100" />
                    <el-table-column prop="processStage" label="工艺环节" width="88" />
                    <el-table-column prop="indicatorName" label="指标名称" min-width="120" />
                    <el-table-column label="实际值" width="100" align="right">
                      <template #default="{ row }">{{ formatIndicatorValue(row) }}</template>
                    </el-table-column>
                    <el-table-column prop="targetValue" label="目标值" width="100" />
                    <el-table-column prop="compareResult" label="比较结果" min-width="140" show-overflow-tooltip />
                    <el-table-column prop="evaluationConclusion" label="评价结论" width="88" />
                    <el-table-column prop="formulaDesc" label="计算公式" min-width="160" show-overflow-tooltip />
                    <el-table-column label="计算时间" width="140">
                      <template #default="{ row }">{{ formatDateTime(row.calculatedAt) }}</template>
                    </el-table-column>
                  </el-table>
                </div>
              </div>
            </div>

            <!-- 步骤8：问题诊断 -->
            <div v-show="!reportOnly && currentStepKey === 'problem'" class="step-content-pane">
              <div class="step-data-panel">
                <div class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">问题诊断与整改</span>
                    <span class="step-data-panel__hint">针对异常指标填写表现、原因、核查数据与改进措施；生成或选择标准指标时将自动带入默认诊断内容</span>
                  </div>
                  <div v-if="!readonly" class="step-data-panel__actions">
                    <el-button @click="syncProblemsFromAbnormalResults">从异常指标生成</el-button>
                    <el-button type="primary" @click="openProblemDialog()">添加</el-button>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll">
                  <div v-if="!scopedProblems.length" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">暂无问题诊断记录</span>
                      <span class="step-placeholder__desc">{{ readonly ? '当前任务尚未记录问题诊断' : '可点击「从异常指标生成」或「添加」录入' }}</span>
                    </div>
                  </div>
                  <div v-else class="crushing-eval-list">
                    <div
                      v-for="(row, index) in scopedProblems"
                      :key="row.id ?? `${row.sampleNo}-${row.indicatorName}-${index}`"
                      class="crushing-eval-card preview-block"
                    >
                      <div class="crushing-eval-card__head">
                        <span class="crushing-eval-card__title">
                          {{ row.abnormalIndicator || row.indicatorName || `记录 ${index + 1}` }}
                        </span>
                        <div v-if="!readonly" class="crushing-eval-card__actions">
                          <el-button link type="primary" @click="openProblemDialog(row, findProblemRowIndex(row))">编辑</el-button>
                          <el-button link type="danger" @click="confirmRemoveProblemRow(row, findProblemRowIndex(row))">删除</el-button>
                        </div>
                      </div>
                      <el-descriptions :column="3" border class="crushing-eval-descriptions">
                        <el-descriptions-item label="来源类型">{{ row.sourceEvalType || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="试验编号">{{ row.sampleNo || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="工艺环节">{{ row.processStage || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="指标名称">{{ row.indicatorName || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="实际值">{{ row.actualValue || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="比较结果">{{ row.compareResult || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="异常表现" :span="3">{{ row.abnormalPhenomenon || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="可能原因" :span="3">{{ row.possibleReason || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="核查数据" :span="3">
                          <div v-if="hasProblemCheckData(row)" class="problem-check-data">
                            <div v-if="getRecordedCheckData(row)" class="problem-check-data__block">
                              <div class="problem-check-data__label">已录入</div>
                              <div class="problem-check-data__content">{{ getRecordedCheckData(row) }}</div>
                            </div>
                            <div v-if="row.checkData" class="problem-check-data__block">
                              <div class="problem-check-data__label">补充核查</div>
                              <div class="problem-check-data__content">{{ row.checkData }}</div>
                            </div>
                          </div>
                          <span v-else>—</span>
                        </el-descriptions-item>
                        <el-descriptions-item label="改进措施" :span="3">{{ row.improvementMeasure || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="预期效果" :span="3">{{ row.expectedEffect || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="备注" :span="3">{{ row.remark || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="创建时间">{{ formatDateTime(row.createdAt) || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="更新时间">{{ formatDateTime(row.updatedAt) || '—' }}</el-descriptions-item>
                      </el-descriptions>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 步骤9：评价报告 -->
            <div v-show="showReportPane" class="step-content-pane" :class="{ 'step-content-pane--report-only': reportOnly }">
              <div class="step-data-panel">
                <div v-if="!reportOnly" class="step-data-panel__head">
                  <div class="step-data-panel__head-main">
                    <span class="step-data-panel__title">评价报告</span>
                    <span class="step-data-panel__hint">汇总评价结果、问题诊断措施及工艺曲线</span>
                  </div>
                  <div v-if="!readonly" class="step-data-panel__actions">
                    <el-button type="primary" @click="generateEvaluationReport">生成报告</el-button>
                  </div>
                </div>
                <div class="step-data-panel__body step-data-pane step-data-pane--scroll preview-step">
                  <div v-if="!hasReportPreviewContent" class="step-placeholder step-placeholder--compact">
                    <div class="step-placeholder__inner">
                      <span class="step-placeholder__title">暂无评价报告</span>
                      <span class="step-placeholder__desc">{{ readonly ? '当前任务尚未生成报告' : '完成数据填报并计算评价结果后，点击「生成报告」查看汇总' }}</span>
                    </div>
                  </div>
                  <template v-else>
                    <div v-for="rpt in displayReports" :key="rpt.id ?? rpt.reportNo" class="preview-section">
                      <div class="preview-section__title">报告主表</div>
                      <el-descriptions :column="2" border class="preview-block crushing-eval-descriptions">
                        <el-descriptions-item label="报告编号">{{ rpt.reportNo || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="报告名称">{{ rpt.reportName || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="评价周期">
                          {{ formatDate(rpt.periodStart) }} ~ {{ formatDate(rpt.periodEnd) }}
                        </el-descriptions-item>
                        <el-descriptions-item label="生成人">{{ rpt.generatedBy || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="生成时间">{{ formatDateTime(rpt.generatedAt) }}</el-descriptions-item>
                        <el-descriptions-item label="摘要" :span="2">{{ rpt.summary || '—' }}</el-descriptions-item>
                        <el-descriptions-item label="备注" :span="2">{{ rpt.remark || '—' }}</el-descriptions-item>
                      </el-descriptions>
                    </div>

                    <div v-if="scopedEvaluationResults.length" class="preview-section">
                      <div class="preview-section__title">计算评价结果</div>
                      <el-table :data="scopedEvaluationResults" border stripe size="small" class="eval-result-table">
                        <el-table-column prop="sourceEvalType" label="来源类型" width="88" />
                        <el-table-column prop="sampleNo" label="试验编号" width="100" />
                        <el-table-column prop="processStage" label="工艺环节" width="88" />
                        <el-table-column prop="indicatorName" label="指标名称" min-width="120" />
                        <el-table-column label="实际值" width="100" align="right">
                          <template #default="{ row }">{{ formatIndicatorValue(row) }}</template>
                        </el-table-column>
                        <el-table-column prop="targetValue" label="目标值" width="100" />
                        <el-table-column prop="compareResult" label="比较结果" min-width="140" show-overflow-tooltip />
                        <el-table-column prop="evaluationConclusion" label="评价结论" width="88" />
                        <el-table-column prop="formulaDesc" label="计算公式" min-width="160" show-overflow-tooltip />
                        <el-table-column label="计算时间" width="140">
                          <template #default="{ row }">{{ formatDateTime(row.calculatedAt) }}</template>
                        </el-table-column>
                      </el-table>
                    </div>

                    <div v-if="scopedProblems.length" class="preview-section">
                      <div class="preview-section__title">问题诊断措施</div>
                      <div class="crushing-eval-list">
                        <div
                          v-for="(row, index) in scopedProblems"
                          :key="row.id ?? `${row.sampleNo}-${row.indicatorName}-${index}`"
                          class="crushing-eval-card preview-block"
                        >
                          <div class="crushing-eval-card__head">
                            <span class="crushing-eval-card__title">
                              {{ row.abnormalIndicator || row.indicatorName || `记录 ${index + 1}` }}
                            </span>
                          </div>
                          <el-descriptions :column="3" border class="crushing-eval-descriptions">
                            <el-descriptions-item label="来源类型">{{ row.sourceEvalType || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="试验编号">{{ row.sampleNo || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="工艺环节">{{ row.processStage || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="指标名称">{{ row.indicatorName || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="实际值">{{ row.actualValue || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="比较结果">{{ row.compareResult || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="异常表现" :span="3">{{ row.abnormalPhenomenon || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="可能原因" :span="3">{{ row.possibleReason || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="核查数据" :span="3">
                              <div v-if="hasProblemCheckData(row)" class="problem-check-data">
                                <div v-if="getRecordedCheckData(row)" class="problem-check-data__block">
                                  <div class="problem-check-data__label">已录入</div>
                                  <div class="problem-check-data__content">{{ getRecordedCheckData(row) }}</div>
                                </div>
                                <div v-if="row.checkData" class="problem-check-data__block">
                                  <div class="problem-check-data__label">补充核查</div>
                                  <div class="problem-check-data__content">{{ row.checkData }}</div>
                                </div>
                              </div>
                              <span v-else>—</span>
                            </el-descriptions-item>
                            <el-descriptions-item label="改进措施" :span="3">{{ row.improvementMeasure || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="预期效果" :span="3">{{ row.expectedEffect || '—' }}</el-descriptions-item>
                            <el-descriptions-item label="备注" :span="3">{{ row.remark || '—' }}</el-descriptions-item>
                          </el-descriptions>
                        </div>
                      </div>
                    </div>

                    <ProcessEffectReportCharts
                      :groups="reportPreviewChartGroups"
                      :visible="showReportPane"
                    />
                  </template>
                </div>
              </div>
            </div>
          </div>

          <footer v-if="!reportOnly" class="analyse-footer">
            <div class="analyse-footer__steps">
              <el-button v-show="active > 0" @click="prevStep">上一步</el-button>
              <el-button v-show="active < steps.length - 1" type="primary" @click="nextStep">下一步</el-button>
              <el-button
                v-show="active === steps.length - 1 && !readonly"
                type="primary"
                :loading="saving"
                @click="onFinishStep"
              >
                完成
              </el-button>
            </div>
            <el-button class="analyse-footer__close" @click="emit('close')">{{ readonly ? '关闭' : '取消' }}</el-button>
          </footer>
        </el-card>
      </main>
    </div>

    <Dialog
      v-model="crushingDialogVisible"
      :title="crushingDialogEditIndex >= 0 ? '编辑破碎评价记录' : '添加破碎评价记录'"
      :width="crushingDialogWidth"
      :max-height="crushingDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      class="crushing-eval-dialog"
      @closed="resetCrushingDialog"
    >
      <el-form
        ref="crushingDialogFormRef"
        :model="crushingDialogForm"
        :rules="crushingDialogRules"
        label-width="120px"
        class="crushing-eval-dialog__form"
      >
        <div class="crushing-eval-dialog__grid">
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="试验编号" prop="sampleNo">
              <el-input v-model="crushingDialogForm.sampleNo" placeholder="试验编号" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="评价日期" prop="evalDate">
              <el-date-picker
                v-model="crushingDialogForm.evalDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="评价日期"
                style="width: 100%"
              />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="班次" prop="shiftName">
              <el-select v-model="crushingDialogForm.shiftName" placeholder="班次" clearable>
                <el-option label="早班" value="早班" />
                <el-option label="中班" value="中班" />
                <el-option label="夜班" value="夜班" />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="设备编号" prop="deviceId">
              <el-select
                v-model="crushingDialogForm.deviceId"
                placeholder="请选择设备"
                filterable
                clearable
                :loading="equipmentLoading"
                @change="(id) => onCrushingEquipmentChange(crushingDialogForm, id)"
              >
                <el-option
                  v-for="item in equipmentOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="数据类别">
              <el-input :model-value="CRUSHING_DATA_CATEGORY" disabled />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="数据来源">
              <el-input :model-value="CRUSHING_DATA_SOURCE" disabled />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="要求破碎粒度 d">
              <el-input v-model="crushingDialogForm.requiredCrushSizeD" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="细粒级上限 f">
              <el-input v-model="crushingDialogForm.fineSizeUpperF" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="入料>F+d %">
              <el-input v-model="crushingDialogForm.feedGtDPct" placeholder="%" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="入料<F-d %">
              <el-input v-model="crushingDialogForm.feedLtDPct" placeholder="%" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="入料<F-f %">
              <el-input v-model="crushingDialogForm.feedLtFPct" placeholder="%" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="排料>U+d %">
              <el-input v-model="crushingDialogForm.dischargeGtDPct" placeholder="%" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="排料<U-d %">
              <el-input v-model="crushingDialogForm.dischargeLtDPct" placeholder="%" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="排料<U-f %">
              <el-input v-model="crushingDialogForm.dischargeLtFPct" placeholder="%" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="处理量 t/h">
              <el-input v-model="crushingDialogForm.throughputTph" placeholder="t/h" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="转速 rpm">
              <el-input v-model="crushingDialogForm.crusherSpeedRpm" placeholder="rpm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="电流 A">
              <el-input v-model="crushingDialogForm.crusherCurrentA" placeholder="A" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="齿板间隙 mm">
              <el-input v-model="crushingDialogForm.toothPlateGapMm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="齿板磨损量 mm">
              <el-input v-model="crushingDialogForm.toothPlateWearMm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="入料均匀性">
              <el-select
                v-model="crushingDialogForm.feedUniformity"
                placeholder="请选择入料均匀性"
                clearable
                filterable
              >
                <el-option
                  v-for="item in FEED_UNIFORMITY_OPTIONS"
                  :key="item.value"
                  :label="item.value"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="操作调整">
              <el-select
                v-model="crushingDialogForm.operationAdjustment"
                placeholder="请选择操作调整"
                clearable
                filterable
              >
                <el-option
                  v-for="item in OPERATION_ADJUSTMENT_OPTIONS"
                  :key="item.value"
                  :label="item.value"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="填报人">
              <el-input v-model="crushingDialogForm.filler" placeholder="填报人" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="备注">
              <el-input v-model="crushingDialogForm.remark" placeholder="备注" clearable />
            </el-form-item>
          </div>
        </div>
        <div class="crushing-eval-dialog__calc">
          <span>破碎效率 ηp：{{ formatCalcPct(getRowCrushEfficiencyPct(crushingDialogForm)) }}</span>
          <span>细粒级增量 Δ：{{ formatCalcDelta(getRowFineIncrementPct(crushingDialogForm)) }}</span>
          <span>评价结论：{{ getRowCrushingCalcConclusion(crushingDialogForm) }}</span>
        </div>
        <div v-if="crushingDialogEditIndex >= 0" class="crushing-eval-dialog__meta">
          <span>创建时间：{{ formatDateTime(crushingDialogForm.createdAt) || '—' }}</span>
          <span>更新时间：{{ formatDateTime(crushingDialogForm.updatedAt) || '—' }}</span>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="crushingDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="crushingDialogSaving" @click="saveCrushingDialog">确定</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="crushingSizeDialogVisible"
      :title="`编辑破碎粒级明细 · ${crushingSizeDialogSampleNo || ''}`"
      :width="crushingSizeDialogWidth"
      :max-height="crushingSizeDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      class="crushing-size-dialog"
      @closed="resetCrushingSizeDialog"
    >
      <div v-if="crushingSizeDialogEval" class="crushing-size-dialog__hint">
        要求破碎粒度 d：{{ formatMm(crushingSizeDialogEval.requiredCrushSizeD) }} ·
        细粒级上限 f：{{ formatMm(crushingSizeDialogEval.fineSizeUpperF) }}
      </div>
      <el-table :data="crushingSizeDialogRows" border stripe size="small" class="crushing-size-dialog__table">
        <el-table-column prop="materialType" label="物料类型" width="88" />
        <el-table-column prop="sizeFraction" label="粒级" min-width="120" />
        <el-table-column label="粒级下限/mm" width="100" align="right">
          <template #default="{ row }">{{ formatSizeBound(row.sizeLowerMm) }}</template>
        </el-table-column>
        <el-table-column label="粒级上限/mm" width="100" align="right">
          <template #default="{ row }">{{ formatSizeBound(row.sizeUpperMm) }}</template>
        </el-table-column>
        <el-table-column label="质量/kg" width="120">
          <template #default="{ row }">
            <el-input v-model="row.massKg" placeholder="kg" clearable @input="recalcCrushingSizeDialogYields" />
          </template>
        </el-table-column>
        <el-table-column label="产率/%" width="88" align="right">
          <template #default="{ row }">{{ formatPct(row.yieldPct, false) }}</template>
        </el-table-column>
        <el-table-column label="灰分/%" width="120">
          <template #default="{ row }">
            <el-input v-model="row.ashPct" placeholder="%" clearable />
          </template>
        </el-table-column>
        <el-table-column label="备注" min-width="120">
          <template #default="{ row }">
            <el-input v-model="row.remark" placeholder="备注" clearable />
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="crushingSizeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="crushingSizeDialogSaving" @click="saveCrushingSizeDialog">确定</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="screeningDialogVisible"
      :title="screeningDialogEditIndex >= 0 ? '编辑筛分评价记录' : '添加筛分评价记录'"
      :width="screeningDialogWidth"
      :max-height="screeningDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      class="crushing-eval-dialog"
      @closed="resetScreeningDialog"
    >
      <el-form
        ref="screeningDialogFormRef"
        :model="screeningDialogForm"
        :rules="screeningDialogRules"
        label-width="120px"
        class="crushing-eval-dialog__form"
      >
        <div class="crushing-eval-dialog__grid">
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="试验编号" prop="sampleNo">
              <el-input v-model="screeningDialogForm.sampleNo" placeholder="试验编号" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="评价日期" prop="evalDate">
              <el-date-picker
                v-model="screeningDialogForm.evalDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="评价日期"
                style="width: 100%"
              />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="班次" prop="shiftName">
              <el-select v-model="screeningDialogForm.shiftName" placeholder="班次" clearable>
                <el-option label="早班" value="早班" />
                <el-option label="中班" value="中班" />
                <el-option label="夜班" value="夜班" />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="设备类型" prop="deviceType">
              <el-select v-model="screeningDialogForm.deviceType" placeholder="设备类型" clearable filterable>
                <el-option v-for="item in SCREENING_DEVICE_TYPE_OPTIONS" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="设备编号" prop="deviceId">
              <el-select
                v-model="screeningDialogForm.deviceId"
                placeholder="请选择设备"
                filterable
                clearable
                :loading="equipmentLoading"
                @change="(id) => onScreeningEquipmentChange(screeningDialogForm, id)"
              >
                <el-option
                  v-for="item in equipmentOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="设备名称">
              <el-input v-model="screeningDialogForm.deviceName" placeholder="设备名称" clearable />
            </el-form-item>
          </div>
          <!-- <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="数据类别">
              <el-input :model-value="SCREENING_DATA_CATEGORY" disabled />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="数据来源">
              <el-input :model-value="SCREENING_DATA_SOURCE" disabled />
            </el-form-item>
          </div> -->
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="设计分级粒度">
              <el-input v-model="screeningDialogForm.designCutSizeMm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="S25">
              <el-input v-model="screeningDialogForm.s25Mm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="S50">
              <el-input v-model="screeningDialogForm.s50Mm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="S75">
              <el-input v-model="screeningDialogForm.s75Mm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div v-if="false" class="crushing-eval-dialog__grid-item">
            <el-form-item label="筛分效率 Si">
              <el-input
                :model-value="formatPct(screeningDialogForm.screeningEfficiencyPct, false)"
                disabled
                placeholder="由粒级明细计算"
              />
            </el-form-item>
          </div>
          <div v-if="false" class="crushing-eval-dialog__grid-item">
            <el-form-item label="限上率">
              <el-input
                :model-value="formatPct(screeningDialogForm.oversizeRatePct, false)"
                disabled
                placeholder="由粒级明细计算"
              />
            </el-form-item>
          </div>
          <div v-if="false" class="crushing-eval-dialog__grid-item">
            <el-form-item label="限下率">
              <el-input
                :model-value="formatPct(screeningDialogForm.undersizeRatePct, false)"
                disabled
                placeholder="由粒级明细计算"
              />
            </el-form-item>
          </div>
          <div v-if="false" class="crushing-eval-dialog__grid-item">
            <el-form-item label="粗粒错配率">
              <el-input
                :model-value="formatPct(screeningDialogForm.coarseMisplacementPct, false)"
                disabled
                placeholder="由粒级明细计算"
              />
            </el-form-item>
          </div>
          <div v-if="false" class="crushing-eval-dialog__grid-item">
            <el-form-item label="细粒错配率">
              <el-input
                :model-value="formatPct(screeningDialogForm.fineMisplacementPct, false)"
                disabled
                placeholder="由粒级明细计算"
              />
            </el-form-item>
          </div>
          <div v-if="false" class="crushing-eval-dialog__grid-item">
            <el-form-item label="总错配率">
              <el-input
                :model-value="formatPct(screeningDialogForm.totalMisplacementPct, false)"
                disabled
                placeholder="由粒级明细计算"
              />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="处理量 t/h">
              <el-input v-model="screeningDialogForm.throughputTph" placeholder="t/h" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="振幅 mm">
              <el-input v-model="screeningDialogForm.amplitudeMm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="频率 Hz">
              <el-input v-model="screeningDialogForm.frequencyHz" placeholder="Hz" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="喷水压力 MPa">
              <el-input v-model="screeningDialogForm.sprayPressureMpa" placeholder="MPa" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="筛面压力 MPa">
              <el-input v-model="screeningDialogForm.screenSurfacePressureMpa" placeholder="MPa" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="产品水分">
              <el-input v-model="screeningDialogForm.productMoisturePct" placeholder="%" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="筛板磨损 mm">
              <el-input v-model="screeningDialogForm.screenPlateWearMm" placeholder="mm" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="填报人">
              <el-input v-model="screeningDialogForm.filler" placeholder="填报人" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="备注">
              <el-input v-model="screeningDialogForm.remark" placeholder="备注" clearable />
            </el-form-item>
          </div>
        </div>
        <div class="crushing-eval-dialog__calc">
          <span>Epm：{{ formatMm(getRowScreeningEpmMm(screeningDialogForm)) }}</span>
          <span>评价结论：{{ getRowScreeningCalcConclusion(screeningDialogForm) }}</span>
        </div>
        <div
          v-if="screeningPerfUsesSizeDetail && screeningDialogCalcDetail.show"
          class="screening-perf-calc screening-perf-calc--dialog"
        >
          <span class="screening-perf-calc__title">筛分指标计算过程</span>
          <div class="screening-perf-calc__row">
            <span class="screening-perf-calc__label">分级粒度 d =</span>
            <span>{{ screeningDialogCalcDetail.dText }}</span>
          </div>
          <div class="screening-perf-calc__row">
            <span class="screening-perf-calc__label">质量汇总</span>
            <span
              v-for="item in screeningDialogCalcDetail.basisSpans"
              :key="item.sym"
              class="screening-perf-calc__chip"
            >
              <span class="screening-perf-calc__sym">{{ item.sym }}</span>
              <span>{{ item.text }}</span>
            </span>
          </div>
          <div
            v-for="formula in screeningDialogCalcDetail.formulaSpans"
            :key="formula.name"
            class="screening-perf-calc__row screening-perf-calc__row--formula"
          >
            <span class="screening-perf-calc__name">{{ formula.name }}</span>
            <span class="screening-perf-calc__formula">{{ formula.formula }}</span>
            <span v-if="formula.expr" class="screening-perf-calc__expr">→ {{ formula.expr }}</span>
            <span v-else class="screening-perf-calc__expr screening-perf-calc__expr--pending">→ 数据不足，待计算</span>
          </div>
        </div>
        <div v-else-if="screeningPerfUsesSizeDetail && describeScreeningPerfGap(screeningDialogForm).length" class="crushing-eval-dialog__meta crushing-eval-dialog__meta--warn">
          <span>{{ describeScreeningPerfGap(screeningDialogForm).join('；') }}</span>
        </div>
        <div v-else-if="screeningPerfUsesSizeDetail" class="crushing-eval-dialog__meta">
          <span>录入筛分粒级明细质量后，将按 Si=U&lt;d/F&lt;d、限上率=U&gt;d/U、限下率=O&lt;d/O 等公式自动计算</span>
        </div>
        <div v-if="screeningDialogEditIndex >= 0" class="crushing-eval-dialog__meta">
          <span>创建时间：{{ formatDateTime(screeningDialogForm.createdAt) || '—' }}</span>
          <span>更新时间：{{ formatDateTime(screeningDialogForm.updatedAt) || '—' }}</span>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="screeningDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="screeningDialogSaving" @click="saveScreeningDialog">确定</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="screeningSizeDialogVisible"
      :title="`编辑筛分粒级明细 · ${screeningSizeDialogSampleNo || ''}`"
      :width="screeningSizeDialogWidth"
      :max-height="screeningSizeDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      class="crushing-size-dialog"
      @closed="resetScreeningSizeDialog"
    >
      <div v-if="screeningSizeDialogEval" class="crushing-size-dialog__hint">
        设计分级粒度：{{ formatMm(screeningSizeDialogEval.designCutSizeMm) }}
      </div>
      <el-table :data="screeningSizeDialogRows" border stripe size="small" class="crushing-size-dialog__table">
        <el-table-column prop="materialType" label="物料类型" width="80" />
        <el-table-column prop="sizeFraction" label="粒级" min-width="110" />
        <el-table-column label="下限/mm" width="88" align="right">
          <template #default="{ row }">{{ formatSizeBound(row.sizeLowerMm) }}</template>
        </el-table-column>
        <el-table-column label="上限/mm" width="88" align="right">
          <template #default="{ row }">{{ formatSizeBound(row.sizeUpperMm) }}</template>
        </el-table-column>
        <el-table-column label="质量/kg" width="108">
          <template #default="{ row }">
            <el-input v-model="row.massKg" placeholder="kg" clearable @input="recalcScreeningSizeDialogCalcs" />
          </template>
        </el-table-column>
        <el-table-column label="产率/%" width="80" align="right">
          <template #default="{ row }">{{ formatPct(row.yieldPct, false) }}</template>
        </el-table-column>
        <el-table-column label="灰分/%" width="108">
          <template #default="{ row }">
            <el-input v-model="row.ashPct" placeholder="%" clearable />
          </template>
        </el-table-column>
        <el-table-column label="分配率/%" width="80" align="right">
          <template #default="{ row }">{{ formatPct(row.distributionRatePct, false) }}</template>
        </el-table-column>
        <el-table-column label="备注" min-width="100">
          <template #default="{ row }">
            <el-input v-model="row.remark" placeholder="备注" clearable />
          </template>
        </el-table-column>
      </el-table>
      <div
        v-if="screeningSizeDialogSampleNo && screeningSizeDialogPerfGap.length"
        class="crushing-size-dialog__gap"
      >
        {{ screeningSizeDialogPerfGap.join('；') }}
      </div>
      <div
        v-else-if="screeningSizeDialogSampleNo && screeningSizeDialogCalcDetail.show"
        class="screening-perf-calc screening-perf-calc--dialog"
      >
        <span class="screening-perf-calc__title">筛分指标计算过程（实时预览）</span>
        <div class="screening-perf-calc__row">
          <span class="screening-perf-calc__label">分级粒度 d =</span>
          <span>{{ screeningSizeDialogCalcDetail.dText }}</span>
        </div>
        <div class="screening-perf-calc__row">
          <span class="screening-perf-calc__label">质量汇总</span>
          <span
            v-for="item in screeningSizeDialogCalcDetail.basisSpans"
            :key="item.sym"
            class="screening-perf-calc__chip"
          >
            <span class="screening-perf-calc__sym">{{ item.sym }}</span>
            <span>{{ item.text }}</span>
          </span>
        </div>
        <div
          v-for="formula in screeningSizeDialogCalcDetail.formulaSpans"
          :key="formula.name"
          class="screening-perf-calc__row screening-perf-calc__row--formula"
        >
          <span class="screening-perf-calc__name">{{ formula.name }}</span>
          <span class="screening-perf-calc__formula">{{ formula.formula }}</span>
          <span v-if="formula.expr" class="screening-perf-calc__expr">→ {{ formula.expr }}</span>
          <span v-else class="screening-perf-calc__expr screening-perf-calc__expr--pending">→ 数据不足，待计算</span>
        </div>
      </div>
      <template #footer>
        <el-button @click="screeningSizeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="screeningSizeDialogSaving" @click="saveScreeningSizeDialog">确定</el-button>
      </template>
    </Dialog>

    <Dialog
      v-model="problemDialogVisible"
      :title="problemDialogEditIndex >= 0 ? '编辑问题诊断' : '添加问题诊断'"
      :width="problemDialogWidth"
      :max-height="problemDialogMaxHeight"
      :fullscreen="false"
      append-to-body
      class="crushing-eval-dialog"
      @closed="resetProblemDialog"
    >
      <el-form
        ref="problemDialogFormRef"
        :model="problemDialogForm"
        :rules="problemDialogRules"
        label-width="120px"
        class="crushing-eval-dialog__form"
      >
        <div class="crushing-eval-dialog__grid">
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="标准指标">
              <el-select
                v-model="problemDialogStandardCode"
                placeholder="选择标准指标以带入默认诊断内容"
                clearable
                filterable
                @change="onProblemStandardIndicatorChange"
              >
                <el-option
                  v-for="item in standardIndicatorOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="来源类型" prop="sourceEvalType">
              <el-select v-model="problemDialogForm.sourceEvalType" placeholder="来源类型" clearable>
                <el-option label="破碎" value="破碎" />
                <el-option label="筛分" value="筛分" />
                <el-option label="脱水" value="脱水" />
              </el-select>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="试验编号">
              <el-input v-model="problemDialogForm.sampleNo" placeholder="试验编号" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="工艺环节">
              <el-input v-model="problemDialogForm.processStage" placeholder="工艺环节" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="异常指标" prop="abnormalIndicator">
              <el-input v-model="problemDialogForm.abnormalIndicator" placeholder="如：破碎效率ηp低" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="指标名称">
              <el-input v-model="problemDialogForm.indicatorName" placeholder="指标名称" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item">
            <el-form-item label="实际值">
              <el-input v-model="problemDialogForm.actualValue" placeholder="实际值" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="比较结果">
              <el-input v-model="problemDialogForm.compareResult" placeholder="比较结果" clearable />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="异常表现">
              <el-input v-model="problemDialogForm.abnormalPhenomenon" type="textarea" :rows="2" placeholder="异常表现" />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="可能原因">
              <el-input v-model="problemDialogForm.possibleReason" type="textarea" :rows="2" placeholder="可能原因" />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="核查数据">
              <div class="problem-check-data problem-check-data--form">
                <div v-if="problemDialogRecordedCheckData" class="problem-check-data__block">
                  <div class="problem-check-data__label">已录入</div>
                  <div class="problem-check-data__content problem-check-data__content--readonly">
                    {{ problemDialogRecordedCheckData }}
                  </div>
                </div>
                <div class="problem-check-data__block">
                  <div class="problem-check-data__label">补充核查</div>
                  <el-input
                    v-model="problemDialogForm.checkData"
                    type="textarea"
                    :rows="3"
                    placeholder="在此补充需要进一步核查的数据"
                  />
                </div>
              </div>
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="改进措施">
              <el-input v-model="problemDialogForm.improvementMeasure" type="textarea" :rows="2" placeholder="改进措施" />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="预期效果">
              <el-input v-model="problemDialogForm.expectedEffect" type="textarea" :rows="2" placeholder="预期效果" />
            </el-form-item>
          </div>
          <div class="crushing-eval-dialog__grid-item crushing-eval-dialog__grid-item--full">
            <el-form-item label="备注">
              <el-input v-model="problemDialogForm.remark" placeholder="备注" clearable />
            </el-form-item>
          </div>
        </div>
        <div v-if="problemDialogEditIndex >= 0" class="crushing-eval-dialog__meta">
          <span>创建时间：{{ formatDateTime(problemDialogForm.createdAt) || '—' }}</span>
          <span>更新时间：{{ formatDateTime(problemDialogForm.updatedAt) || '—' }}</span>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="problemDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="problemDialogSaving" @click="saveProblemDialog">确定</el-button>
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import moment from 'moment'
import { ElMessage, ElMessageBox,ElDescriptions,ElDescriptionsItem} from 'element-plus'
import { Dialog } from '@/components/Dialog'
import { GetEvaluationTaskDetail, GetStandardIndicatorPage, SaveEvaluationTaskFull } from '@/api/productPjfx'
import { GetEquipmentList } from '@/api/equipment'
import ProcessEffectReportCharts from './ProcessEffectReportCharts.vue'
import {
  buildCrushingChartConfig,
  buildCrushingChartSeries,
  buildIndicatorBarChartConfig,
  buildScreeningChartConfigs,
  buildScreeningChartSeries,
  calcScreeningGamma,
} from './processEffectReportCharts.js'

const props = defineProps({
  taskId: { type: Number, default: 0 },
  isCreate: { type: Boolean, default: false },
  readonly: { type: Boolean, default: true },
  /** 打开时定位到的步骤 key，如 report */
  initialStepKey: { type: String, default: '' },
  /** 仅展示评价报告，隐藏向导步骤与导航 */
  reportOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'success'])

const loading = ref(false)
const saving = ref(false)
const active = ref(0)
const detail = ref(null)
const basicFormRef = ref()

const taskRules = {
  taskName: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  taskType: [{ required: true, message: '请选择任务类型', trigger: 'change' }],
  processScope: [{ required: true, message: '请选择评价范围', trigger: 'change' }],
  periodStart: [{ required: true, message: '请选择周期开始日期', trigger: 'change' }],
  periodEnd: [{ required: true, message: '请选择周期结束日期', trigger: 'change' }],
}

function createEmptyTask() {
  const today = moment().format('YYYY-MM-DD')
  return {
    taskNo: '',
    taskName: `${today} 破碎筛分工艺效果评价`,
    taskType: '批量评价',
    processScope: '破碎+筛分',
    periodStart: today,
    periodEnd: today,
    remark: '',
  }
}

const draftTask = ref(createEmptyTask())

const ALL_STEP_DEFS = [
  { key: 'task', title: '建立评价任务', desc: '确定任务编号、名称、评价范围与周期',  tagLabel: '人工录入', tagType: 'warning' },
  { key: 'crushing', title: '录入破碎主数据', desc: '按设备、班次录入破碎粒度与运行参数',  tagLabel: '人工录入', tagType: 'warning' },
  { key: 'crushSize', title: '录入破碎粒级明细', desc: '入料/排料各粒级质量、产率、灰分',  tagLabel: '人工录入', tagType: 'warning' },
  { key: 'screening', title: '录入筛分主数据', desc: '设计粒度、S25/S50/S75、效率与运行参数',  tagLabel: '人工录入', tagType: 'warning' },
  { key: 'screenSize', title: '录入筛分粒级明细', desc: '入料、筛上、筛下按粒级展开', tagLabel: '人工录入', tagType: 'warning' },
  // { key: 'online', title: '录入在线运行数据', desc: '转速、电流、振幅、频率、喷水压力等', tagLabel: '人工录入', tagType: 'warning' },
  { key: 'result', title: '计算评价结果', desc: '按标准指标生成实际值、比较与结论', tagLabel: '计算结果', tagType: '' },
  { key: 'problem', title: '问题诊断措施', desc: '异常指标、原因、措施与复核', tagLabel: '人工确认', tagType: 'warning' },
  { key: 'report', title: '生成评价报告', desc: '汇总设备、指标、异常与措施', tagLabel: '计算+确认', tagType: 'info' },
]

function includesCrushing(scope) {
  return scope === '破碎' || scope === '破碎+筛分'
}

function includesScreening(scope) {
  return scope === '筛分' || scope === '破碎+筛分'
}

function isStepVisible(stepKey, taskType, processScope) {
  const type = taskType || '批量评价'
  const scope = processScope || '破碎+筛分'

  switch (stepKey) {
    case 'task':
      return true
    case 'crushing':
      return includesCrushing(scope)
    case 'crushSize':
      return includesCrushing(scope) && type === '批量评价'
    case 'screening':
      return includesScreening(scope)
    case 'screenSize':
      return includesScreening(scope) && type === '批量评价'
    // case 'online':
    //   return type !== '专项评价'
    case 'result':
    case 'problem':
    case 'report':
      return true
    default:
      return false
  }
}

function filterByProcessScope(list, scope, stageKey = 'processStage', typeKey = 'sourceEvalType') {
  if (!list?.length) return []
  if (scope === '破碎') {
    return list.filter((row) => {
      const stage = row[stageKey] ?? row.ProcessStage
      const type = row[typeKey] ?? row.SourceEvalType
      return stage === '破碎' || type === '破碎'
    })
  }
  if (scope === '筛分') {
    return list.filter((row) => {
      const stage = row[stageKey] ?? row.ProcessStage
      const type = row[typeKey] ?? row.SourceEvalType
      return stage === '筛分' || type === '筛分' || stage === '脱水'
    })
  }
  return list
}

const task = computed(() => {
  if (props.isCreate) return draftTask.value
  return detail.value?.task ?? detail.value?.Task ?? null
})

const currentTaskType = computed(() => task.value?.taskType || '批量评价')
const currentProcessScope = computed(() => task.value?.processScope || '破碎+筛分')

const steps = computed(() =>
  ALL_STEP_DEFS.filter((item) => isStepVisible(item.key, currentTaskType.value, currentProcessScope.value)),
)

const currentStep = computed(() => steps.value[active.value] ?? steps.value[0] ?? ALL_STEP_DEFS[0])
const currentStepKey = computed(() => currentStep.value?.key ?? 'task')
const showReportPane = computed(() => props.reportOnly || currentStepKey.value === 'report')

const canFreeNavigate = computed(() => props.readonly)
const maxReachedStep = ref(0)

const progressPercent = computed(() => {
  if (!steps.value.length) return 0
  return Math.round(((active.value + 1) / steps.value.length) * 100)
})

const taskTypeLabel = computed(() => currentTaskType.value || '—')
const processScopeLabel = computed(() => currentProcessScope.value || '—')

const crushingTableRows = ref([])
let localCrushingEvalSeq = 0

const crushingDialogVisible = ref(false)
const crushingDialogSaving = ref(false)
const crushingDialogEditIndex = ref(-1)
const crushingDialogFormRef = ref()
const crushingDialogForm = ref({})
const crushingDialogWidth = 'calc(860 * 100vw / var(--design-w))'
const crushingDialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'

const crushingDialogRules = {
  sampleNo: [{ required: true, message: '请输入试验编号', trigger: 'blur' }],
  evalDate: [{ required: true, message: '请选择评价日期', trigger: 'change' }],
  deviceId: [{ required: true, message: '请选择设备', trigger: 'change' }],
}

const equipmentOptions = ref([])
const equipmentLoading = ref(false)

function parseEquipmentListPayload(data) {
  if (data == null || data === '') return []
  let obj = data
  if (typeof data === 'string') {
    try {
      obj = JSON.parse(data)
    } catch {
      return []
    }
  }
  if (Array.isArray(obj)) return obj
  const list = obj?.data ?? obj?.Data
  return Array.isArray(list) ? list : []
}

function toEquipmentOption(row) {
  const id = row?.Id ?? row?.id
  const name = String(row?.Name ?? row?.name ?? '').trim()
  const code = String(row?.Code ?? row?.code ?? '').trim()
  const label = code ? `${name} (${code})` : name
  return {
    value: id != null && id !== '' ? Number(id) : id,
    label,
    name,
    code,
  }
}

async function loadEquipmentOptions() {
  equipmentLoading.value = true
  try {
    const res = await GetEquipmentList({
      PageIndex: 1,
      PageSize: 5000,
      name: '',
      principalUser: '',
    })
    if (res.code !== 200) {
      ElMessage.error(res.msg || '获取设备列表失败')
      equipmentOptions.value = []
      return
    }
    equipmentOptions.value = parseEquipmentListPayload(res.data)
      .map(toEquipmentOption)
      .filter((item) => item.value != null && item.name)
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    syncCrushingRowDeviceIds()
    syncScreeningRowDeviceIds()
  } catch {
    ElMessage.error('获取设备列表失败')
    equipmentOptions.value = []
  } finally {
    equipmentLoading.value = false
  }
}

function resolveCrushingRowDeviceId(row) {
  if (row.deviceId) return row.deviceId
  const code = String(row.deviceCode ?? '').trim()
  if (!code) return null
  const match = equipmentOptions.value.find((item) => item.code === code)
  return match?.value ?? null
}

function syncCrushingRowDeviceIds() {
  crushingTableRows.value.forEach((row) => {
    row.deviceId = resolveCrushingRowDeviceId(row)
  })
}

function onCrushingEquipmentChange(row, id) {
  const option = equipmentOptions.value.find((item) => item.value === id)
  if (!option) {
    row.deviceId = null
    row.deviceCode = ''
    return
  }
  row.deviceId = option.value
  row.deviceCode = option.code
}

function pickCrushingField(row, camel, pascal) {
  const val = row[camel] ?? row[pascal]
  return val == null || val === '' ? '' : val
}

function pickCrushingDateTime(row, camel, pascal) {
  const val = row[camel] ?? row[pascal]
  if (!val) return ''
  return moment(val).format('YYYY-MM-DD HH:mm:ss')
}

function nowCrushingDateTime() {
  return moment().format('YYYY-MM-DD HH:mm:ss')
}

const CRUSHING_DATA_CATEGORY = '离线'
const CRUSHING_DATA_SOURCE = '人工填报'

const FEED_UNIFORMITY_OPTIONS = [
  { value: '均匀稳定', desc: '给料连续，粒度和流量波动小' },
  { value: '基本稳定', desc: '偶有小幅波动，不明显影响破碎效果' },
  { value: '间歇波动', desc: '给料时有时无，设备负荷周期性变化' },
  { value: '流量偏大', desc: '给料量偏高，可能导致破碎不充分' },
  { value: '流量偏小', desc: '给料量偏低，设备负荷不足' },
  { value: '粒度偏粗', desc: '入料中大块煤比例偏高' },
  { value: '粒度偏细', desc: '入料细粒煤比例偏高，可能增加过粉碎判断干扰' },
  { value: '粒度波动大', desc: '入料粒度组成变化明显' },
  { value: '含矸偏高', desc: '矸石或硬质物料比例偏高' },
  { value: '堵料/断料', desc: '出现堵料、断料或给料中断' },
  { value: '未观察', desc: '当班未记录或无法判断' },
]
const OPERATION_ADJUSTMENT_OPTIONS = [
  { value: '未调整', desc: '当班无明显操作调整' },
  { value: '调整齿板间隙', desc: '调整破碎间隙，控制排料粒度' },
  { value: '更换/翻转齿板', desc: '齿板磨损后更换或翻转使用' },
  { value: '降低转速', desc: '抑制过粉碎、降低细粒级增量' },
  { value: '提高转速', desc: '提高破碎强度，减少大块残留' },
  { value: '调整给料量', desc: '通过给料机或上游设备调整负荷' },
  { value: '均匀给料', desc: '改善入料稳定性，减少冲击负荷' },
  { value: '清理堵料', desc: '清理破碎腔、溜槽或给料口堵塞' },
  { value: '检查异物/铁器', desc: '排查金属、木块、大矸等异物' },
  { value: '调整反击板/梳齿', desc: '优化破碎腔内部间隙或作用位置' },
  { value: '停机检修', desc: '设备异常或计划检修' },
  { value: '其他', desc: '特殊调整，需在备注中说明' },
]

function applyFixedCrushingMeta(row) {
  row.dataCategory = CRUSHING_DATA_CATEGORY
  row.dataSource = CRUSHING_DATA_SOURCE
  return row
}

const CRUSHING_NUMERIC_FIELDS = [
  'requiredCrushSizeD',
  'fineSizeUpperF',
  'feedGtDPct',
  'feedLtDPct',
  'feedLtFPct',
  'dischargeGtDPct',
  'dischargeLtDPct',
  'dischargeLtFPct',
  'throughputTph',
  'crusherSpeedRpm',
  'crusherCurrentA',
  'toothPlateGapMm',
  'toothPlateWearMm',
]

function mapCrushingEvalRow(row) {
  const evalDateRaw = row.evalDate ?? row.EvalDate
  const mapped = {
    id: row.id ?? row.Id ?? null,
    sampleNo: pickCrushingField(row, 'sampleNo', 'SampleNo'),
    evalDate: evalDateRaw ? moment(evalDateRaw).format('YYYY-MM-DD') : '',
    shiftName: pickCrushingField(row, 'shiftName', 'ShiftName'),
    deviceId: row.deviceId ?? row.DeviceId ?? null,
    deviceCode: pickCrushingField(row, 'deviceCode', 'DeviceCode'),
    dataCategory: CRUSHING_DATA_CATEGORY,
    dataSource: CRUSHING_DATA_SOURCE,
    requiredCrushSizeD: pickCrushingField(row, 'requiredCrushSizeD', 'RequiredCrushSizeD'),
    fineSizeUpperF: pickCrushingField(row, 'fineSizeUpperF', 'FineSizeUpperF'),
    feedGtDPct: pickCrushingField(row, 'feedGtDPct', 'FeedGtDPct'),
    feedLtDPct: pickCrushingField(row, 'feedLtDPct', 'FeedLtDPct'),
    feedLtFPct: pickCrushingField(row, 'feedLtFPct', 'FeedLtFPct'),
    dischargeGtDPct: pickCrushingField(row, 'dischargeGtDPct', 'DischargeGtDPct'),
    dischargeLtDPct: pickCrushingField(row, 'dischargeLtDPct', 'DischargeLtDPct'),
    dischargeLtFPct: pickCrushingField(row, 'dischargeLtFPct', 'DischargeLtFPct'),
    throughputTph: pickCrushingField(row, 'throughputTph', 'ThroughputTph'),
    crusherSpeedRpm: pickCrushingField(row, 'crusherSpeedRpm', 'CrusherSpeedRpm'),
    crusherCurrentA: pickCrushingField(row, 'crusherCurrentA', 'CrusherCurrentA'),
    toothPlateGapMm: pickCrushingField(row, 'toothPlateGapMm', 'ToothPlateGapMm'),
    toothPlateWearMm: pickCrushingField(row, 'toothPlateWearMm', 'ToothPlateWearMm'),
    feedUniformity: pickCrushingField(row, 'feedUniformity', 'FeedUniformity'),
    operationAdjustment: pickCrushingField(row, 'operationAdjustment', 'OperationAdjustment'),
    filler: pickCrushingField(row, 'filler', 'Filler'),
    remark: pickCrushingField(row, 'remark', 'Remark'),
    createdAt: pickCrushingDateTime(row, 'createdAt', 'CreatedAt'),
    updatedAt: pickCrushingDateTime(row, 'updatedAt', 'UpdatedAt'),
  }
  mapped.deviceId = resolveCrushingRowDeviceId(mapped)
  return mapped
}

function createEmptyCrushingEvalRow() {
  localCrushingEvalSeq -= 1
  // return applyFixedCrushingMeta({
  //   id: localCrushingEvalSeq,
  //   sampleNo: '',
  //   evalDate: moment().format('YYYY-MM-DD'),
  //   shiftName: '',
  //   deviceId: null,
  //   deviceCode: '',
  //   requiredCrushSizeD: '',
  //   fineSizeUpperF: '',
  //   feedGtDPct: '',
  //   feedLtDPct: '',
  //   feedLtFPct: '',
  //   dischargeGtDPct: '',
  //   dischargeLtDPct: '',
  //   dischargeLtFPct: '',
  //   throughputTph: '',
  //   crusherSpeedRpm: '',
  //   crusherCurrentA: '',
  //   toothPlateGapMm: '',
  //   toothPlateWearMm: '',
  //   feedUniformity: '',
  //   operationAdjustment: '',
  //   filler: '',
  //   remark: '',
  //   createdAt: '',
  //   updatedAt: '',
  // })
    return applyFixedCrushingMeta({
    id: localCrushingEvalSeq,
    sampleNo: 'PS-001',
    evalDate: moment().format('YYYY-MM-DD'),
    shiftName: '早班',
    deviceId: null,
    deviceCode: '',
    requiredCrushSizeD: '50',
    fineSizeUpperF: '13',
    feedGtDPct: '32',
    feedLtDPct: '68',
    feedLtFPct: '18',
    dischargeGtDPct: '7',
    dischargeLtDPct: '93',
    dischargeLtFPct: '38',
    throughputTph: '820',
    crusherSpeedRpm: '1200',
    crusherCurrentA: '165',
    toothPlateGapMm: '32',
    toothPlateWearMm: '5.2',
    feedUniformity: '',
    operationAdjustment: '',
    filler: '张工',
    remark: '',
    createdAt: '',
    updatedAt: '',
  })
}

function initCrushingTableRows() {
  const fromDetail = detail.value?.crushingEvals ?? detail.value?.CrushingEvals ?? []
  crushingTableRows.value = fromDetail.map((row) => mapCrushingEvalRow(row))
}

function openCrushingDialog(row = null, index = -1) {
  crushingDialogEditIndex.value = index
  crushingDialogForm.value = row ? mapCrushingEvalRow(row) : createEmptyCrushingEvalRow()
  crushingDialogVisible.value = true
}

function resetCrushingDialog() {
  crushingDialogEditIndex.value = -1
  crushingDialogForm.value = createEmptyCrushingEvalRow()
  crushingDialogFormRef.value?.clearValidate?.()
}

async function saveCrushingDialog() {
  const formRef = crushingDialogFormRef.value
  if (!formRef) return
  const valid = await formRef.validate().catch(() => false)
  if (!valid) return

  crushingDialogSaving.value = true
  try {
    const now = nowCrushingDateTime()
    const rowData = applyFixedCrushingMeta({
      ...mapCrushingEvalRow(crushingDialogForm.value),
      createdAt: crushingDialogEditIndex.value >= 0
        ? (crushingDialogForm.value.createdAt || now)
        : now,
      updatedAt: now,
    })

    if (crushingDialogEditIndex.value >= 0) {
      crushingTableRows.value[crushingDialogEditIndex.value] = rowData
    } else {
      crushingTableRows.value.push(rowData)
    }
    crushingDialogVisible.value = false
  } finally {
    crushingDialogSaving.value = false
  }
}

function removeCrushingEvalRow(index) {
  crushingTableRows.value.splice(index, 1)
}

async function confirmRemoveCrushingEvalRow(row, index) {
  const label = row?.sampleNo || `记录 ${index + 1}`
  try {
    await ElMessageBox.confirm(
      `确定删除试验编号「${label}」的破碎评价记录吗？删除后不可恢复。`,
      '删除确认',
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
      },
    )
    removeCrushingEvalRow(index)
  } catch {
    // 用户取消
  }
}

function normalizeCrushingEvalRow(row) {
  const { deviceId, ...rest } = row
  const normalized = {
    ...rest,
    sampleNo: String(row.sampleNo ?? '').trim(),
    deviceCode: String(row.deviceCode ?? '').trim(),
    dataCategory: CRUSHING_DATA_CATEGORY,
    dataSource: CRUSHING_DATA_SOURCE,
    feedUniformity: String(row.feedUniformity ?? '').trim(),
    operationAdjustment: String(row.operationAdjustment ?? '').trim(),
    filler: String(row.filler ?? '').trim(),
    remark: String(row.remark ?? '').trim(),
    createdAt: row.createdAt || null,
    updatedAt: row.updatedAt || null,
  }
  CRUSHING_NUMERIC_FIELDS.forEach((key) => {
    normalized[key] = row[key] === '' || row[key] == null ? null : Number(row[key])
  })
  return normalized
}

function getFilledCrushingEvalRows() {
  return crushingTableRows.value
    .filter((row) => String(row.sampleNo ?? '').trim() && String(row.deviceCode ?? '').trim())
    .map(normalizeCrushingEvalRow)
}

function resetCrushingTableRows() {
  crushingTableRows.value = []
  localCrushingEvalSeq = 0
}

const CRUSHING_SIZE_MATERIAL_TYPES = ['入料', '排料']

const crushingSizeTableRows = ref([])
let localCrushingSizeSeq = 0

const crushingSizeDialogVisible = ref(false)
const crushingSizeDialogSaving = ref(false)
const crushingSizeDialogSampleNo = ref('')
const crushingSizeDialogRows = ref([])
const crushingSizeDialogWidth = 'calc(920 * 100vw / var(--design-w))'
const crushingSizeDialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'

function formatFractionMm(val) {
  const n = toCrushingNum(val)
  if (n == null) return null
  return Number(n.toFixed(2))
}

function deriveFineLowerBoundMm(fNum) {
  if (fNum >= 6) return Math.floor(fNum / 2)
  return formatFractionMm(fNum / 2)
}

function deriveCrushingSizeBreakpoints(f, d) {
  const fNum = formatFractionMm(f)
  const dNum = formatFractionMm(d)
  if (fNum == null || dNum == null || dNum <= 0) return null

  const fineMid = deriveFineLowerBoundMm(fNum)
  const coarseMid = formatFractionMm(dNum / 2)
  if (fineMid == null || coarseMid == null) return null
  if (fineMid >= fNum || coarseMid <= fNum || coarseMid >= dNum) return null

  return { fineMid, fNum, coarseMid, dNum }
}

function buildCrushingSizeFractionDefs(f, d) {
  const bp = deriveCrushingSizeBreakpoints(f, d)
  if (!bp) return []

  const { fineMid, fNum, coarseMid, dNum } = bp
  const fmt = (n) => Number(n).toFixed(2)

  return [
    {
      key: 'lt_fine_mid',
      sizeFraction: `<${fmt(fineMid)}`,
      sizeLowerMm: null,
      sizeUpperMm: fineMid,
    },
    {
      key: 'fine_mid_to_f',
      sizeFraction: `${fmt(fineMid)}-${fmt(fNum)}`,
      sizeLowerMm: fineMid,
      sizeUpperMm: fNum,
    },
    {
      key: 'f_to_coarse_mid',
      sizeFraction: `${fmt(fNum)}-${fmt(coarseMid)}`,
      sizeLowerMm: fNum,
      sizeUpperMm: coarseMid,
    },
    {
      key: 'coarse_mid_to_d',
      sizeFraction: `${fmt(coarseMid)}-${fmt(dNum)}`,
      sizeLowerMm: coarseMid,
      sizeUpperMm: dNum,
    },
    {
      key: 'gt_d',
      sizeFraction: `>${fmt(dNum)}`,
      sizeLowerMm: dNum,
      sizeUpperMm: null,
    },
  ]
}

function inferCrushingSizeFractionKey(row) {
  if (row._fractionKey) return row._fractionKey

  const lower = toCrushingNum(row.sizeLowerMm ?? row.SizeLowerMm)
  const upper = toCrushingNum(row.sizeUpperMm ?? row.SizeUpperMm)

  if (lower == null && upper != null) return 'lt_fine_mid'
  if (lower != null && upper == null) return 'gt_d'

  const label = String(row.sizeFraction ?? row.SizeFraction ?? '')
  if (label.startsWith('<')) return 'lt_fine_mid'
  if (label.startsWith('>')) return 'gt_d'

  return ''
}

function compareCrushingSizeRows(a, b) {
  const materialOrder = { 入料: 0, 排料: 1 }
  const fractionOrder = {
    lt_fine_mid: 0,
    fine_mid_to_f: 1,
    f_to_coarse_mid: 2,
    coarse_mid_to_d: 3,
    gt_d: 4,
  }

  const ma = materialOrder[a.materialType] ?? 9
  const mb = materialOrder[b.materialType] ?? 9
  if (ma !== mb) return ma - mb

  const fa = fractionOrder[a._fractionKey ?? inferCrushingSizeFractionKey(a)]
  const fb = fractionOrder[b._fractionKey ?? inferCrushingSizeFractionKey(b)]
  if (fa != null && fb != null && fa !== fb) return fa - fb

  const al = toCrushingNum(a.sizeLowerMm) ?? -1
  const bl = toCrushingNum(b.sizeLowerMm) ?? -1
  if (al !== bl) return al - bl
  const au = toCrushingNum(a.sizeUpperMm) ?? 99999
  const bu = toCrushingNum(b.sizeUpperMm) ?? 99999
  return au - bu
}

function mapCrushingSizeRow(row) {
  const mapped = {
    id: row.id ?? row.Id ?? null,
    crushingEvalId: row.crushingEvalId ?? row.CrushingEvalId ?? null,
    sampleNo: pickCrushingField(row, 'sampleNo', 'SampleNo'),
    materialType: pickCrushingField(row, 'materialType', 'MaterialType'),
    sizeFraction: pickCrushingField(row, 'sizeFraction', 'SizeFraction'),
    sizeLowerMm: pickCrushingField(row, 'sizeLowerMm', 'SizeLowerMm'),
    sizeUpperMm: pickCrushingField(row, 'sizeUpperMm', 'SizeUpperMm'),
    massKg: pickCrushingField(row, 'massKg', 'MassKg'),
    yieldPct: pickCrushingField(row, 'yieldPct', 'YieldPct'),
    ashPct: pickCrushingField(row, 'ashPct', 'AshPct'),
    remark: pickCrushingField(row, 'remark', 'Remark'),
    createdAt: pickCrushingDateTime(row, 'createdAt', 'CreatedAt'),
    _fractionKey: inferCrushingSizeFractionKey(row),
  }
  return mapped
}

function createEmptyCrushingSizeRow() {
  localCrushingSizeSeq -= 1
  return {
    id: localCrushingSizeSeq,
    crushingEvalId: null,
    sampleNo: '',
    materialType: '',
    sizeFraction: '',
    sizeLowerMm: '',
    sizeUpperMm: '',
    massKg: '',
    yieldPct: '',
    ashPct: '',
    remark: '',
    createdAt: '',
    _fractionKey: '',
  }
}

function calcCrushingSizeYieldPct(row, rows) {
  const sampleNo = row.sampleNo ?? row.SampleNo
  const materialType = row.materialType ?? row.MaterialType
  const sameGroup = rows.filter(
    (item) =>
      (item.sampleNo ?? item.SampleNo) === sampleNo &&
      (item.materialType ?? item.MaterialType) === materialType,
  )
  const total = sameGroup.reduce((sum, item) => {
    const mass = toCrushingNum(item.massKg ?? item.MassKg)
    return mass != null ? sum + mass : sum
  }, 0)
  const mass = toCrushingNum(row.massKg ?? row.MassKg)
  if (mass == null || total <= 0) return null
  return Math.round((mass / total) * 10000) / 100
}

function getRowCrushingSizeYieldPct(row, rows) {
  const stored = toCrushingNum(row.yieldPct ?? row.YieldPct)
  if (props.readonly && stored != null) return stored
  return calcCrushingSizeYieldPct(row, rows)
}

function applyCrushingSizeYields(rows) {
  return rows.map((row) => ({
    ...row,
    yieldPct: calcCrushingSizeYieldPct(row, rows) ?? '',
  }))
}

function syncCrushingSizeRowsFromEvals() {
  const evals = getFilledCrushingEvalRows()
  const existing = crushingSizeTableRows.value.map((row) => mapCrushingSizeRow(row))
  const next = []

  for (const evalRow of evals) {
    const sampleNo = String(evalRow.sampleNo ?? '').trim()
    const fractionDefs = buildCrushingSizeFractionDefs(evalRow.fineSizeUpperF, evalRow.requiredCrushSizeD)
    if (!sampleNo || !fractionDefs.length) continue

    for (const materialType of CRUSHING_SIZE_MATERIAL_TYPES) {
      for (const frac of fractionDefs) {
        const match = existing.find(
          (item) =>
            item.sampleNo === sampleNo &&
            item.materialType === materialType &&
            (item._fractionKey === frac.key || item.sizeFraction === frac.sizeFraction),
        )
        const base = match ? mapCrushingSizeRow(match) : createEmptyCrushingSizeRow()
        next.push({
          ...base,
          crushingEvalId: evalRow.id ?? base.crushingEvalId,
          sampleNo,
          materialType,
          sizeFraction: frac.sizeFraction,
          sizeLowerMm: frac.sizeLowerMm ?? '',
          sizeUpperMm: frac.sizeUpperMm ?? '',
          _fractionKey: frac.key,
        })
      }
    }
  }

  crushingSizeTableRows.value = applyCrushingSizeYields(next)
}

function initCrushingSizeTableRows() {
  const fromDetail = detail.value?.crushingSizeDetails ?? detail.value?.CrushingSizeDetails ?? []
  crushingSizeTableRows.value = fromDetail.map((row) => mapCrushingSizeRow(row))
  syncCrushingSizeRowsFromEvals()
}

function resetCrushingSizeTableRows() {
  crushingSizeTableRows.value = []
  localCrushingSizeSeq = 0
}

const crushingSizeDialogEval = computed(() => {
  const sampleNo = crushingSizeDialogSampleNo.value
  if (!sampleNo) return null
  return crushingTableData.value.find((row) => String(row.sampleNo ?? '').trim() === sampleNo) ?? null
})

function openCrushingSizeDialog(sampleNo) {
  crushingSizeDialogSampleNo.value = sampleNo
  const rows = crushingSizeTableRows.value
    .filter((row) => row.sampleNo === sampleNo)
    .map((row) => ({ ...mapCrushingSizeRow(row) }))
  crushingSizeDialogRows.value = applyCrushingSizeYields(rows)
  crushingSizeDialogVisible.value = true
}

function resetCrushingSizeDialog() {
  crushingSizeDialogSampleNo.value = ''
  crushingSizeDialogRows.value = []
}

function recalcCrushingSizeDialogYields() {
  crushingSizeDialogRows.value = applyCrushingSizeYields(crushingSizeDialogRows.value)
}

async function saveCrushingSizeDialog() {
  const sampleNo = crushingSizeDialogSampleNo.value
  if (!sampleNo) return

  crushingSizeDialogSaving.value = true
  try {
    const now = nowCrushingDateTime()
    const updatedRows = applyCrushingSizeYields(crushingSizeDialogRows.value).map((row) => ({
      ...row,
      createdAt: row.createdAt || now,
    }))
    const others = crushingSizeTableRows.value.filter((row) => row.sampleNo !== sampleNo)
    crushingSizeTableRows.value = applyCrushingSizeYields([...others, ...updatedRows])
    crushingSizeDialogVisible.value = false
  } finally {
    crushingSizeDialogSaving.value = false
  }
}

function normalizeCrushingSizeRow(row) {
  return {
    id: row.id > 0 ? row.id : null,
    crushingEvalId: row.crushingEvalId ?? null,
    sampleNo: String(row.sampleNo ?? '').trim(),
    materialType: String(row.materialType ?? '').trim(),
    sizeFraction: String(row.sizeFraction ?? '').trim(),
    sizeLowerMm: row.sizeLowerMm === '' || row.sizeLowerMm == null ? null : Number(row.sizeLowerMm),
    sizeUpperMm: row.sizeUpperMm === '' || row.sizeUpperMm == null ? null : Number(row.sizeUpperMm),
    massKg: row.massKg === '' || row.massKg == null ? null : Number(row.massKg),
    yieldPct: row.yieldPct === '' || row.yieldPct == null ? null : Number(row.yieldPct),
    ashPct: row.ashPct === '' || row.ashPct == null ? null : Number(row.ashPct),
    remark: String(row.remark ?? '').trim(),
    createdAt: row.createdAt || null,
  }
}

function getFilledCrushingSizeRows() {
  return crushingSizeTableRows.value
    .filter((row) => String(row.sampleNo ?? '').trim() && String(row.materialType ?? '').trim())
    .map(normalizeCrushingSizeRow)
}

function hasFilledCrushingSizeDetails() {
  const evals = crushingEvals.value
  if (!evals.length) return false
  const rows = crushingSizeDetails.value
  if (!rows.length) return false

  return evals.every((ev) => {
    const sampleNo = String(ev.sampleNo ?? ev.SampleNo ?? '').trim()
    const d = ev.requiredCrushSizeD ?? ev.RequiredCrushSizeD
    const f = ev.fineSizeUpperF ?? ev.FineSizeUpperF
    if (!buildCrushingSizeFractionDefs(f, d).length) return false

    const sampleRows = rows.filter((row) => (row.sampleNo ?? row.SampleNo) === sampleNo)
    if (sampleRows.length < CRUSHING_SIZE_MATERIAL_TYPES.length * 5) return false

    return CRUSHING_SIZE_MATERIAL_TYPES.every((materialType) => {
      const groupRows = sampleRows.filter((row) => (row.materialType ?? row.MaterialType) === materialType)
      return groupRows.some((row) => toCrushingNum(row.massKg ?? row.MassKg) != null)
    })
  })
}

// —— 筛分主数据 ——
const SCREENING_DATA_CATEGORY = '离线+在线'
const SCREENING_DATA_SOURCE = '人工填报'
const SCREENING_DEVICE_TYPE_OPTIONS = ['分级筛', '脱介筛', '高频筛', '脱水筛', '弛张筛', '滚轴筛']
const SCREENING_EFFICIENCY_TARGET = 80

const screeningTableRows = ref([])
let localScreeningEvalSeq = 0

const screeningDialogVisible = ref(false)
const screeningDialogSaving = ref(false)
const screeningDialogEditIndex = ref(-1)
const screeningDialogFormRef = ref()
const screeningDialogForm = ref({})
const screeningDialogWidth = 'calc(920 * 100vw / var(--design-w))'
const screeningDialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'

const screeningDialogRules = {
  sampleNo: [{ required: true, message: '请输入试验编号', trigger: 'blur' }],
  evalDate: [{ required: true, message: '请选择评价日期', trigger: 'change' }],
  deviceType: [{ required: true, message: '请选择设备类型', trigger: 'change' }],
  deviceId: [{ required: true, message: '请选择设备', trigger: 'change' }],
}

const SCREENING_NUMERIC_FIELDS = [
  'designCutSizeMm',
  's25Mm',
  's50Mm',
  's75Mm',
  'screeningEfficiencyPct',
  'oversizeRatePct',
  'undersizeRatePct',
  'coarseMisplacementPct',
  'fineMisplacementPct',
  'totalMisplacementPct',
  'throughputTph',
  'amplitudeMm',
  'frequencyHz',
  'sprayPressureMpa',
  'screenSurfacePressureMpa',
  'productMoisturePct',
  'screenPlateWearMm',
]

function applyFixedScreeningMeta(row) {
  row.dataCategory = SCREENING_DATA_CATEGORY
  row.dataSource = SCREENING_DATA_SOURCE
  return row
}

function mapScreeningEvalRow(row) {
  const evalDateRaw = row.evalDate ?? row.EvalDate
  const mapped = {
    id: row.id ?? row.Id ?? null,
    sampleNo: pickCrushingField(row, 'sampleNo', 'SampleNo'),
    evalDate: evalDateRaw ? moment(evalDateRaw).format('YYYY-MM-DD') : '',
    shiftName: pickCrushingField(row, 'shiftName', 'ShiftName'),
    deviceId: row.deviceId ?? row.DeviceId ?? null,
    deviceType: pickCrushingField(row, 'deviceType', 'DeviceType'),
    deviceName: pickCrushingField(row, 'deviceName', 'DeviceName'),
    deviceCode: pickCrushingField(row, 'deviceCode', 'DeviceCode'),
    dataCategory: SCREENING_DATA_CATEGORY,
    dataSource: SCREENING_DATA_SOURCE,
    designCutSizeMm: pickCrushingField(row, 'designCutSizeMm', 'DesignCutSizeMm'),
    s25Mm: pickCrushingField(row, 's25Mm', 'S25Mm'),
    s50Mm: pickCrushingField(row, 's50Mm', 'S50Mm'),
    s75Mm: pickCrushingField(row, 's75Mm', 'S75Mm'),
    screeningEfficiencyPct: pickCrushingField(row, 'screeningEfficiencyPct', 'ScreeningEfficiencyPct'),
    oversizeRatePct: pickCrushingField(row, 'oversizeRatePct', 'OversizeRatePct'),
    undersizeRatePct: pickCrushingField(row, 'undersizeRatePct', 'UndersizeRatePct'),
    coarseMisplacementPct: pickCrushingField(row, 'coarseMisplacementPct', 'CoarseMisplacementPct'),
    fineMisplacementPct: pickCrushingField(row, 'fineMisplacementPct', 'FineMisplacementPct'),
    totalMisplacementPct: pickCrushingField(row, 'totalMisplacementPct', 'TotalMisplacementPct'),
    throughputTph: pickCrushingField(row, 'throughputTph', 'ThroughputTph'),
    amplitudeMm: pickCrushingField(row, 'amplitudeMm', 'AmplitudeMm'),
    frequencyHz: pickCrushingField(row, 'frequencyHz', 'FrequencyHz'),
    sprayPressureMpa: pickCrushingField(row, 'sprayPressureMpa', 'SprayPressureMpa'),
    screenSurfacePressureMpa: pickCrushingField(row, 'screenSurfacePressureMpa', 'ScreenSurfacePressureMpa'),
    productMoisturePct: pickCrushingField(row, 'productMoisturePct', 'ProductMoisturePct'),
    screenPlateWearMm: pickCrushingField(row, 'screenPlateWearMm', 'ScreenPlateWearMm'),
    filler: pickCrushingField(row, 'filler', 'Filler'),
    remark: pickCrushingField(row, 'remark', 'Remark'),
    createdAt: pickCrushingDateTime(row, 'createdAt', 'CreatedAt'),
    updatedAt: pickCrushingDateTime(row, 'updatedAt', 'UpdatedAt'),
  }
  mapped.deviceId = resolveScreeningRowDeviceId(mapped)
  return mapped
}

function createEmptyScreeningEvalRow() {
  localScreeningEvalSeq -= 1
  return applyFixedScreeningMeta({
    id: localScreeningEvalSeq,
    sampleNo: '',
    evalDate: moment().format('YYYY-MM-DD'),
    shiftName: '',
    deviceId: null,
    deviceType: '',
    deviceName: '',
    deviceCode: '',
    designCutSizeMm: '',
    s25Mm: '',
    s50Mm: '',
    s75Mm: '',
    screeningEfficiencyPct: '',
    oversizeRatePct: '',
    undersizeRatePct: '',
    coarseMisplacementPct: '',
    fineMisplacementPct: '',
    totalMisplacementPct: '',
    throughputTph: '',
    amplitudeMm: '',
    frequencyHz: '',
    sprayPressureMpa: '',
    screenSurfacePressureMpa: '',
    productMoisturePct: '',
    screenPlateWearMm: '',
    filler: '',
    remark: '',
    createdAt: '',
    updatedAt: '',
  })
}

function resolveScreeningRowDeviceId(row) {
  if (row.deviceId) return row.deviceId
  const code = String(row.deviceCode ?? '').trim()
  if (!code) return null
  const match = equipmentOptions.value.find((item) => item.code === code)
  return match?.value ?? null
}

function syncScreeningRowDeviceIds() {
  screeningTableRows.value.forEach((row) => {
    row.deviceId = resolveScreeningRowDeviceId(row)
  })
}

function onScreeningEquipmentChange(row, id) {
  const option = equipmentOptions.value.find((item) => String(item.value) === String(id))
  if (!option) {
    row.deviceId = null
    row.deviceCode = ''
    row.deviceName = ''
    return
  }
  row.deviceId = option.value
  row.deviceCode = option.code
  if (!String(row.deviceName ?? '').trim()) {
    row.deviceName = option.name
  }
}

function initScreeningTableRows() {
  const fromDetail = detail.value?.screeningEvals ?? detail.value?.ScreeningEvals ?? []
  screeningTableRows.value = fromDetail.map((row) => mapScreeningEvalRow(row))
}

function resetScreeningTableRows() {
  screeningTableRows.value = []
  localScreeningEvalSeq = 0
}

function openScreeningDialog(row = null, index = -1) {
  screeningDialogEditIndex.value =
    index >= 0 ? index : row ? findScreeningEvalRowIndex(row) : -1
  screeningDialogForm.value = row ? mapScreeningEvalRow(row) : createEmptyScreeningEvalRow()
  screeningDialogVisible.value = true
  nextTick(() => screeningDialogFormRef.value?.clearValidate?.())
}

function isSameScreeningEvalRow(a, b) {
  if (!a || !b) return false
  const aId = a.id ?? a.Id
  const bId = b.id ?? b.Id
  if (aId != null && bId != null && aId === bId) return true
  const aSample = String(a.sampleNo ?? a.SampleNo ?? '').trim()
  const bSample = String(b.sampleNo ?? b.SampleNo ?? '').trim()
  return Boolean(aSample && aSample === bSample)
}

function findScreeningEvalRowIndex(row) {
  if (!row) return -1
  const targetId = row.id ?? row.Id
  const targetSample = String(row.sampleNo ?? row.SampleNo ?? '').trim()
  if (targetId != null && targetId !== '') {
    const byId = screeningTableRows.value.findIndex((item) => (item.id ?? item.Id) === targetId)
    if (byId >= 0) return byId
  }
  if (targetSample) {
    return screeningTableRows.value.findIndex(
      (item) => String(item.sampleNo ?? item.SampleNo ?? '').trim() === targetSample,
    )
  }
  return -1
}

function purgeScreeningEvalRelatedData(row) {
  const sampleNo = String(row?.sampleNo ?? row?.SampleNo ?? '').trim()
  const evalId = row?.id ?? row?.Id
  if (sampleNo) {
    screeningSizeTableRows.value = screeningSizeTableRows.value.filter(
      (item) => String(item.sampleNo ?? item.SampleNo ?? '').trim() !== sampleNo,
    )
  }
  if (sampleNo || evalId != null) {
    problemTableRows.value = problemTableRows.value.filter((item) => {
      const pSample = String(item.sampleNo ?? item.SampleNo ?? '').trim()
      const pEvalId = item.sourceEvalId ?? item.SourceEvalId
      const isScreeningSource =
        item.sourceEvalType === '筛分' ||
        item.SourceEvalType === '筛分' ||
        item.processStage === '筛分' ||
        item.processStage === '脱水'
      if (sampleNo && pSample === sampleNo && isScreeningSource) return false
      if (evalId != null && pEvalId === evalId) return false
      return true
    })
  }
  if (sampleNo && screeningSizeDialogSampleNo.value === sampleNo) {
    screeningSizeDialogVisible.value = false
    resetScreeningSizeDialog()
  }
}

function removeScreeningEvalRow(row) {
  const index = findScreeningEvalRowIndex(row)
  if (index < 0) return false

  const removed = screeningTableRows.value[index]
  screeningTableRows.value.splice(index, 1)
  purgeScreeningEvalRelatedData(removed)

  if (screeningDialogVisible.value) {
    const editingRow = screeningDialogForm.value
    if (isSameScreeningEvalRow(editingRow, removed)) {
      screeningDialogVisible.value = false
      resetScreeningDialog()
    } else if (screeningDialogEditIndex.value > index) {
      screeningDialogEditIndex.value -= 1
    }
  }
  return true
}

async function confirmRemoveScreeningEvalRow(row) {
  const index = findScreeningEvalRowIndex(row)
  if (index < 0) {
    ElMessage.warning('未找到要删除的记录')
    return
  }
  const label = row?.sampleNo || `记录 ${index + 1}`
  try {
    await ElMessageBox.confirm(
      `确定删除试验编号「${label}」的筛分评价记录吗？删除后不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
    if (!removeScreeningEvalRow(row)) {
      ElMessage.warning('删除失败，请重试')
      return
    }
    syncScreeningSizeRowsFromEvals()
    ElMessage.success('已删除筛分评价记录')
  } catch {
    // 用户取消
  }
}

function resetScreeningDialog() {
  screeningDialogEditIndex.value = -1
  screeningDialogForm.value = createEmptyScreeningEvalRow()
  screeningDialogFormRef.value?.clearValidate?.()
}

async function saveScreeningDialog() {
  const formRef = screeningDialogFormRef.value
  if (!formRef) return
  const valid = await formRef.validate().catch(() => false)
  if (!valid) return

  screeningDialogSaving.value = true
  try {
    const now = nowCrushingDateTime()
    const rowData = applyFixedScreeningMeta({
      ...mapScreeningEvalRow(ensureScreeningRowDeviceFields(screeningDialogForm.value)),
      createdAt: screeningDialogEditIndex.value >= 0
        ? (screeningDialogForm.value.createdAt || now)
        : now,
      updatedAt: now,
    })

    if (!String(rowData.deviceCode ?? '').trim() && rowData.deviceId != null) {
      ensureScreeningRowDeviceFields(rowData)
    }

    if (screeningPerfUsesSizeDetail.value) {
      const designCut = toCrushingNum(rowData.designCutSizeMm)
      if (designCut == null || designCut <= 0) {
        ElMessage.warning('请填写设计分级粒度 d，以便生成筛分粒级明细')
        return
      }
    }

    const duplicateIndex = findScreeningEvalRowIndexBySampleNo(
      rowData.sampleNo,
      screeningDialogEditIndex.value >= 0 ? rowData.id : null,
    )
    if (duplicateIndex >= 0) {
      if (screeningDialogEditIndex.value < 0 || duplicateIndex !== findScreeningEvalRowIndex(screeningDialogForm.value)) {
        ElMessage.warning(`试验编号「${rowData.sampleNo}」已存在，请更换`)
        return
      }
    }

    const previousRow =
      screeningDialogEditIndex.value >= 0
        ? screeningTableRows.value[findScreeningEvalRowIndex(screeningDialogForm.value)]
        : null
    purgeScreeningSizeRowsIfDesignCutChanged(previousRow, rowData)

    if (screeningDialogEditIndex.value >= 0) {
      const saveIndex = findScreeningEvalRowIndex(screeningDialogForm.value)
      if (saveIndex >= 0) {
        screeningTableRows.value[saveIndex] = rowData
      } else {
        screeningTableRows.value[screeningDialogEditIndex.value] = rowData
      }
    } else {
      screeningTableRows.value.push(rowData)
    }
    const isEdit = screeningDialogEditIndex.value >= 0
    screeningDialogVisible.value = false
    ElMessage.success(isEdit ? '已更新筛分评价记录' : '已添加筛分评价记录')
  } finally {
    screeningDialogSaving.value = false
  }
}

function normalizeScreeningEvalRow(row) {
  const { deviceId, ...rest } = row
  const normalized = {
    ...rest,
    sampleNo: String(row.sampleNo ?? '').trim(),
    deviceType: String(row.deviceType ?? '').trim(),
    deviceName: String(row.deviceName ?? '').trim(),
    deviceCode: String(row.deviceCode ?? '').trim(),
    dataCategory: SCREENING_DATA_CATEGORY,
    dataSource: SCREENING_DATA_SOURCE,
    filler: String(row.filler ?? '').trim(),
    remark: String(row.remark ?? '').trim(),
    createdAt: row.createdAt || null,
    updatedAt: row.updatedAt || null,
  }
  SCREENING_NUMERIC_FIELDS.forEach((key) => {
    normalized[key] = row[key] === '' || row[key] == null ? null : Number(row[key])
  })
  return normalized
}

function getFilledScreeningEvalRows() {
  return screeningTableRows.value
    .filter((row) => String(row.sampleNo ?? '').trim() && String(row.deviceCode ?? '').trim())
    .map(normalizeScreeningEvalRow)
}

function getScreeningEvalRowsForSizeDetail() {
  return screeningTableRows.value
    .filter((row) => {
      const sampleNo = String(row.sampleNo ?? row.SampleNo ?? '').trim()
      const designCut = toCrushingNum(row.designCutSizeMm ?? row.DesignCutSizeMm)
      return sampleNo && designCut != null && designCut > 0
    })
    .map(normalizeScreeningEvalRow)
}

function findScreeningEvalRowIndexBySampleNo(sampleNo, excludeRowId = null) {
  const targetSample = String(sampleNo ?? '').trim()
  if (!targetSample) return -1
  return screeningTableRows.value.findIndex((item) => {
    if (String(item.sampleNo ?? item.SampleNo ?? '').trim() !== targetSample) return false
    const itemId = item.id ?? item.Id
    if (excludeRowId != null && itemId === excludeRowId) return false
    return true
  })
}

function ensureScreeningRowDeviceFields(row) {
  const next = { ...row }
  if (next.deviceId != null && next.deviceId !== '' && !String(next.deviceCode ?? '').trim()) {
    onScreeningEquipmentChange(next, next.deviceId)
  }
  return next
}

function purgeScreeningSizeRowsIfDesignCutChanged(previousRow, nextRow) {
  const sampleNo = String(nextRow?.sampleNo ?? nextRow?.SampleNo ?? '').trim()
  if (!sampleNo || !previousRow) return
  const oldDesign = toCrushingNum(previousRow.designCutSizeMm ?? previousRow.DesignCutSizeMm)
  const newDesign = toCrushingNum(nextRow.designCutSizeMm ?? nextRow.DesignCutSizeMm)
  if (oldDesign === newDesign) return
  screeningSizeTableRows.value = screeningSizeTableRows.value.filter(
    (item) => String(item.sampleNo ?? item.SampleNo ?? '').trim() !== sampleNo,
  )
}

function calcScreeningEpmMm(row) {
  const s25 = toCrushingNum(row.s25Mm ?? row.S25Mm)
  const s75 = toCrushingNum(row.s75Mm ?? row.S75Mm)
  if (s25 == null || s75 == null) return null
  return Math.round(((s75 - s25) / 2) * 100) / 100
}

function getRowScreeningEpmMm(row) {
  const sample = row.sampleNo ?? row.SampleNo ?? ''
  const stored = sample ? screeningResultBySample.value[sample]?.epmMm : null
  if (props.readonly && stored != null && Number.isFinite(Number(stored))) {
    return Number(stored)
  }
  return calcScreeningEpmMm(row)
}

function getRowScreeningCalcConclusion(row) {
  const si = getScreeningPerformanceForEvalRow(row).screeningEfficiencyPct
  if (si == null) return '—'
  return si >= SCREENING_EFFICIENCY_TARGET ? 'Si合格' : 'Si需改进'
}

// —— 筛分粒级明细 ——
const SCREENING_SIZE_MATERIAL_TYPES = ['入料', '筛上', '筛下']
const SCREENING_FINE_SIEVES = [0.5, 1, 3, 6]

const screeningSizeTableRows = ref([])
let localScreeningSizeSeq = 0

const screeningSizeDialogVisible = ref(false)
const screeningSizeDialogSaving = ref(false)
const screeningSizeDialogSampleNo = ref('')
const screeningSizeDialogRows = ref([])
const screeningSizeDialogWidth = 'calc(980 * 100vw / var(--design-w))'
const screeningSizeDialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'

function deriveScreeningCoarseBreakpoints(designMm) {
  if (designMm <= 13) return [25, 50]
  if (designMm <= 25) return [50]
  const upper = formatFractionMm(designMm * 2)
  return upper != null ? [upper] : []
}

function buildScreeningSizeFractionDefs(designCutSizeMm) {
  const d = formatFractionMm(designCutSizeMm)
  if (d == null || d <= 0) return []

  const points = []
  for (const p of SCREENING_FINE_SIEVES) {
    if (p < d) points.push(p)
  }
  points.push(d)
  for (const p of deriveScreeningCoarseBreakpoints(d)) {
    if (p > d) points.push(p)
  }

  const sorted = [...new Set(points.map((p) => Number(Number(p).toFixed(2))))].sort((a, b) => a - b)
  const fmt = (n) => Number(n).toFixed(2)
  const defs = []

  defs.push({
    key: `lt_${sorted[0]}`,
    sizeFraction: `<${fmt(sorted[0])}`,
    sizeLowerMm: null,
    sizeUpperMm: sorted[0],
  })

  for (let i = 0; i < sorted.length - 1; i++) {
    defs.push({
      key: `${sorted[i]}_${sorted[i + 1]}`,
      sizeFraction: `${fmt(sorted[i])}-${fmt(sorted[i + 1])}`,
      sizeLowerMm: sorted[i],
      sizeUpperMm: sorted[i + 1],
    })
  }

  const last = sorted[sorted.length - 1]
  defs.push({
    key: `gt_${last}`,
    sizeFraction: `>${fmt(last)}`,
    sizeLowerMm: last,
    sizeUpperMm: null,
  })

  return defs
}

function mapScreeningSizeRow(row) {
  return {
    id: row.id ?? row.Id ?? null,
    screeningEvalId: row.screeningEvalId ?? row.ScreeningEvalId ?? null,
    sampleNo: pickCrushingField(row, 'sampleNo', 'SampleNo'),
    materialType: pickCrushingField(row, 'materialType', 'MaterialType'),
    sizeFraction: pickCrushingField(row, 'sizeFraction', 'SizeFraction'),
    sizeLowerMm: pickCrushingField(row, 'sizeLowerMm', 'SizeLowerMm'),
    sizeUpperMm: pickCrushingField(row, 'sizeUpperMm', 'SizeUpperMm'),
    massKg: pickCrushingField(row, 'massKg', 'MassKg'),
    yieldPct: pickCrushingField(row, 'yieldPct', 'YieldPct'),
    ashPct: pickCrushingField(row, 'ashPct', 'AshPct'),
    distributionRatePct: pickCrushingField(row, 'distributionRatePct', 'DistributionRatePct'),
    remark: pickCrushingField(row, 'remark', 'Remark'),
    createdAt: pickCrushingDateTime(row, 'createdAt', 'CreatedAt'),
    _fractionKey: row._fractionKey ?? '',
  }
}

function createEmptyScreeningSizeRow() {
  localScreeningSizeSeq -= 1
  return {
    id: localScreeningSizeSeq,
    screeningEvalId: null,
    sampleNo: '',
    materialType: '',
    sizeFraction: '',
    sizeLowerMm: '',
    sizeUpperMm: '',
    massKg: '',
    yieldPct: '',
    ashPct: '',
    distributionRatePct: '',
    remark: '',
    createdAt: '',
    _fractionKey: '',
  }
}

function calcScreeningSizeYieldPct(row, rows) {
  const sampleNo = row.sampleNo ?? row.SampleNo
  const materialType = row.materialType ?? row.MaterialType
  const sameGroup = rows.filter(
    (item) =>
      (item.sampleNo ?? item.SampleNo) === sampleNo &&
      (item.materialType ?? item.MaterialType) === materialType,
  )
  const total = sameGroup.reduce((sum, item) => {
    const mass = toCrushingNum(item.massKg ?? item.MassKg)
    return mass != null ? sum + mass : sum
  }, 0)
  const mass = toCrushingNum(row.massKg ?? row.MassKg)
  if (mass == null || total <= 0) return null
  return Math.round((mass / total) * 10000) / 100
}

function calcScreeningSizeDistributionPct(row, rows) {
  const materialType = row.materialType ?? row.MaterialType
  if (materialType === '入料') return null
  const sampleNo = row.sampleNo ?? row.SampleNo
  const fraction = row.sizeFraction ?? row.SizeFraction
  const feed = rows.find(
    (r) =>
      (r.sampleNo ?? r.SampleNo) === sampleNo &&
      (r.materialType ?? r.MaterialType) === '入料' &&
      (r.sizeFraction ?? r.SizeFraction) === fraction,
  )
  const feedMass = toCrushingNum(feed?.massKg ?? feed?.MassKg)
  const mass = toCrushingNum(row.massKg ?? row.MassKg)
  if (feedMass == null || feedMass <= 0 || mass == null) return null
  return Math.round((mass / feedMass) * 10000) / 100
}

function applyScreeningSizeCalcs(rows) {
  return rows.map((row) => ({
    ...row,
    yieldPct: calcScreeningSizeYieldPct(row, rows) ?? '',
    distributionRatePct: calcScreeningSizeDistributionPct(row, rows) ?? '',
  }))
}

const SCREENING_SIZE_EPS = 1e-6

function roundScreeningPct(val) {
  if (val == null || !Number.isFinite(val)) return null
  return Math.round(val * 100) / 100
}

function parseSizeFractionBoundMm(fraction, prefix) {
  const frac = String(fraction ?? '').trim()
  if (!frac.startsWith(prefix)) return null
  return toCrushingNum(frac.replace(/[^\d.]/g, ''))
}

/** 粒级行是否属于「小于分级粒度 d」 */
function isSizeRowBelowDesignCut(row, designCutMm) {
  const d = toCrushingNum(designCutMm)
  if (d == null || d <= 0) return false
  const upper = toCrushingNum(row.sizeUpperMm ?? row.SizeUpperMm)
  if (upper != null && upper <= d + SCREENING_SIZE_EPS) return true
  const frac = row.sizeFraction ?? row.SizeFraction ?? ''
  if (frac.startsWith('<')) {
    const bound = parseSizeFractionBoundMm(frac, '<')
    return bound != null && bound <= d + SCREENING_SIZE_EPS
  }
  return false
}

/** 粒级行是否属于「大于分级粒度 d」 */
function isSizeRowAboveDesignCut(row, designCutMm) {
  const d = toCrushingNum(designCutMm)
  if (d == null || d <= 0) return false
  const lower = toCrushingNum(row.sizeLowerMm ?? row.SizeLowerMm)
  const frac = row.sizeFraction ?? row.SizeFraction ?? ''
  if (frac.startsWith('>')) {
    const bound = parseSizeFractionBoundMm(frac, '>')
    return bound != null && bound >= d - SCREENING_SIZE_EPS
  }
  if (lower != null && lower >= d - SCREENING_SIZE_EPS) return true
  return false
}

function sumScreeningSizeMass(rows) {
  return rows.reduce((sum, row) => {
    const mass = toCrushingNum(row.massKg ?? row.MassKg)
    return mass != null && mass > 0 ? sum + mass : sum
  }, 0)
}

function computeScreeningMassMetrics(sampleNo, designCutSizeMm, sizeRows) {
  const sample = String(sampleNo ?? '').trim()
  const filtered = sizeRows.filter(
    (row) => String(row.sampleNo ?? row.SampleNo ?? '').trim() === sample,
  )
  const feed = filtered.filter((row) => (row.materialType ?? row.MaterialType) === '入料')
  const overs = filtered.filter((row) => (row.materialType ?? row.MaterialType) === '筛上')
  const unders = filtered.filter((row) => (row.materialType ?? row.MaterialType) === '筛下')

  const F = sumScreeningSizeMass(feed)
  const O = sumScreeningSizeMass(overs)
  const U = sumScreeningSizeMass(unders)
  const F_lt_d = sumScreeningSizeMass(feed.filter((row) => isSizeRowBelowDesignCut(row, designCutSizeMm)))
  const O_lt_d = sumScreeningSizeMass(overs.filter((row) => isSizeRowBelowDesignCut(row, designCutSizeMm)))
  const U_lt_d = sumScreeningSizeMass(unders.filter((row) => isSizeRowBelowDesignCut(row, designCutSizeMm)))
  const U_gt_d = sumScreeningSizeMass(unders.filter((row) => isSizeRowAboveDesignCut(row, designCutSizeMm)))

  return { F, O, U, F_lt_d, O_lt_d, U_lt_d, U_gt_d }
}

function computeScreeningPerformanceFromMetrics(metrics) {
  const { F, O, U, F_lt_d, O_lt_d, U_lt_d, U_gt_d } = metrics
  const hasMass = F > 0 && O > 0 && U > 0

  let screeningEfficiencyPct = null
  if (F_lt_d > 0) {
    screeningEfficiencyPct = roundScreeningPct((U_lt_d / F_lt_d) * 100)
  }

  let oversizeRatePct = null
  if (U > 0) {
    oversizeRatePct = roundScreeningPct((U_gt_d / U) * 100)
  }

  let undersizeRatePct = null
  if (O > 0) {
    undersizeRatePct = roundScreeningPct((O_lt_d / O) * 100)
  }

  let coarseMisplacementPct = null
  let fineMisplacementPct = null
  if (F > 0) {
    coarseMisplacementPct = roundScreeningPct((U_gt_d / F) * 100)
    fineMisplacementPct = roundScreeningPct((O_lt_d / F) * 100)
  }

  let totalMisplacementPct = null
  if (coarseMisplacementPct != null || fineMisplacementPct != null) {
    totalMisplacementPct = roundScreeningPct(
      (coarseMisplacementPct ?? 0) + (fineMisplacementPct ?? 0),
    )
  }

  return {
    hasMassBasis: hasMass,
    hasFeedUndersize: F_lt_d > 0,
    hasData: hasMass && F_lt_d > 0,
    metrics: { F, O, U, F_lt_d, O_lt_d, U_lt_d, U_gt_d },
    screeningEfficiencyPct,
    oversizeRatePct,
    undersizeRatePct,
    coarseMisplacementPct,
    fineMisplacementPct,
    totalMisplacementPct,
  }
}

function pickScreeningStoredMetric(row, camel, pascal) {
  return toCrushingNum(row[camel] ?? row[pascal])
}

function mergeScreeningPerformanceWithRow(fromSize, row) {
  const pick = (key, camel, pascal) => {
    const computed = fromSize[key]
    if (computed != null) return computed
    return pickScreeningStoredMetric(row, camel, pascal)
  }
  return {
    ...fromSize,
    fromSizeDetail: fromSize.hasData,
    screeningEfficiencyPct: pick('screeningEfficiencyPct', 'screeningEfficiencyPct', 'ScreeningEfficiencyPct'),
    oversizeRatePct: pick('oversizeRatePct', 'oversizeRatePct', 'OversizeRatePct'),
    undersizeRatePct: pick('undersizeRatePct', 'undersizeRatePct', 'UndersizeRatePct'),
    coarseMisplacementPct: pick('coarseMisplacementPct', 'coarseMisplacementPct', 'CoarseMisplacementPct'),
    fineMisplacementPct: pick('fineMisplacementPct', 'fineMisplacementPct', 'FineMisplacementPct'),
    totalMisplacementPct: pick('totalMisplacementPct', 'totalMisplacementPct', 'TotalMisplacementPct'),
  }
}

function describeScreeningPerfGap(row, sizeRows = null) {
  const sampleNo = String(row.sampleNo ?? row.SampleNo ?? '').trim()
  const designCutSizeMm = toCrushingNum(row.designCutSizeMm ?? row.DesignCutSizeMm)
  const gaps = []

  if (!sampleNo) gaps.push('缺少试验编号')
  if (designCutSizeMm == null || designCutSizeMm <= 0) {
    gaps.push('缺少设计分级粒度 d')
    return gaps
  }

  if (!screeningPerfUsesSizeDetail.value) {
    gaps.push('当前为单设备/专项评价，未展开粒级明细，请在主表直接录入指标')
    return gaps
  }

  const rows = (sizeRows ?? getScreeningSizeRowsSource()).filter(
    (item) => String(item.sampleNo ?? item.SampleNo ?? '').trim() === sampleNo,
  )
  if (!rows.length) {
    gaps.push('请先在「录入筛分粒级明细」步骤录入入料/筛上/筛下各粒级质量(kg)')
    return gaps
  }

  const metrics = computeScreeningMassMetrics(sampleNo, designCutSizeMm, rows)
  const materialChecks = [
    { type: '入料', total: metrics.F, symbol: 'F' },
    { type: '筛上', total: metrics.O, symbol: 'O' },
    { type: '筛下', total: metrics.U, symbol: 'U' },
  ]
  for (const item of materialChecks) {
    if (item.total <= 0) {
      gaps.push(`${item.type}未录入质量(kg)，无法汇总 ${item.symbol}`)
    }
  }

  if (metrics.F > 0 && metrics.F_lt_d <= 0) {
    gaps.push(`入料中无小于 d=${designCutSizeMm} mm 的粒级，无法计算筛分效率 Si`)
  }

  if (!gaps.length && !computeScreeningPerformanceFromMetrics(metrics).hasData) {
    gaps.push('粒级质量不完整，请确认入料/筛上/筛下均已录入')
  }

  return gaps
}

function getScreeningSizeRowsSource() {
  if (props.readonly) {
    return (detail.value?.screeningSizeDetails ?? detail.value?.ScreeningSizeDetails ?? []).map(
      mapScreeningSizeRow,
    )
  }
  return screeningSizeTableRows.value.map(mapScreeningSizeRow)
}

function computeScreeningPerformanceForSample(sampleNo, designCutSizeMm, sizeRows = null) {
  const rows = sizeRows ?? getScreeningSizeRowsSource()
  const metrics = computeScreeningMassMetrics(sampleNo, designCutSizeMm, rows)
  return computeScreeningPerformanceFromMetrics(metrics)
}

function getScreeningPerformanceForEvalRow(row, sizeRows = null) {
  const sampleNo = String(row.sampleNo ?? row.SampleNo ?? '').trim()
  const designCutSizeMm = row.designCutSizeMm ?? row.DesignCutSizeMm
  const fromSize = computeScreeningPerformanceForSample(sampleNo, designCutSizeMm, sizeRows)
  return mergeScreeningPerformanceWithRow(fromSize, row)
}

function getScreeningPerformanceForSample(sampleNo, designCutSizeMm) {
  return getScreeningPerformanceForEvalRow({ sampleNo, designCutSizeMm })
}

function getScreeningPerfField(row, field) {
  return getScreeningPerformanceForEvalRow(row)[field]
}

function formatScreeningCalcKg(val) {
  if (val == null || !Number.isFinite(val)) return '—'
  return `${Number(val).toFixed(2)} kg`
}

function formatScreeningCalcPct(val) {
  if (val == null || !Number.isFinite(val)) return '—'
  return `${Number(val).toFixed(2)}%`
}

function buildScreeningRatioExpr(num, den, resultPct) {
  if (den == null || den <= 0) return null
  return `${formatScreeningCalcKg(num)} / ${formatScreeningCalcKg(den)} × 100% = ${formatScreeningCalcPct(resultPct)}`
}

function buildScreeningPerfCalcDetail(perf, designCutSizeMm) {
  const m = perf?.metrics ?? {}
  const d = toCrushingNum(designCutSizeMm)
  const coarse = perf?.coarseMisplacementPct
  const fine = perf?.fineMisplacementPct
  const total = perf?.totalMisplacementPct

  let totalExpr = null
  if (total != null) {
    totalExpr = `${formatScreeningCalcPct(coarse)} + ${formatScreeningCalcPct(fine)} = ${formatScreeningCalcPct(total)}`
  }

  return {
    show: (m.F ?? 0) > 0 || (m.O ?? 0) > 0 || (m.U ?? 0) > 0,
    dText: d != null ? `${Number(d).toFixed(2)} mm` : '—',
    basisSpans: [
      { sym: 'F', text: `入料总质量 ${formatScreeningCalcKg(m.F)}` },
      { sym: 'O', text: `筛上物总质量 ${formatScreeningCalcKg(m.O)}` },
      { sym: 'U', text: `筛下物总质量 ${formatScreeningCalcKg(m.U)}` },
      { sym: 'F<d', text: `入料中小于 d 的质量 ${formatScreeningCalcKg(m.F_lt_d)}` },
      { sym: 'O<d', text: `筛上物中小于 d 的质量 ${formatScreeningCalcKg(m.O_lt_d)}` },
      { sym: 'U<d', text: `筛下物中小于 d 的质量 ${formatScreeningCalcKg(m.U_lt_d)}` },
      { sym: 'U>d', text: `筛下物中大于 d 的质量 ${formatScreeningCalcKg(m.U_gt_d)}` },
    ],
    formulaSpans: [
      {
        name: '筛分效率 Si',
        formula: 'U<d / F<d × 100%',
        expr: buildScreeningRatioExpr(m.U_lt_d, m.F_lt_d, perf?.screeningEfficiencyPct),
      },
      {
        name: '限上率',
        formula: 'U>d / U × 100%',
        expr: buildScreeningRatioExpr(m.U_gt_d, m.U, perf?.oversizeRatePct),
      },
      {
        name: '限下率',
        formula: 'O<d / O × 100%',
        expr: buildScreeningRatioExpr(m.O_lt_d, m.O, perf?.undersizeRatePct),
      },
      {
        name: '粗粒错配率',
        formula: 'U>d / F × 100%',
        expr: buildScreeningRatioExpr(m.U_gt_d, m.F, perf?.coarseMisplacementPct),
      },
      {
        name: '细粒错配率',
        formula: 'O<d / F × 100%',
        expr: buildScreeningRatioExpr(m.O_lt_d, m.F, perf?.fineMisplacementPct),
      },
      {
        name: '总错配率',
        formula: '粗粒错配率 + 细粒错配率',
        expr: totalExpr,
      },
    ],
  }
}

function getScreeningPerfCalcDetail(row, sizeRows = null) {
  const perf = getScreeningPerformanceForEvalRow(row, sizeRows)
  return buildScreeningPerfCalcDetail(perf, row.designCutSizeMm ?? row.DesignCutSizeMm)
}

function getScreeningDialogPerf() {
  return getScreeningPerformanceForEvalRow(screeningDialogForm.value)
}

function syncScreeningPerformanceToEvalRows(sampleNoFilter = null) {
  if (props.readonly) return
  let hasChanged = false
  const updated = screeningTableRows.value.map((row) => {
    const sampleNo = String(row.sampleNo ?? '').trim()
    if (sampleNoFilter && sampleNo !== sampleNoFilter) return row
    const perf = getScreeningPerformanceForEvalRow(row)
    if (!perf.hasData) return row
    
    const newRow = {
      ...row,
      screeningEfficiencyPct: perf.screeningEfficiencyPct ?? '',
      oversizeRatePct: perf.oversizeRatePct ?? '',
      undersizeRatePct: perf.undersizeRatePct ?? '',
      coarseMisplacementPct: perf.coarseMisplacementPct ?? '',
      fineMisplacementPct: perf.fineMisplacementPct ?? '',
      totalMisplacementPct: perf.totalMisplacementPct ?? '',
    }
    
    // 只在有实际变化时标记为已改变
    if (JSON.stringify(newRow) !== JSON.stringify(row)) {
      hasChanged = true
    }
    return newRow
  })
  
  // 只在有实际变化时才重新赋值数组，避免触发 watcher 循环
  if (hasChanged) {
    screeningTableRows.value = updated
  }
}

function getRowScreeningSizeYieldPct(row, rows) {
  const stored = toCrushingNum(row.yieldPct ?? row.YieldPct)
  if (props.readonly && stored != null) return stored
  return calcScreeningSizeYieldPct(row, rows)
}

function getRowScreeningSizeDistributionPct(row, rows) {
  const stored = toCrushingNum(row.distributionRatePct ?? row.DistributionRatePct)
  if (props.readonly && stored != null) return stored
  return calcScreeningSizeDistributionPct(row, rows)
}

function compareScreeningSizeRows(a, b) {
  const materialOrder = { 入料: 0, 筛上: 1, 筛下: 2 }
  const ma = materialOrder[a.materialType] ?? 9
  const mb = materialOrder[b.materialType] ?? 9
  if (ma !== mb) return ma - mb
  const al = toCrushingNum(a.sizeLowerMm) ?? -1
  const bl = toCrushingNum(b.sizeLowerMm) ?? -1
  if (al !== bl) return al - bl
  const au = toCrushingNum(a.sizeUpperMm) ?? 99999
  const bu = toCrushingNum(b.sizeUpperMm) ?? 99999
  return au - bu
}

function syncScreeningSizeRowsFromEvals() {
  const evals = getScreeningEvalRowsForSizeDetail()
  const existing = screeningSizeTableRows.value.map((row) => mapScreeningSizeRow(row))
  const next = []

  for (const evalRow of evals) {
    const sampleNo = String(evalRow.sampleNo ?? '').trim()
    const fractionDefs = buildScreeningSizeFractionDefs(evalRow.designCutSizeMm)
    if (!sampleNo || !fractionDefs.length) continue

    for (const materialType of SCREENING_SIZE_MATERIAL_TYPES) {
      for (const frac of fractionDefs) {
        const match = existing.find(
          (item) =>
            item.sampleNo === sampleNo &&
            item.materialType === materialType &&
            (item._fractionKey === frac.key || item.sizeFraction === frac.sizeFraction),
        )
        const base = match ? mapScreeningSizeRow(match) : createEmptyScreeningSizeRow()
        next.push({
          ...base,
          screeningEvalId: evalRow.id ?? base.screeningEvalId,
          sampleNo,
          materialType,
          sizeFraction: frac.sizeFraction,
          sizeLowerMm: frac.sizeLowerMm ?? '',
          sizeUpperMm: frac.sizeUpperMm ?? '',
          _fractionKey: frac.key,
        })
      }
    }
  }

  screeningSizeTableRows.value = applyScreeningSizeCalcs(next)
}

function initScreeningSizeTableRows() {
  const fromDetail = detail.value?.screeningSizeDetails ?? detail.value?.ScreeningSizeDetails ?? []
  screeningSizeTableRows.value = fromDetail.map((row) => mapScreeningSizeRow(row))
  syncScreeningSizeRowsFromEvals()
  syncScreeningPerformanceToEvalRows()
}

function resetScreeningSizeTableRows() {
  screeningSizeTableRows.value = []
  localScreeningSizeSeq = 0
}

const screeningSizeDialogEval = computed(() => {
  const sampleNo = screeningSizeDialogSampleNo.value
  if (!sampleNo) return null
  return screeningTableData.value.find((row) => String(row.sampleNo ?? '').trim() === sampleNo) ?? null
})

function openScreeningSizeDialog(sampleNo) {
  const sample = String(sampleNo ?? '').trim()
  if (!sample) return

  syncScreeningSizeRowsFromEvals()
  const rows = screeningSizeTableRows.value
    .filter((row) => String(row.sampleNo ?? row.SampleNo ?? '').trim() === sample)
    .map((row) => ({ ...mapScreeningSizeRow(row) }))

  if (!rows.length) {
    ElMessage.warning('请先在筛分主数据中填写「设计分级粒度 d」并保存')
    return
  }

  screeningSizeDialogSampleNo.value = sample
  screeningSizeDialogRows.value = applyScreeningSizeCalcs(rows)
  screeningSizeDialogVisible.value = true
}

function resetScreeningSizeDialog() {
  screeningSizeDialogSampleNo.value = ''
  screeningSizeDialogRows.value = []
}

function recalcScreeningSizeDialogCalcs() {
  screeningSizeDialogRows.value = applyScreeningSizeCalcs(screeningSizeDialogRows.value)
}

async function saveScreeningSizeDialog() {
  const sampleNo = String(screeningSizeDialogSampleNo.value ?? '').trim()
  if (!sampleNo) return
  if (!screeningSizeDialogRows.value.length) {
    ElMessage.warning('暂无粒级明细，请先在筛分主数据中填写设计分级粒度')
    return
  }

  screeningSizeDialogSaving.value = true
  try {
    const now = nowCrushingDateTime()
    const updatedRows = applyScreeningSizeCalcs(screeningSizeDialogRows.value).map((row) => ({
      ...row,
      createdAt: row.createdAt || now,
    }))
    const others = screeningSizeTableRows.value.filter(
      (row) => String(row.sampleNo ?? row.SampleNo ?? '').trim() !== sampleNo,
    )
    screeningSizeTableRows.value = applyScreeningSizeCalcs([...others, ...updatedRows])
    screeningSizeDialogVisible.value = false
    ElMessage.success('已保存筛分粒级明细')
  } finally {
    screeningSizeDialogSaving.value = false
  }
}

function normalizeScreeningSizeRow(row) {
  return {
    id: row.id > 0 ? row.id : null,
    screeningEvalId: row.screeningEvalId ?? null,
    sampleNo: String(row.sampleNo ?? '').trim(),
    materialType: String(row.materialType ?? '').trim(),
    sizeFraction: String(row.sizeFraction ?? '').trim(),
    sizeLowerMm: row.sizeLowerMm === '' || row.sizeLowerMm == null ? null : Number(row.sizeLowerMm),
    sizeUpperMm: row.sizeUpperMm === '' || row.sizeUpperMm == null ? null : Number(row.sizeUpperMm),
    massKg: row.massKg === '' || row.massKg == null ? null : Number(row.massKg),
    yieldPct: row.yieldPct === '' || row.yieldPct == null ? null : Number(row.yieldPct),
    ashPct: row.ashPct === '' || row.ashPct == null ? null : Number(row.ashPct),
    distributionRatePct:
      row.distributionRatePct === '' || row.distributionRatePct == null
        ? null
        : Number(row.distributionRatePct),
    remark: String(row.remark ?? '').trim(),
    createdAt: row.createdAt || null,
  }
}

function hasFilledScreeningSizeDetails() {
  const evals = screeningEvalsForSizeStep.value
  if (!evals.length) return true

  const rows = screeningSizeDetails.value
  if (!rows.length) return false

  return evals.every((ev) => {
    const sampleNo = String(ev.sampleNo ?? ev.SampleNo ?? '').trim()
    const design = ev.designCutSizeMm ?? ev.DesignCutSizeMm
    const fractionCount = buildScreeningSizeFractionDefs(design).length
    const sampleRows = rows.filter((row) => (row.sampleNo ?? row.SampleNo) === sampleNo)
    if (sampleRows.length < SCREENING_SIZE_MATERIAL_TYPES.length * fractionCount) return false

    return SCREENING_SIZE_MATERIAL_TYPES.every((materialType) => {
      const groupRows = sampleRows.filter((row) => (row.materialType ?? row.MaterialType) === materialType)
      return groupRows.some((row) => toCrushingNum(row.massKg ?? row.MassKg) != null)
    })
  })
}

const CRUSH_EFFICIENCY_TARGET = 85
const FINE_INCREMENT_TARGET = 15

function toCrushingNum(val) {
  if (val === '' || val == null) return null
  const n = Number(val)
  return Number.isFinite(n) ? n : null
}

function calcCrushingEfficiencyPct(row) {
  const uMinusD = toCrushingNum(row.dischargeLtDPct ?? row.DischargeLtDPct)
  const fMinusD = toCrushingNum(row.feedLtDPct ?? row.FeedLtDPct)
  const fPlusD = toCrushingNum(row.feedGtDPct ?? row.FeedGtDPct)
  if (uMinusD == null || fMinusD == null || fPlusD == null || fPlusD === 0) return null
  return Math.round(((uMinusD - fMinusD) / fPlusD) * 10000) / 100
}

function calcFineIncrementPct(row) {
  const uMinusF = toCrushingNum(row.dischargeLtFPct ?? row.DischargeLtFPct)
  const fMinusF = toCrushingNum(row.feedLtFPct ?? row.FeedLtFPct)
  if (uMinusF == null || fMinusF == null) return null
  return Math.round((uMinusF - fMinusF) * 100) / 100
}

function buildCrushingCalcConclusion(eta, delta) {
  if (eta == null && delta == null) return ''
  const parts = []
  if (eta != null) parts.push(eta >= CRUSH_EFFICIENCY_TARGET ? 'ηp合格' : 'ηp需改进')
  if (delta != null) parts.push(delta <= FINE_INCREMENT_TARGET ? 'Δ合格' : 'Δ需改进')
  return parts.join('，')
}

function getRowCrushEfficiencyPct(row) {
  const sample = row.sampleNo ?? row.SampleNo ?? ''
  const stored = sample ? crushingResultBySample.value[sample]?.crushEfficiencyPct : null
  if (props.readonly && stored != null && stored !== '' && Number.isFinite(Number(stored))) {
    return Number(stored)
  }
  return calcCrushingEfficiencyPct(row)
}

function getRowFineIncrementPct(row) {
  const sample = row.sampleNo ?? row.SampleNo ?? ''
  const stored = sample ? crushingResultBySample.value[sample]?.fineIncrementPct : null
  if (props.readonly && stored != null && stored !== '' && Number.isFinite(Number(stored))) {
    return Number(stored)
  }
  return calcFineIncrementPct(row)
}

function getRowCrushingCalcConclusion(row) {
  return buildCrushingCalcConclusion(getRowCrushEfficiencyPct(row), getRowFineIncrementPct(row)) || '—'
}

function formatCalcPct(val) {
  if (val == null || val === '') return '—'
  return `${Number(val).toFixed(2)}%`
}

function formatCalcDelta(val) {
  if (val == null || val === '') return '—'
  return `${Number(val).toFixed(2)}%`
}

const stepFlowHint = computed(() => {
  const type = currentTaskType.value
  const scope = currentProcessScope.value
  if (type === '单设备评价') {
    return '单设备评价：录入主表，不展开逐粒级明细'
  }
  if (type === '专项评价') {
    return '专项评价：跳过粒级明细，聚焦结果诊断与报告'
  }
  if (scope === '破碎') return '评价范围为破碎：仅展示破碎相关填报步骤'
  if (scope === '筛分') return '评价范围为筛分：仅展示筛分相关填报步骤'
  return '批量评价：按破碎+筛分全流程展开填报步骤'
})
const crushingEvals = computed(() => {
  if (props.readonly) {
    return detail.value?.crushingEvals ?? detail.value?.CrushingEvals ?? []
  }
  return getFilledCrushingEvalRows()
})
const crushingSizeDetails = computed(() => {
  if (props.readonly) {
    const list = detail.value?.crushingSizeDetails ?? detail.value?.CrushingSizeDetails ?? []
    return applyCrushingSizeYields(list.map((row) => mapCrushingSizeRow(row)))
  }
  return applyCrushingSizeYields(crushingSizeTableRows.value.map((row) => mapCrushingSizeRow(row)))
})

const crushingSizeGroups = computed(() => {
  const evalMap = {}
  for (const ev of crushingTableData.value) {
    const sampleNo = String(ev.sampleNo ?? '').trim()
    if (sampleNo) evalMap[sampleNo] = ev
  }

  const groupMap = {}
  for (const row of crushingSizeDetails.value) {
    const sampleNo = String(row.sampleNo ?? '').trim()
    if (!sampleNo) continue
    if (!groupMap[sampleNo]) {
      const ev = evalMap[sampleNo]
      groupMap[sampleNo] = {
        sampleNo,
        d: ev?.requiredCrushSizeD,
        f: ev?.fineSizeUpperF,
        crushingEvalId: ev?.id ?? row.crushingEvalId,
        rows: [],
      }
    }
    groupMap[sampleNo].rows.push(row)
  }

  return Object.values(groupMap)
    .map((group) => ({
      ...group,
      rows: [...group.rows].sort(compareCrushingSizeRows),
    }))
    .sort((a, b) => a.sampleNo.localeCompare(b.sampleNo, 'zh-CN'))
})
const screeningEvals = computed(() => {
  if (props.readonly) {
    return detail.value?.screeningEvals ?? detail.value?.ScreeningEvals ?? []
  }
  return getFilledScreeningEvalRows()
})

const screeningEvalsForSizeStep = computed(() => {
  if (props.readonly) {
    const list = detail.value?.screeningEvals ?? detail.value?.ScreeningEvals ?? []
    return list.filter((row) => {
      const sampleNo = String(row.sampleNo ?? row.SampleNo ?? '').trim()
      const design = toCrushingNum(row.designCutSizeMm ?? row.DesignCutSizeMm)
      return sampleNo && design != null && design > 0
    })
  }
  return getScreeningEvalRowsForSizeDetail()
})

const screeningSizeDetails = computed(() => {
  if (props.readonly) {
    const list = detail.value?.screeningSizeDetails ?? detail.value?.ScreeningSizeDetails ?? []
    return applyScreeningSizeCalcs(list.map((row) => mapScreeningSizeRow(row)))
  }
  return applyScreeningSizeCalcs(screeningSizeTableRows.value.map((row) => mapScreeningSizeRow(row)))
})

const screeningSizeGroups = computed(() => {
  const rowsBySample = {}
  for (const row of screeningSizeDetails.value) {
    const sampleNo = String(row.sampleNo ?? '').trim()
    if (!sampleNo) continue
    if (!rowsBySample[sampleNo]) rowsBySample[sampleNo] = []
    rowsBySample[sampleNo].push(row)
  }

  return screeningEvalsForSizeStep.value
    .map((ev) => {
      const sampleNo = String(ev.sampleNo ?? ev.SampleNo ?? '').trim()
      return {
        sampleNo,
        designCutSizeMm: ev.designCutSizeMm ?? ev.DesignCutSizeMm,
        screeningEvalId: ev.id ?? ev.Id ?? null,
        rows: [...(rowsBySample[sampleNo] ?? [])].sort(compareScreeningSizeRows),
      }
    })
    .sort((a, b) => a.sampleNo.localeCompare(b.sampleNo, 'zh-CN'))
})

const screeningTableData = computed(() => {
  if (props.readonly) {
    const list = detail.value?.screeningEvals ?? detail.value?.ScreeningEvals ?? []
    return list.map((row) => mapScreeningEvalRow(row))
  }
  return screeningTableRows.value
})

const screeningPerfUsesSizeDetail = computed(() =>
  isStepVisible('screenSize', currentTaskType.value, currentProcessScope.value),
)

const screeningSizeDialogPerf = computed(() => {
  const sampleNo = screeningSizeDialogSampleNo.value
  const designCutSizeMm = screeningSizeDialogEval.value?.designCutSizeMm
  if (!sampleNo) return { hasData: false }
  return getScreeningPerformanceForEvalRow(
    { sampleNo, designCutSizeMm },
    screeningSizeDialogRows.value.map((row) => mapScreeningSizeRow(row)),
  )
})

const screeningSizeDialogPerfGap = computed(() => {
  const sampleNo = screeningSizeDialogSampleNo.value
  if (!sampleNo) return []
  return describeScreeningPerfGap(
    { sampleNo, designCutSizeMm: screeningSizeDialogEval.value?.designCutSizeMm },
    screeningSizeDialogRows.value.map((row) => mapScreeningSizeRow(row)),
  )
})

const screeningSizeDialogCalcDetail = computed(() =>
  buildScreeningPerfCalcDetail(
    screeningSizeDialogPerf.value,
    screeningSizeDialogEval.value?.designCutSizeMm,
  ),
)

const screeningDialogCalcDetail = computed(() =>
  getScreeningPerfCalcDetail(screeningDialogForm.value),
)

const screeningPerfCalcDetailMap = computed(() => {
  const map = {}
  for (const row of screeningTableData.value) {
    const key = String(row.sampleNo ?? '').trim()
    if (!key) continue
    map[key] = getScreeningPerfCalcDetail(row)
  }
  for (const group of screeningSizeGroups.value) {
    const key = String(group.sampleNo ?? '').trim()
    if (!key || map[key]) continue
    map[key] = getScreeningPerfCalcDetail({
      sampleNo: group.sampleNo,
      designCutSizeMm: group.designCutSizeMm,
    })
  }
  return map
})

// —— 评价结果 / 问题诊断 / 报告 ——
const EVAL_INDICATOR_DEFS = {
  CRUSH_EFFICIENCY: {
    name: '破碎效率ηp',
    unit: '%',
    target: '≥85',
    formula: 'ηp=(U-d−F-d)/F+d×100%',
    higherBetter: true,
    threshold: 85,
    abnormalLabelLow: '破碎效率ηp低',
  },
  FINE_INCREMENT: {
    name: '细粒级增量Δ',
    unit: '%',
    target: '≤15',
    formula: 'Δ=U-f−F-f',
    higherBetter: false,
    threshold: 15,
    abnormalLabelHigh: '细粒级增量Δ高',
  },
  SCREEN_EFFICIENCY: {
    name: '筛分效率Si',
    unit: '%',
    target: '≥80',
    formula: 'Si=U<d/F<d×100%',
    higherBetter: true,
    threshold: 80,
    abnormalLabelLow: '筛分效率低',
  },
  EPM: {
    name: '平均可能偏差Epm',
    unit: 'mm',
    target: '越小越好',
    formula: 'Epm=(S75−S25)/2',
    higherBetter: false,
    threshold: null,
    abnormalLabelHigh: 'Epm偏大',
  },
  OVERSIZE_RATE: {
    name: '限上率',
    unit: '%',
    target: '≤5',
    formula: 'U>d/U×100%',
    higherBetter: false,
    threshold: 5,
    abnormalLabelHigh: '限上率高',
  },
  UNDERSIZE_RATE: {
    name: '限下率',
    unit: '%',
    target: '≤5',
    formula: 'O<d/O×100%',
    higherBetter: false,
    threshold: 5,
    abnormalLabelHigh: '限下率高',
  },
  COARSE_MISPLACEMENT: {
    name: '粗粒错配率',
    unit: '%',
    target: '越低越好',
    formula: 'U>d/F×100%',
    higherBetter: false,
    threshold: null,
    abnormalLabelHigh: '粗粒错配率高',
  },
  FINE_MISPLACEMENT: {
    name: '细粒错配率',
    unit: '%',
    target: '越低越好',
    formula: 'O<d/F×100%',
    higherBetter: false,
    threshold: null,
    abnormalLabelHigh: '细粒错配率高',
  },
  TOTAL_MISPLACEMENT: {
    name: '总错配率',
    unit: '%',
    target: '越低越好',
    formula: '粗粒错配率+细粒错配率',
    higherBetter: false,
    threshold: null,
    abnormalLabelHigh: '总错配率高',
  },
  PRODUCT_MOISTURE: {
    name: '脱水后水分',
    unit: '%',
    target: '≤15',
    formula: '筛后产品全水分',
    higherBetter: false,
    threshold: 15,
    abnormalLabelHigh: '水分偏高',
  },
}

const evalResultCalcTick = ref(0)
let localProblemSeq = 0
let localReportSeq = 0

const problemTableRows = ref([])
const generatedReport = ref(null)
const generatedReportDetails = ref([])

const problemDialogVisible = ref(false)
const problemDialogSaving = ref(false)
const problemDialogEditIndex = ref(-1)
const problemDialogFormRef = ref()
const problemDialogForm = ref({})
const problemDialogStandardCode = ref('')
const problemDialogWidth = 'calc(860 * 100vw / var(--design-w))'
const problemDialogMaxHeight = 'calc(720 * 100vh / var(--design-h))'

const standardIndicatorByCode = ref({})
const standardIndicatorByName = ref({})
let standardIndicatorLoadPromise = null

const standardIndicatorOptions = computed(() => Object.values(standardIndicatorByCode.value)
  .map((row) => {
    const code = pickCrushingField(row, 'indicatorCode', 'IndicatorCode')
    const name = pickCrushingField(row, 'indicatorName', 'IndicatorName')
    return {
      value: code,
      label: code ? `${name}（${code}）` : name,
    }
  })
  .filter((item) => item.value)
  .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN')))

const problemDialogRecordedCheckData = computed(() => {
  if (!problemDialogVisible.value) return ''
  return buildRecordedCheckData({
    sampleNo: problemDialogForm.value.sampleNo,
    sourceEvalType: problemDialogForm.value.sourceEvalType,
    sourceEvalId: problemDialogForm.value.sourceEvalId,
    indicatorCode: problemDialogStandardCode.value || problemDialogForm.value.indicatorCode,
    indicatorName: problemDialogForm.value.indicatorName,
    processStage: problemDialogForm.value.processStage,
  })
})

const problemDialogRules = {
  sourceEvalType: [{ required: true, message: '请选择来源类型', trigger: 'change' }],
  abnormalIndicator: [{ required: true, message: '请输入异常指标', trigger: 'blur' }],
}

function formatEvalActualDisplay(actual, unit) {
  if (actual == null || actual === '') return ''
  if (unit === '%') return `${Number(actual).toFixed(2)}%`
  if (unit === 'mm') return `${Number(actual).toFixed(2)} mm`
  return String(actual)
}

function buildEvalCompareResult(actual, def) {
  if (actual == null || actual === '') return ''
  const display = formatEvalActualDisplay(actual, def.unit)
  if (def.threshold == null) return display
  if (def.higherBetter) {
    const ok = actual >= def.threshold
    return `${display} ${ok ? '≥' : '<'} ${def.threshold}%`
  }
  const ok = actual <= def.threshold
  const suffix = def.unit === '%' ? '%' : def.unit === 'mm' ? ' mm' : ''
  return `${display} ${ok ? '≤' : '>'} ${def.threshold}${suffix}`
}

function buildEvalConclusion(actual, def) {
  if (actual == null || actual === '') return '不适用'
  if (def.threshold == null) return '已计算'
  if (def.higherBetter) return actual >= def.threshold ? '合格' : '需改进'
  return actual <= def.threshold ? '合格' : '需改进'
}

function isEvalResultAbnormal(row) {
  return row.evaluationConclusion === '需改进'
}

function buildEvaluationResultRow(payload) {
  const def = EVAL_INDICATOR_DEFS[payload.indicatorCode]
  if (!def) return null
  const actual = payload.actualValue
  const now = moment().format('YYYY-MM-DD HH:mm:ss')
  return {
    id: payload.id ?? null,
    sourceEvalType: payload.sourceEvalType,
    sourceEvalId: payload.sourceEvalId ?? null,
    sampleNo: payload.sampleNo,
    processStage: payload.processStage,
    deviceId: payload.deviceId ?? null,
    indicatorCode: payload.indicatorCode,
    indicatorName: def.name,
    actualValue: actual,
    targetValue: def.target,
    valueUnit: def.unit,
    compareResult: buildEvalCompareResult(actual, def),
    evaluationConclusion: buildEvalConclusion(actual, def),
    formulaDesc: def.formula,
    calculatedAt: now,
    remark: '',
  }
}

function computeEvaluationResultsFromData() {
  evalResultCalcTick.value
  const rows = []

  for (const ev of getFilledCrushingEvalRows()) {
    const sampleNo = ev.sampleNo
    const base = {
      sourceEvalType: '破碎',
      sourceEvalId: ev.id,
      sampleNo,
      processStage: '破碎',
      deviceId: ev.deviceId,
    }
    rows.push(
      buildEvaluationResultRow({
        ...base,
        indicatorCode: 'CRUSH_EFFICIENCY',
        actualValue: calcCrushingEfficiencyPct(ev),
      }),
    )
    rows.push(
      buildEvaluationResultRow({
        ...base,
        indicatorCode: 'FINE_INCREMENT',
        actualValue: calcFineIncrementPct(ev),
      }),
    )
  }

  for (const ev of getFilledScreeningEvalRows()) {
    const sampleNo = ev.sampleNo
    const perf = getScreeningPerformanceForEvalRow(ev)
    const isDehydration = String(ev.deviceType ?? '').includes('高频') || String(ev.deviceType ?? '').includes('脱水')
    const processStage = isDehydration && !ev.designCutSizeMm ? '脱水' : '筛分'
    const base = {
      sourceEvalType: processStage === '脱水' ? '筛分' : '筛分',
      sourceEvalId: ev.id,
      sampleNo,
      processStage,
      deviceId: ev.deviceId,
    }

    const screeningIndicators = [
      { code: 'SCREEN_EFFICIENCY', val: perf.screeningEfficiencyPct },
      { code: 'EPM', val: calcScreeningEpmMm(ev) },
      { code: 'OVERSIZE_RATE', val: perf.oversizeRatePct },
      { code: 'UNDERSIZE_RATE', val: perf.undersizeRatePct },
      { code: 'COARSE_MISPLACEMENT', val: perf.coarseMisplacementPct },
      { code: 'FINE_MISPLACEMENT', val: perf.fineMisplacementPct },
      { code: 'TOTAL_MISPLACEMENT', val: perf.totalMisplacementPct },
    ]
    if (toCrushingNum(ev.productMoisturePct) != null) {
      screeningIndicators.push({ code: 'PRODUCT_MOISTURE', val: toCrushingNum(ev.productMoisturePct) })
    }

    for (const item of screeningIndicators) {
      rows.push(
        buildEvaluationResultRow({
          ...base,
          indicatorCode: item.code,
          actualValue: item.val,
        }),
      )
    }
  }

  return rows.filter(Boolean)
}

function recalculateEvaluationResults() {
  evalResultCalcTick.value += 1
  ElMessage.success('评价指标已重新计算')
}

function mapProblemRow(row) {
  const plannedRaw = row.plannedFinishDate ?? row.PlannedFinishDate
  return {
    id: row.id ?? row.Id ?? null,
    evaluationResultId: row.evaluationResultId ?? row.EvaluationResultId ?? null,
    sourceEvalType: pickCrushingField(row, 'sourceEvalType', 'SourceEvalType'),
    sourceEvalId: row.sourceEvalId ?? row.SourceEvalId ?? null,
    sampleNo: pickCrushingField(row, 'sampleNo', 'SampleNo'),
    processStage: pickCrushingField(row, 'processStage', 'ProcessStage'),
    abnormalIndicator: pickCrushingField(row, 'abnormalIndicator', 'AbnormalIndicator'),
    indicatorName: pickCrushingField(row, 'indicatorName', 'IndicatorName'),
    indicatorCode: pickCrushingField(row, 'indicatorCode', 'IndicatorCode'),
    actualValue: pickCrushingField(row, 'actualValue', 'ActualValue'),
    compareResult: pickCrushingField(row, 'compareResult', 'CompareResult'),
    abnormalPhenomenon: pickCrushingField(row, 'abnormalPhenomenon', 'AbnormalPhenomenon'),
    possibleReason: pickCrushingField(row, 'possibleReason', 'PossibleReason'),
    checkData: pickCrushingField(row, 'checkData', 'CheckData'),
    improvementMeasure: pickCrushingField(row, 'improvementMeasure', 'ImprovementMeasure'),
    expectedEffect: pickCrushingField(row, 'expectedEffect', 'ExpectedEffect'),
    responsiblePerson: pickCrushingField(row, 'responsiblePerson', 'ResponsiblePerson'),
    plannedFinishDate: plannedRaw ? moment(plannedRaw).format('YYYY-MM-DD') : '',
    rectificationStatus: pickCrushingField(row, 'rectificationStatus', 'RectificationStatus') || '待处理',
    reviewResult: pickCrushingField(row, 'reviewResult', 'ReviewResult'),
    remark: pickCrushingField(row, 'remark', 'Remark'),
    createdAt: pickCrushingDateTime(row, 'createdAt', 'CreatedAt'),
    updatedAt: pickCrushingDateTime(row, 'updatedAt', 'UpdatedAt'),
  }
}

function pickStandardIndicatorField(indicator, camelKey) {
  if (!indicator) return ''
  const pascalKey = camelKey.charAt(0).toUpperCase() + camelKey.slice(1)
  const val = indicator[camelKey] ?? indicator[pascalKey]
  return val != null && String(val).trim() !== '' ? String(val).trim() : ''
}

function buildProblemDiagnosisDefaults(indicatorCode, indicatorName) {
  const code = String(indicatorCode ?? '').trim()
  const name = String(indicatorName ?? '').trim()
  const indicator = (code && standardIndicatorByCode.value[code])
    || (name && standardIndicatorByName.value[name])
    || null
  if (!indicator) {
    return {
      abnormalPhenomenon: '',
      possibleReason: '',
      improvementMeasure: '',
      expectedEffect: '',
    }
  }
  return {
    abnormalPhenomenon: pickStandardIndicatorField(indicator, 'abnormalPerformance'),
    possibleReason: pickStandardIndicatorField(indicator, 'possibleCauses'),
    improvementMeasure: pickStandardIndicatorField(indicator, 'improvementMeasures'),
    expectedEffect: pickStandardIndicatorField(indicator, 'expectedEffect'),
  }
}

async function ensureStandardIndicatorsLoaded() {
  if (Object.keys(standardIndicatorByCode.value).length > 0) return
  if (standardIndicatorLoadPromise) {
    await standardIndicatorLoadPromise
    return
  }

  standardIndicatorLoadPromise = (async () => {
    try {
      const res = await GetStandardIndicatorPage({ PageIndex: 1, PageSize: 500 })
      if (res.code !== 200) return
      const rows = res.data?.data ?? res.data?.Data ?? []
      const byCode = {}
      const byName = {}
      for (const row of rows) {
        const code = pickCrushingField(row, 'indicatorCode', 'IndicatorCode')
        const name = pickCrushingField(row, 'indicatorName', 'IndicatorName')
        if (code) byCode[code] = row
        if (name) byName[name] = row
      }
      standardIndicatorByCode.value = byCode
      standardIndicatorByName.value = byName
    } catch {
      // 标准指标加载失败时不阻断问题诊断录入
    } finally {
      standardIndicatorLoadPromise = null
    }
  })()

  await standardIndicatorLoadPromise
}

function resolveStandardIndicatorCode(indicatorCode, indicatorName) {
  const code = String(indicatorCode ?? '').trim()
  if (code && standardIndicatorByCode.value[code]) return code
  const name = String(indicatorName ?? '').trim()
  if (name && standardIndicatorByName.value[name]) {
    return pickCrushingField(standardIndicatorByName.value[name], 'indicatorCode', 'IndicatorCode')
  }
  return ''
}

function applyStandardIndicatorToProblemForm(indicatorCode, { overwriteDiagnosis = true } = {}) {
  const code = String(indicatorCode ?? '').trim()
  if (!code) return
  const indicator = standardIndicatorByCode.value[code]
  if (!indicator) return

  const name = pickCrushingField(indicator, 'indicatorName', 'IndicatorName')
  const processStage = pickCrushingField(indicator, 'processStage', 'ProcessStage')
  const abnormalCondition = pickStandardIndicatorField(indicator, 'abnormalCondition')
  const defaults = buildProblemDiagnosisDefaults(code, name)

  problemDialogForm.value.indicatorName = name
  if (processStage) problemDialogForm.value.processStage = processStage
  if (abnormalCondition) {
    problemDialogForm.value.abnormalIndicator = abnormalCondition
  } else if (!String(problemDialogForm.value.abnormalIndicator ?? '').trim() && name) {
    problemDialogForm.value.abnormalIndicator = `${name}异常`
  }

  if (overwriteDiagnosis) {
    problemDialogForm.value.abnormalPhenomenon = defaults.abnormalPhenomenon
    problemDialogForm.value.possibleReason = defaults.possibleReason
    problemDialogForm.value.improvementMeasure = defaults.improvementMeasure
    problemDialogForm.value.expectedEffect = defaults.expectedEffect
  }
}

function onProblemStandardIndicatorChange(code) {
  if (!code) return
  applyStandardIndicatorToProblemForm(code)
}

function formatCheckDataValue(val, unit = '') {
  if (val == null || val === '') return ''
  const n = toCrushingNum(val)
  if (n != null) {
    if (unit === '%') return `${n.toFixed(2)}%`
    if (unit === 'mm') return `${n.toFixed(2)} mm`
    if (unit === 'rpm') return `${n.toFixed(0)} rpm`
    if (unit === 'A') return `${n.toFixed(1)} A`
    if (unit === 't/h') return `${n.toFixed(1)} t/h`
    if (unit === 'MPa') return `${n.toFixed(2)} MPa`
    if (unit === 'Hz') return `${n.toFixed(2)} Hz`
    return String(n)
  }
  const text = String(val).trim()
  return text || ''
}

function appendCheckDataLine(lines, label, value, unit = '') {
  const formatted = formatCheckDataValue(value, unit)
  if (!formatted) return
  lines.push(`${label}：${formatted}`)
}

function findProblemEvalRows(context) {
  const sampleNo = String(context.sampleNo ?? '').trim()
  const sourceEvalId = context.sourceEvalId > 0 ? context.sourceEvalId : null
  let crushing = null
  let screening = null

  if (sourceEvalId) {
    crushing = crushingTableRows.value.find((r) => (r.id ?? r.Id) === sourceEvalId) ?? null
    screening = screeningTableRows.value.find((r) => (r.id ?? r.Id) === sourceEvalId) ?? null
  }
  if (sampleNo) {
    if (!crushing) {
      crushing = getFilledCrushingEvalRows().find((r) => r.sampleNo === sampleNo) ?? null
    }
    if (!screening) {
      screening = getFilledScreeningEvalRows().find((r) => r.sampleNo === sampleNo) ?? null
    }
  }

  const stage = String(context.processStage ?? context.sourceEvalType ?? '').trim()
  if (stage === '破碎') screening = null
  else if (stage === '筛分' || stage === '脱水') crushing = null

  return {
    crushing: crushing ? mapCrushingEvalRow(crushing) : null,
    screening: screening ? mapScreeningEvalRow(screening) : null,
  }
}

function summarizeSizeDetailLines(sampleNo, kind) {
  if (!sampleNo) return []
  const rows = kind === 'crushing'
    ? crushingSizeTableRows.value.filter((r) => String(r.sampleNo ?? '').trim() === sampleNo)
    : screeningSizeTableRows.value.filter((r) => String(r.sampleNo ?? '').trim() === sampleNo)
  if (!rows.length) return []

  const materialTypes = [...new Set(rows.map((r) => r.materialType ?? r.MaterialType).filter(Boolean))]
  const result = []
  for (const mt of materialTypes) {
    const parts = rows
      .filter((r) => (r.materialType ?? r.MaterialType) === mt)
      .map((r) => {
        const pct = formatCheckDataValue(r.yieldPct ?? r.YieldPct, '%')
        const frac = r.sizeFraction ?? r.SizeFraction
        return pct && frac ? `${frac} ${pct}` : null
      })
      .filter(Boolean)
    if (parts.length) result.push(`${mt}粒度：${parts.join('；')}`)
  }
  return result
}

function appendEvalCommonLines(lines, crushing, screening) {
  const row = crushing || screening
  if (!row) return
  appendCheckDataLine(lines, '试验编号', row.sampleNo)
  appendCheckDataLine(lines, '评价日期', row.evalDate)
  appendCheckDataLine(lines, '班次', row.shiftName)
  appendCheckDataLine(lines, '设备编号', row.deviceCode)
  if (screening?.deviceType) appendCheckDataLine(lines, '设备类型', screening.deviceType)
}

function resolveProblemIndicatorCode(context) {
  return String(context.indicatorCode ?? '').trim()
    || resolveStandardIndicatorCode('', context.indicatorName)
    || ''
}

function buildRecordedCheckData(context) {
  const indicatorCode = resolveProblemIndicatorCode(context)
  const { crushing, screening } = findProblemEvalRows(context)
  const lines = []
  appendEvalCommonLines(lines, crushing, screening)

  const sampleNo = String(context.sampleNo ?? crushing?.sampleNo ?? screening?.sampleNo ?? '').trim()

  switch (indicatorCode) {
    case 'CRUSH_SIZE_D':
      if (crushing) {
        appendCheckDataLine(lines, '要求破碎粒度d', crushing.requiredCrushSizeD, 'mm')
        appendCheckDataLine(lines, '齿板间隙', crushing.toothPlateGapMm, 'mm')
      }
      break
    case 'FINE_SIZE_F':
      if (crushing) {
        appendCheckDataLine(lines, '细粒级上限f', crushing.fineSizeUpperF, 'mm')
        appendCheckDataLine(lines, '要求破碎粒度d', crushing.requiredCrushSizeD, 'mm')
      }
      break
    case 'CRUSH_EFFICIENCY':
      if (crushing) {
        appendCheckDataLine(lines, '要求破碎粒度d', crushing.requiredCrushSizeD, 'mm')
        appendCheckDataLine(lines, '入料> d(F+d)', crushing.feedGtDPct, '%')
        appendCheckDataLine(lines, '入料< d(F-d)', crushing.feedLtDPct, '%')
        appendCheckDataLine(lines, '排料< d(U-d)', crushing.dischargeLtDPct, '%')
        appendCheckDataLine(lines, '排料> d(U+d)', crushing.dischargeGtDPct, '%')
      }
      lines.push(...summarizeSizeDetailLines(sampleNo, 'crushing'))
      break
    case 'FINE_INCREMENT':
      if (crushing) {
        appendCheckDataLine(lines, '细粒级上限f', crushing.fineSizeUpperF, 'mm')
        appendCheckDataLine(lines, '入料细粒级(F-f)', crushing.feedLtFPct, '%')
        appendCheckDataLine(lines, '排料细粒级(U-f)', crushing.dischargeLtFPct, '%')
      }
      lines.push(...summarizeSizeDetailLines(sampleNo, 'crushing'))
      break
    case 'DISCHARGE_OVERSIZE_RATE':
      if (crushing) {
        appendCheckDataLine(lines, '要求破碎粒度d', crushing.requiredCrushSizeD, 'mm')
        appendCheckDataLine(lines, '排料> d(U+d)', crushing.dischargeGtDPct, '%')
      }
      break
    case 'CRUSHER_THROUGHPUT':
      if (crushing) appendCheckDataLine(lines, '处理量', crushing.throughputTph, 't/h')
      break
    case 'CRUSHER_SPEED':
      if (crushing) {
        appendCheckDataLine(lines, '破碎机转速', crushing.crusherSpeedRpm, 'rpm')
        appendCheckDataLine(lines, '破碎机电流', crushing.crusherCurrentA, 'A')
      }
      break
    case 'TOOTH_PLATE_GAP':
      if (crushing) {
        appendCheckDataLine(lines, '齿板间隙', crushing.toothPlateGapMm, 'mm')
        appendCheckDataLine(lines, '齿板磨损量', crushing.toothPlateWearMm, 'mm')
        appendCheckDataLine(lines, '要求破碎粒度d', crushing.requiredCrushSizeD, 'mm')
      }
      break
    case 'S25':
    case 'S50':
    case 'S75':
      if (screening) {
        appendCheckDataLine(lines, '设计分级粒度', screening.designCutSizeMm, 'mm')
        appendCheckDataLine(lines, 'S25', screening.s25Mm, 'mm')
        appendCheckDataLine(lines, 'S50', screening.s50Mm, 'mm')
        appendCheckDataLine(lines, 'S75', screening.s75Mm, 'mm')
      }
      lines.push(...summarizeSizeDetailLines(sampleNo, 'screening'))
      break
    case 'EPM':
    case 'EPU':
    case 'EPL':
      if (screening) {
        appendCheckDataLine(lines, 'S25', screening.s25Mm, 'mm')
        appendCheckDataLine(lines, 'S50', screening.s50Mm, 'mm')
        appendCheckDataLine(lines, 'S75', screening.s75Mm, 'mm')
        appendCheckDataLine(lines, '平均可能偏差Epm', calcScreeningEpmMm(screening), 'mm')
      }
      lines.push(...summarizeSizeDetailLines(sampleNo, 'screening'))
      break
    case 'SCREEN_EFFICIENCY':
      if (screening) {
        appendCheckDataLine(lines, '设计分级粒度', screening.designCutSizeMm, 'mm')
        appendCheckDataLine(lines, '筛分效率Si', screening.screeningEfficiencyPct, '%')
      }
      lines.push(...summarizeSizeDetailLines(sampleNo, 'screening'))
      break
    case 'COARSE_PRODUCT_EFFICIENCY':
    case 'COARSE_MISPLACEMENT':
      if (screening) {
        appendCheckDataLine(lines, '设计分级粒度', screening.designCutSizeMm, 'mm')
        appendCheckDataLine(lines, '粗粒错配率Mc', screening.coarseMisplacementPct, '%')
      }
      lines.push(...summarizeSizeDetailLines(sampleNo, 'screening'))
      break
    case 'FINE_PRODUCT_EFFICIENCY':
    case 'FINE_MISPLACEMENT':
      if (screening) {
        appendCheckDataLine(lines, '设计分级粒度', screening.designCutSizeMm, 'mm')
        appendCheckDataLine(lines, '细粒错配率Mf', screening.fineMisplacementPct, '%')
      }
      lines.push(...summarizeSizeDetailLines(sampleNo, 'screening'))
      break
    case 'TOTAL_MISPLACEMENT':
      if (screening) {
        appendCheckDataLine(lines, '粗粒错配率Mc', screening.coarseMisplacementPct, '%')
        appendCheckDataLine(lines, '细粒错配率Mf', screening.fineMisplacementPct, '%')
        appendCheckDataLine(lines, '总错配率Mo', screening.totalMisplacementPct, '%')
      }
      break
    case 'OVERSIZE_RATE':
      if (screening) {
        appendCheckDataLine(lines, '规定粒度', screening.designCutSizeMm, 'mm')
        appendCheckDataLine(lines, '限上率', screening.oversizeRatePct, '%')
      }
      break
    case 'UNDERSIZE_RATE':
      if (screening) {
        appendCheckDataLine(lines, '规定粒度', screening.designCutSizeMm, 'mm')
        appendCheckDataLine(lines, '限下率', screening.undersizeRatePct, '%')
      }
      break
    case 'PRODUCT_MOISTURE':
      if (screening) appendCheckDataLine(lines, '脱水后水分', screening.productMoisturePct, '%')
      break
    case 'SPRAY_PRESSURE':
      if (screening) appendCheckDataLine(lines, '喷水压力', screening.sprayPressureMpa, 'MPa')
      break
    case 'SCREEN_AMPLITUDE':
      if (screening) {
        appendCheckDataLine(lines, '筛机振幅', screening.amplitudeMm, 'mm')
        appendCheckDataLine(lines, '筛面压力', screening.screenSurfacePressureMpa, 'MPa')
      }
      break
    case 'SCREEN_FREQUENCY':
      if (screening) appendCheckDataLine(lines, '筛机频率', screening.frequencyHz, 'Hz')
      break
    default:
      if (crushing) {
        appendCheckDataLine(lines, '要求破碎粒度d', crushing.requiredCrushSizeD, 'mm')
        appendCheckDataLine(lines, '处理量', crushing.throughputTph, 't/h')
      }
      if (screening) {
        appendCheckDataLine(lines, '设计分级粒度', screening.designCutSizeMm, 'mm')
        appendCheckDataLine(lines, '筛分效率Si', screening.screeningEfficiencyPct, '%')
      }
      if (!crushing && !screening) {
        const standardCode = resolveStandardIndicatorCode(context.indicatorCode, context.indicatorName)
        const indicator = standardCode ? standardIndicatorByCode.value[standardCode] : null
        const requiredData = pickStandardIndicatorField(indicator, 'requiredData')
        if (requiredData) lines.push(`所需数据：${requiredData}`)
      }
  }

  return [...new Set(lines.filter(Boolean))].join('\n')
}

function getRecordedCheckData(row) {
  return buildRecordedCheckData({
    sampleNo: row?.sampleNo,
    sourceEvalType: row?.sourceEvalType,
    sourceEvalId: row?.sourceEvalId,
    indicatorCode: row?.indicatorCode,
    indicatorName: row?.indicatorName,
    processStage: row?.processStage,
  })
}

function hasProblemCheckData(row) {
  return Boolean(getRecordedCheckData(row) || String(row?.checkData ?? '').trim())
}

function createEmptyProblemRow() {
  localProblemSeq -= 1
  return {
    id: localProblemSeq,
    evaluationResultId: null,
    sourceEvalType: '',
    sourceEvalId: null,
    sampleNo: '',
    processStage: '',
    abnormalIndicator: '',
    indicatorName: '',
    indicatorCode: '',
    actualValue: '',
    compareResult: '',
    abnormalPhenomenon: '',
    possibleReason: '',
    checkData: '',
    improvementMeasure: '',
    expectedEffect: '',
    responsiblePerson: '',
    plannedFinishDate: '',
    rectificationStatus: '待处理',
    reviewResult: '',
    remark: '',
    createdAt: '',
    updatedAt: '',
  }
}

function initProblemTableRows() {
  const fromDetail = detail.value?.problemRectifications ?? detail.value?.ProblemRectifications ?? []
  problemTableRows.value = fromDetail.map((row) => mapProblemRow(row))
}

function resetProblemTableRows() {
  problemTableRows.value = []
  localProblemSeq = 0
}

function findProblemRowIndex(row) {
  if (row.id != null) {
    const idx = problemTableRows.value.findIndex((item) => item.id === row.id)
    if (idx >= 0) return idx
  }
  return problemTableRows.value.indexOf(row)
}

async function openProblemDialog(row = null, index = -1) {
  await ensureStandardIndicatorsLoaded()
  problemDialogEditIndex.value = index
  problemDialogForm.value = row ? mapProblemRow(row) : createEmptyProblemRow()
  problemDialogStandardCode.value = resolveStandardIndicatorCode(
    problemDialogForm.value.indicatorCode,
    problemDialogForm.value.indicatorName,
  )
  problemDialogVisible.value = true
}

function resetProblemDialog() {
  problemDialogEditIndex.value = -1
  problemDialogForm.value = createEmptyProblemRow()
  problemDialogStandardCode.value = ''
  problemDialogFormRef.value?.clearValidate?.()
}

async function saveProblemDialog() {
  const formRef = problemDialogFormRef.value
  if (!formRef) return
  const valid = await formRef.validate().catch(() => false)
  if (!valid) return

  problemDialogSaving.value = true
  try {
    const now = nowCrushingDateTime()
    const rowData = {
      ...mapProblemRow(problemDialogForm.value),
      processStage: problemDialogForm.value.processStage || problemDialogForm.value.sourceEvalType,
      createdAt: problemDialogEditIndex.value >= 0
        ? (problemDialogForm.value.createdAt || now)
        : now,
      updatedAt: now,
    }

    if (problemDialogEditIndex.value >= 0) {
      problemTableRows.value[problemDialogEditIndex.value] = rowData
    } else {
      problemTableRows.value.push(rowData)
    }
    problemDialogVisible.value = false
  } finally {
    problemDialogSaving.value = false
  }
}

function removeProblemRow(index) {
  problemTableRows.value.splice(index, 1)
}

async function confirmRemoveProblemRow(row, index) {
  const label = row?.abnormalIndicator || row?.indicatorName || `记录 ${index + 1}`
  try {
    await ElMessageBox.confirm(
      `确定删除问题诊断「${label}」吗？删除后不可恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
    removeProblemRow(index)
  } catch {
    // 用户取消
  }
}

function buildAbnormalLabel(resultRow) {
  const def = EVAL_INDICATOR_DEFS[resultRow.indicatorCode ?? resultRow.IndicatorCode]
  if (!def) return `${resultRow.indicatorName}异常`
  const actual = resultRow.actualValue ?? resultRow.ActualValue
  if (def.higherBetter && def.abnormalLabelLow) return def.abnormalLabelLow
  if (!def.higherBetter && def.abnormalLabelHigh) return def.abnormalLabelHigh
  return `${resultRow.indicatorName}异常`
}

async function syncProblemsFromAbnormalResults() {
  await ensureStandardIndicatorsLoaded()

  const abnormal = scopedEvaluationResults.value.filter(isEvalResultAbnormal)
  if (!abnormal.length) {
    ElMessage.info('当前无「需改进」的异常指标')
    return
  }

  let added = 0
  const now = nowCrushingDateTime()
  for (const r of abnormal) {
    const sampleNo = r.sampleNo ?? ''
    const indicatorName = r.indicatorName ?? ''
    const indicatorCode = r.indicatorCode ?? r.IndicatorCode ?? ''
    const exists = problemTableRows.value.some(
      (p) => p.sampleNo === sampleNo && p.indicatorName === indicatorName,
    )
    if (exists) continue

    const defaults = buildProblemDiagnosisDefaults(indicatorCode, indicatorName)
    const standardCode = resolveStandardIndicatorCode(indicatorCode, indicatorName)
    const standardIndicator = standardCode ? standardIndicatorByCode.value[standardCode] : null
    const abnormalCondition = pickStandardIndicatorField(standardIndicator, 'abnormalCondition')

    problemTableRows.value.push({
      ...createEmptyProblemRow(),
      sourceEvalType: r.sourceEvalType ?? r.processStage,
      sourceEvalId: r.sourceEvalId,
      sampleNo,
      processStage: r.processStage ?? r.sourceEvalType,
      abnormalIndicator: abnormalCondition || buildAbnormalLabel(r),
      indicatorName,
      indicatorCode: indicatorCode || standardCode,
      actualValue: formatEvalActualDisplay(r.actualValue, r.valueUnit),
      compareResult: r.compareResult ?? '',
      ...defaults,
      rectificationStatus: '待处理',
      createdAt: now,
      updatedAt: now,
    })
    added += 1
  }

  if (added > 0) {
    ElMessage.success(`已从异常指标生成 ${added} 条问题诊断，并带入标准指标默认内容`)
  } else {
    ElMessage.info('异常指标均已存在对应问题记录')
  }
}

function resetGeneratedReport() {
  generatedReport.value = null
  generatedReportDetails.value = []
  localReportSeq = 0
}

function initGeneratedReport() {
  const rptList = detail.value?.reports ?? detail.value?.Reports ?? []
  const detailList = detail.value?.reportDetails ?? detail.value?.ReportDetails ?? []
  generatedReport.value = rptList.length ? { ...rptList[0] } : null
  generatedReportDetails.value = detailList.map((row) => ({ ...row }))
}

function buildReportSummary() {
  const resultCount = scopedEvaluationResults.value.length
  const abnormalCount = scopedEvaluationResults.value.filter(isEvalResultAbnormal).length
  const problemCount = scopedProblems.value.length
  const parts = [`共计算 ${resultCount} 项指标`]
  if (abnormalCount) parts.push(`${abnormalCount} 项需改进`)
  if (problemCount) parts.push(`记录 ${problemCount} 条问题诊断与整改措施`)
  return `按任务汇总${parts.join('，')}。`
}

function buildReportDetailsFromData(reportId) {
  const details = []
  let sortNo = 1
  const deviceNameMap = {}
  for (const ev of [...crushingTableData.value, ...screeningTableData.value]) {
    const sn = String(ev.sampleNo ?? '').trim()
    if (sn) deviceNameMap[sn] = ev.deviceName || ev.deviceCode || ''
  }

  const problemByKey = {}
  for (const p of scopedProblems.value) {
    const key = `${p.sampleNo ?? ''}::${p.indicatorName ?? ''}`
    problemByKey[key] = p
  }

  for (const r of scopedEvaluationResults.value) {
    const sampleNo = r.sampleNo ?? ''
    const key = `${sampleNo}::${r.indicatorName ?? ''}`
    const prob = problemByKey[key]
    details.push({
      id: sortNo,
      reportId,
      sourceEvalType: r.sourceEvalType ?? r.processStage,
      sourceEvalId: r.sourceEvalId,
      sampleNo,
      deviceName: deviceNameMap[sampleNo] || '',
      indicatorName: r.indicatorName,
      actualValue: formatEvalActualDisplay(r.actualValue, r.valueUnit) || '—',
      targetValue: r.targetValue || '—',
      compareResult: r.compareResult || '—',
      evaluationConclusion: r.evaluationConclusion || '—',
      problemSummary: prob?.abnormalPhenomenon || (isEvalResultAbnormal(r) ? r.compareResult : '—'),
      measureSummary: prob?.improvementMeasure || '—',
      sortNo: sortNo++,
    })
  }
  return details
}

function generateEvaluationReport() {
  if (!scopedEvaluationResults.value.length) {
    ElMessage.warning('请先完成评价指标计算')
    return
  }

  const t = task.value
  if (!t) {
    ElMessage.warning('请先完善任务信息')
    return
  }

  localReportSeq += 1
  const now = moment()
  const reportId = localReportSeq
  const dateTag = now.format('YYYYMMDD')
  const reportNo = `RPT-${dateTag}-${String(localReportSeq).padStart(3, '0')}`

  generatedReport.value = {
    id: reportId,
    reportNo,
    reportName: t.taskName || `${formatDate(t.periodStart)} 破碎筛分工艺效果评价报告`,
    periodStart: t.periodStart,
    periodEnd: t.periodEnd,
    reportStatus: '草稿',
    generatedBy: t.createdBy || '',
    generatedAt: now.format('YYYY-MM-DD HH:mm:ss'),
    summary: buildReportSummary(),
    remark: '',
  }
  generatedReportDetails.value = buildReportDetailsFromData(reportId)
  ElMessage.success('评价报告已生成')
}

// const onlineData = computed(() => detail.value?.onlineOperationData ?? detail.value?.OnlineOperationData ?? [])
const evaluationResults = computed(() => detail.value?.evaluationResults ?? detail.value?.EvaluationResults ?? [])
const problems = computed(() => detail.value?.problemRectifications ?? detail.value?.ProblemRectifications ?? [])
const reports = computed(() => detail.value?.reports ?? detail.value?.Reports ?? [])
const reportDetails = computed(() => detail.value?.reportDetails ?? detail.value?.ReportDetails ?? [])

// const scopedOnlineData = computed(() =>
//   filterByProcessScope(onlineData.value, currentProcessScope.value, 'sourceEvalType', 'sourceEvalType'),
// )
const computedEvaluationResults = computed(() => computeEvaluationResultsFromData())

const scopedEvaluationResults = computed(() => {
  const source = props.readonly ? evaluationResults.value : computedEvaluationResults.value
  return filterByProcessScope(source, currentProcessScope.value, 'processStage', 'sourceEvalType')
})

const crushingResultBySample = computed(() => {
  const map = {}
  for (const r of scopedEvaluationResults.value) {
    const sample = r.sampleNo ?? r.SampleNo
    if (!sample) continue
    if (!map[sample]) map[sample] = {}
    const code = r.indicatorCode ?? r.IndicatorCode
    const val = r.actualValue ?? r.ActualValue
    if (code === 'CRUSH_EFFICIENCY' && val != null && val !== '') {
      map[sample].crushEfficiencyPct = Number(val)
    }
    if (code === 'FINE_INCREMENT' && val != null && val !== '') {
      map[sample].fineIncrementPct = Number(val)
    }
  }
  return map
})

const screeningResultBySample = computed(() => {
  const map = {}
  for (const r of scopedEvaluationResults.value) {
    const sample = r.sampleNo ?? r.SampleNo
    if (!sample) continue
    if (!map[sample]) map[sample] = {}
    const code = r.indicatorCode ?? r.IndicatorCode
    const val = r.actualValue ?? r.ActualValue
    if (code === 'EPM' && val != null && val !== '') {
      map[sample].epmMm = Number(val)
    }
    if (code === 'SCREEN_EFFICIENCY' && val != null && val !== '') {
      map[sample].screeningEfficiencyPct = Number(val)
    }
  }
  return map
})

const crushingTableData = computed(() => {
  if (props.readonly) {
    const list = detail.value?.crushingEvals ?? detail.value?.CrushingEvals ?? []
    return list.map((row) => mapCrushingEvalRow(row))
  }
  return crushingTableRows.value
})

const scopedProblems = computed(() => {
  const source = props.readonly ? problems.value : problemTableRows.value
  return filterByProcessScope(source, currentProcessScope.value, 'processStage', 'sourceEvalType')
})

const displayReports = computed(() => {
  if (props.readonly) return reports.value ?? []
  return generatedReport.value ? [generatedReport.value] : []
})

const reportPreviewChartGroups = computed(() => {
  evalResultCalcTick.value
  const groups = []

  const indicatorChart = buildIndicatorBarChartConfig(scopedEvaluationResults.value)
  if (indicatorChart) {
    groups.push({
      id: 'eval-indicators',
      title: '指标评价曲线',
      charts: [indicatorChart],
    })
  }

  for (const ev of screeningEvalsForSizeStep.value) {
    const sampleNo = String(ev.sampleNo ?? ev.SampleNo ?? '').trim()
    if (!sampleNo) continue
    const { gammaC, gammaF } = calcScreeningGamma(screeningSizeDetails.value, sampleNo)
    const series = buildScreeningChartSeries(sampleNo, screeningSizeDetails.value, gammaC, gammaF)
    const charts = buildScreeningChartConfigs(series, sampleNo)
    if (charts.length) {
      groups.push({
        id: `screening-${sampleNo}`,
        title: `筛分工艺曲线（${sampleNo}）`,
        charts,
      })
    }
  }

  for (const group of crushingSizeGroups.value) {
    const series = buildCrushingChartSeries(group.sampleNo, crushingSizeDetails.value)
    const chart = buildCrushingChartConfig(series, group.sampleNo)
    if (chart) {
      groups.push({
        id: `crushing-${group.sampleNo}`,
        title: `破碎粒级曲线（${group.sampleNo}）`,
        charts: [chart],
      })
    }
  }

  return groups
})

const hasReportPreviewContent = computed(() =>
  displayReports.value.length > 0
  || scopedEvaluationResults.value.length > 0
  || scopedProblems.value.length > 0
  || reportPreviewChartGroups.value.length > 0,
)

const displayReportDetails = computed(() => {
  const source = props.readonly ? reportDetails.value : generatedReportDetails.value
  return filterByProcessScope(source, currentProcessScope.value, 'sourceEvalType', 'sourceEvalType')
})

const pageTitle = computed(() => {
  if (props.isCreate) return '新增评价任务'
  const t = task.value
  if (!t) return '工艺效果评价填报'
  return t.taskName || t.taskNo || '工艺效果评价填报'
})

const pageSubtitle = computed(() => {
  if (props.isCreate) return `分步填报 · ${currentTaskType.value} · ${currentProcessScope.value}`
  const t = task.value
  if (!t?.taskNo) return '分步查看破碎筛分评价全流程'
  return `${t.taskNo} · ${t.processScope || '破碎+筛分'} · ${t.taskType || '批量评价'}`
})

const reportViewSubtitle = computed(() => {
  const t = task.value
  if (!t) return '—'
  const period = t.periodStart && t.periodEnd
    ? `${formatDate(t.periodStart)} ~ ${formatDate(t.periodEnd)}`
    : ''
  const parts = [t.taskNo, t.taskName, t.processScope, period].filter((v) => v && v !== '—')
  return parts.join(' · ') || '—'
})

function formatDate(val) {
  if (!val) return '—'
  return moment(val).format('YYYY-MM-DD')
}

function formatDateTime(val) {
  if (!val) return '—'
  return moment(val).format('YYYY-MM-DD HH:mm')
}

function formatPct(val, withUnit = true) {
  if (val == null || val === '') return '—'
  const text = Number(val).toFixed(2)
  return withUnit ? `${text}%` : text
}

function formatMm(val) {
  if (val == null || val === '') return '—'
  return `${Number(val).toFixed(2)} mm`
}

function formatNum(val, unit = '') {
  if (val == null || val === '') return '—'
  const text = Number(val).toFixed(2)
  return unit ? `${text} ${unit}` : text
}

function formatSizeBound(val) {
  if (val == null || val === '') return '—'
  return Number(val).toFixed(2)
}

function formatSizeRange(lower, upper) {
  if (lower == null && upper == null) return '—'
  const lo = lower != null ? Number(lower).toFixed(2) : '—'
  const hi = upper != null ? Number(upper).toFixed(2) : '—'
  return `${lo} ~ ${hi}`
}

// function formatParamValue(row) {
//   if (row.parameterValue == null) return '—'
//   const unit = row.parameterUnit ? ` ${row.parameterUnit}` : ''
//   return `${Number(row.parameterValue).toFixed(2)}${unit}`
// }

function formatIndicatorValue(row) {
  if (row.actualValue == null) return '—'
  const unit = row.valueUnit ? ` ${row.valueUnit}` : ''
  return `${Number(row.actualValue).toFixed(2)}${unit}`
}

async function goStep(index) {
  if (index < 0 || index >= steps.value.length) return
  if (canFreeNavigate.value) {
    active.value = index
    return
  }
  if (index <= active.value) {
    active.value = index
    return
  }
  if (index > maxReachedStep.value) return
  const ok = await validateStepsUpTo(index - 1)
  if (!ok) return
  active.value = index
}

async function nextStep() {
  if (canFreeNavigate.value) {
    if (active.value < steps.value.length - 1) active.value += 1
    return
  }
  const ok = await validateStepsUpTo(active.value)
  if (!ok) return
  if (active.value < steps.value.length - 1) {
    active.value += 1
    maxReachedStep.value = Math.max(maxReachedStep.value, active.value)
  }
}

function prevStep() {
  if (active.value > 0) active.value -= 1
}

async function onFinishStep() {
  if (props.readonly) return

  const ok = await validateStepsUpTo(steps.value.length - 1)
  if (!ok) return

  saving.value = true
  try {
    const res = await SaveEvaluationTaskFull(buildEvaluationTaskFullPayload())
    if (res.code === 200) {
      const id = res.data?.Id ?? res.data?.id
      ElMessage.success(res.msg || (props.isCreate ? '保存成功' : '修改成功'))
      emit('success', { id: id != null ? Number(id) : null, isCreate: props.isCreate })
      if (!props.isCreate && id) {
        await loadDetail()
      }
    } else {
      ElMessage.error(res.msg || '保存失败')
    }
  } catch (err) {
    const data = err?.response?.data
    const msg = data?.msg
      || data?.title
      || (typeof data === 'string' ? data : '')
      || err?.message
    ElMessage.error(msg || '保存失败')
  } finally {
    saving.value = false
  }
}

async function validateTaskStep(silent = false) {
  if (props.isCreate && !props.readonly) {
    const valid = await basicFormRef.value?.validate?.().catch(() => false)
    if (!valid) return false
    const start = draftTask.value.periodStart
    const end = draftTask.value.periodEnd
    if (start && end && moment(end).isBefore(moment(start), 'day')) {
      if (!silent) ElMessage.warning('周期结束日期不能早于开始日期')
      return false
    }
    return true
  }
  if (!task.value?.taskName?.trim()) {
    if (!silent) ElMessage.warning('请完善评价任务信息')
    return false
  }
  if (!task.value?.taskType || !task.value?.processScope) {
    if (!silent) ElMessage.warning('请完善任务类型与评价范围')
    return false
  }
  return true
}

function validateStepByKey(stepKey, silent = false) {
  switch (stepKey) {
    case 'task':
      return true
    case 'crushing':
      if (!crushingEvals.value.length) {
        if (!silent) ElMessage.warning('请先录入破碎评价主数据')
        return false
      }
      return true
    case 'crushSize':
      if (!crushingEvals.value.length) {
        if (!silent) ElMessage.warning('请先录入破碎评价主数据')
        return false
      }
      if (!hasFilledCrushingSizeDetails()) {
        if (!silent) ElMessage.warning('请完善破碎粒级明细（入料/排料各粒级质量）')
        return false
      }
      return true
    case 'screening':
      if (!screeningEvals.value.length) {
        if (!silent) ElMessage.warning('请先录入筛分评价主数据')
        return false
      }
      return true
    case 'screenSize':
      if (!screeningEvals.value.length) {
        if (!silent) ElMessage.warning('请先录入筛分评价主数据')
        return false
      }
      return true
    // case 'online':
    //   if (!scopedOnlineData.value.length) {
    //     if (!silent) ElMessage.warning('请先录入在线运行数据')
    //     return false
    //   }
    //   return true
    case 'result':
      if (!scopedEvaluationResults.value.length) {
        if (!silent) ElMessage.warning('请先完成评价指标计算')
        return false
      }
      return true
    case 'problem':
      return true
    case 'report':
      if (!displayReports.value.length) {
        if (!silent) ElMessage.warning('请先生成评价报告')
        return false
      }
      return true
    default:
      return true
  }
}

async function validateStepAt(index, silent = false) {
  const key = steps.value[index]?.key
  if (!key) return true
  if (key === 'task') return validateTaskStep(silent)
  return validateStepByKey(key, silent)
}

async function computeMaxReachedStep() {
  if (canFreeNavigate.value) {
    maxReachedStep.value = Math.max(0, steps.value.length - 1)
    return
  }
  let reached = 0
  for (let i = 0; i < steps.value.length; i++) {
    const ok = await validateStepAt(i, true)
    if (!ok) break
    reached = i
  }
  maxReachedStep.value = reached
}

function applyInitialStep() {
  const key = props.reportOnly ? 'report' : String(props.initialStepKey ?? '').trim()
  if (!key) return
  const index = steps.value.findIndex((item) => item.key === key)
  if (index >= 0) active.value = index
}

async function validateStepsUpTo(index) {
  const last = Math.min(index, steps.value.length - 1)
  for (let i = 0; i <= last; i++) {
    const ok = await validateStepAt(i)
    if (!ok) {
      active.value = i
      return false
    }
  }
  return true
}

function mapCrushingEvalForSave(row) {
  const normalized = normalizeCrushingEvalRow(row)
  return {
    ...normalized,
    id: row.id > 0 ? row.id : null,
    deviceId: row.deviceId ?? null,
    deviceName: String(row.deviceName ?? '').trim() || null,
    evalDate: row.evalDate || null,
    shiftName: row.shiftName || null,
  }
}

function mapScreeningEvalForSave(row) {
  const normalized = normalizeScreeningEvalRow(row)
  return {
    ...normalized,
    id: row.id > 0 ? row.id : null,
    deviceId: row.deviceId ?? null,
    evalDate: row.evalDate || null,
    shiftName: row.shiftName || null,
  }
}

function getFilledScreeningSizeRows() {
  return screeningSizeTableRows.value
    .filter((row) => String(row.sampleNo ?? '').trim() && String(row.materialType ?? '').trim())
    .map(normalizeScreeningSizeRow)
}

function mapEvaluationResultForSave(row) {
  return {
    sourceEvalType: row.sourceEvalType ?? null,
    sourceEvalId: row.sourceEvalId > 0 ? row.sourceEvalId : null,
    sampleNo: row.sampleNo ?? null,
    processStage: row.processStage ?? null,
    deviceId: row.deviceId ?? null,
    indicatorCode: row.indicatorCode ?? null,
    indicatorName: row.indicatorName ?? null,
    actualValue: row.actualValue === '' || row.actualValue == null ? null : Number(row.actualValue),
    targetValue: row.targetValue ?? null,
    valueUnit: row.valueUnit ?? null,
    compareResult: row.compareResult ?? null,
    evaluationConclusion: row.evaluationConclusion ?? null,
    formulaDesc: row.formulaDesc ?? null,
    calculatedAt: row.calculatedAt || moment().format('YYYY-MM-DD HH:mm:ss'),
    remark: row.remark ?? null,
  }
}

function mapProblemForSave(row) {
  const planned = row.plannedFinishDate
  return {
    sourceEvalType: row.sourceEvalType || null,
    sourceEvalId: row.sourceEvalId > 0 ? row.sourceEvalId : null,
    sampleNo: row.sampleNo || null,
    processStage: row.processStage || null,
    abnormalIndicator: row.abnormalIndicator || null,
    indicatorName: row.indicatorName || null,
    actualValue: row.actualValue != null && row.actualValue !== '' ? String(row.actualValue) : null,
    compareResult: row.compareResult || null,
    abnormalPhenomenon: row.abnormalPhenomenon || null,
    possibleReason: row.possibleReason || null,
    checkData: row.checkData || null,
    improvementMeasure: row.improvementMeasure || null,
    expectedEffect: row.expectedEffect || null,
    responsiblePerson: row.responsiblePerson || null,
    plannedFinishDate: planned || null,
    rectificationStatus: row.rectificationStatus || '待处理',
    reviewResult: row.reviewResult || null,
    remark: row.remark || null,
  }
}

function mapReportForSave(row) {
  return {
    reportNo: row.reportNo || null,
    reportName: row.reportName || null,
    periodStart: row.periodStart || null,
    periodEnd: row.periodEnd || null,
    reportStatus: row.reportStatus || '草稿',
    generatedBy: row.generatedBy || null,
    generatedAt: row.generatedAt || null,
    summary: row.summary || null,
    remark: row.remark || null,
  }
}

function mapReportDetailForSave(row) {
  return {
    sourceEvalType: row.sourceEvalType || null,
    sourceEvalId: row.sourceEvalId > 0 ? row.sourceEvalId : null,
    sampleNo: row.sampleNo || null,
    deviceId: row.deviceId ?? null,
    deviceName: row.deviceName || null,
    indicatorName: row.indicatorName || null,
    actualValue: row.actualValue != null && row.actualValue !== '' ? String(row.actualValue) : null,
    targetValue: row.targetValue || null,
    compareResult: row.compareResult || null,
    evaluationConclusion: row.evaluationConclusion || null,
    problemSummary: row.problemSummary || null,
    measureSummary: row.measureSummary || null,
    sortNo: row.sortNo ?? null,
  }
}

function buildEvaluationTaskFullPayload() {
  syncScreeningPerformanceToEvalRows()
  const t = props.isCreate ? draftTask.value : (detail.value?.task ?? detail.value?.Task ?? {})
  const taskId = props.isCreate ? null : (Number(props.taskId) || t.id || null)

  return {
    task: {
      id: taskId > 0 ? taskId : null,
      taskNo: String(t.taskNo ?? '').trim() || null,
      taskName: String(t.taskName ?? '').trim(),
      taskType: t.taskType || '批量评价',
      processScope: t.processScope || '破碎+筛分',
      periodStart: t.periodStart || null,
      periodEnd: t.periodEnd || null,
      taskStatus: t.taskStatus || '进行中',
      createdBy: t.createdBy || null,
      remark: String(t.remark ?? '').trim() || null,
    },
    crushingEvals: crushingTableRows.value
      .filter((row) => String(row.sampleNo ?? '').trim() && String(row.deviceCode ?? '').trim())
      .map(mapCrushingEvalForSave),
    crushingSizeDetails: getFilledCrushingSizeRows(),
    screeningEvals: screeningTableRows.value
      .filter((row) => String(row.sampleNo ?? '').trim() && String(row.deviceCode ?? '').trim())
      .map(mapScreeningEvalForSave),
    screeningSizeDetails: getFilledScreeningSizeRows(),
    onlineOperationData: [],
    evaluationResults: computeEvaluationResultsFromData().map(mapEvaluationResultForSave),
    problemRectifications: problemTableRows.value.map(mapProblemForSave),
    reports: displayReports.value.map(mapReportForSave),
    reportDetails: displayReportDetails.value.map(mapReportDetailForSave),
  }
}

function onTaskMetaChange() {
  syncTaskNameByScope()
}

function syncTaskNameByScope() {
  if (!props.isCreate || props.readonly) return
  const today = moment().format('YYYY-MM-DD')
  const scope = draftTask.value.processScope || '破碎+筛分'
  const type = draftTask.value.taskType || '批量评价'
  draftTask.value.taskName = `${today} ${scope}${type === '单设备评价' ? '单设备' : ''}工艺效果评价`
}

function reconcileActiveStep(prevKey) {
  if (!steps.value.length) {
    active.value = 0
    return
  }
  if (prevKey) {
    const nextIndex = steps.value.findIndex((item) => item.key === prevKey)
    if (nextIndex >= 0) {
      active.value = nextIndex
      return
    }
  }
  if (active.value >= steps.value.length) {
    active.value = steps.value.length - 1
  }
}

async function loadDetail() {
  if (!props.taskId || props.isCreate) return
  loading.value = true
  try {
    const res = await GetEvaluationTaskDetail(props.taskId)
    if (res.code !== 200) {
      ElMessage.error(res.msg || '加载任务详情失败')
      detail.value = null
      return
    }
    detail.value = res.data
    if (!props.readonly) {
      initCrushingTableRows()
      initCrushingSizeTableRows()
      initScreeningTableRows()
      initScreeningSizeTableRows()
      initProblemTableRows()
      initGeneratedReport()
    }
    await computeMaxReachedStep()
    applyInitialStep()
  } catch {
    ElMessage.error('加载任务详情失败')
    detail.value = null
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.taskId, props.isCreate],
  ([id, isCreate]) => {
    active.value = 0
    maxReachedStep.value = 0
    resetCrushingTableRows()
    resetCrushingSizeTableRows()
    resetScreeningTableRows()
    resetScreeningSizeTableRows()
    resetProblemTableRows()
    resetGeneratedReport()
    if (isCreate) {
      draftTask.value = createEmptyTask()
      detail.value = null
      return
    }
    if (id) loadDetail()
    else detail.value = null
  },
  { immediate: true },
)

watch(steps, async (newSteps, oldSteps) => {
  const prevKey = oldSteps?.[active.value]?.key
  reconcileActiveStep(prevKey)
  if (!newSteps.length) {
    active.value = 0
    maxReachedStep.value = 0
    return
  }
  if (canFreeNavigate.value) {
    maxReachedStep.value = newSteps.length - 1
  } else if (props.isCreate) {
    if (maxReachedStep.value >= newSteps.length) {
      maxReachedStep.value = Math.max(0, newSteps.length - 1)
    }
  } else if (detail.value) {
    await computeMaxReachedStep()
  }
  applyInitialStep()
})

onMounted(() => {
  loadEquipmentOptions()
  ensureStandardIndicatorsLoaded()
})

watch(
  () => crushingTableRows.value,
  () => {
    if (!props.readonly) syncCrushingSizeRowsFromEvals()
  },
  { deep: true },
)

watch(
  () => screeningTableRows.value,
  () => {
    if (!props.readonly) syncScreeningSizeRowsFromEvals()
  },
  { deep: true },
)

watch(
  () => screeningSizeTableRows.value,
  () => {
    if (!props.readonly && screeningPerfUsesSizeDetail.value) {
      syncScreeningPerformanceToEvalRows()
    }
  },
  { deep: true },
)

watch(currentStepKey, (key) => {
  if (key === 'screenSize' && !props.readonly) {
    syncScreeningSizeRowsFromEvals()
  }
})
</script>

<style scoped lang="less">
.analyse-page--report-only {
  padding: 0;
  background: #fff;
}

.report-view-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  padding: calc(16 * 100vh / var(--design-h)) calc(24 * 100vw / var(--design-w));
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}

.report-view-header__title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
  line-height: 1.3;
}

.report-view-header__subtitle {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: var(--analyse-font-sm);
  color: var(--analyse-text-secondary);
}

.report-view-header__close {
  flex-shrink: 0;
}

.analyse-layout--report-only {
  flex: 1;
  min-height: 0;
}

.step-main--report-only {
  width: 100%;
  max-width: 100%;
}

.step-card--report-only {
  border: none;
  box-shadow: none;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: transparent;

  :deep(.el-card__body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 0;
  }

  .step-body {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
}

.step-content-pane--report-only {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;

  .step-data-panel {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .step-data-panel__body {
    flex: 1;
    min-height: 0;
    max-height: none;
    overflow: auto;
    padding: calc(16 * 100vh / var(--design-h)) calc(24 * 100vw / var(--design-w));
  }
}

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
  --analyse-sidebar-w: clamp(280px, 28vw, 360px);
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
  :deep(.el-date-editor),
  :deep(.el-select) {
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
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.05);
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
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;

  &:hover {
    border-color: rgba(24, 144, 255, 0.25);
    background: #fafcff;
  }

  &.disabled:hover {
    border-color: var(--analyse-border);
    background: #fafafa;
  }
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
  cursor: not-allowed;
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
  box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.05);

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
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.step-scroll-pane {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.step-content-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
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

  &--wide {
    max-width: 100%;
  }

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__label) {
    font-size: var(--analyse-font);
    color: var(--analyse-text);
    padding-right: calc(12 * 100vw / var(--design-w));
    line-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
  }
}

.basic-form-wrap {
  width: 100%;
  margin: 0 auto;
  padding: calc(18 * 100vh / var(--design-h)) calc(22 * 100vw / var(--design-w));
  background: #fff;
  border-radius: calc(8 * 100vw / var(--design-w));
  border: 1px solid var(--analyse-border);
  box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);

  &--wide {
    width: 100%;
    max-width: calc(820 * 100vw / var(--design-w));
  }
}

.basic-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: calc(24 * 100vw / var(--design-w));
  row-gap: calc(20 * 100vh / var(--design-h));

  &__item--full {
    grid-column: 1 / -1;
  }

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-input),
  :deep(.el-date-editor),
  :deep(.el-select) {
    width: 100%;
  }
}

.step-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(280 * 100vh / var(--design-h));
  padding: calc(32 * 100vh / var(--design-h)) calc(24 * 100vw / var(--design-w));
  background: #fafbfc;
  border: 1px dashed #d9e2ec;
  border-radius: calc(8 * 100vw / var(--design-w));

  &--compact {
    min-height: calc(200 * 100vh / var(--design-h));
    padding: calc(24 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
  }

  &__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: calc(8 * 100vh / var(--design-h));
    text-align: center;
    max-width: calc(420 * 100vw / var(--design-w));
  }

  &__title {
    font-size: var(--analyse-heading-font);
    font-weight: 600;
    color: var(--analyse-text);
  }

  &__desc {
    font-size: var(--analyse-font);
    color: var(--analyse-text-secondary);
    line-height: 1.6;
  }
}

.step-data-panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  min-width: 0;
  max-width: 100%;
  border: 1px solid var(--analyse-border);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    padding: calc(12 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
    background: #fafbfc;
    border-bottom: 1px solid var(--analyse-border);
  }

  &__head-main {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: calc(8 * 100vw / var(--design-w));
  }

  &__title {
    font-size: var(--analyse-heading-font);
    font-weight: 600;
    color: var(--analyse-text);
  }

  &__hint {
    flex-basis: 100%;
    font-size: var(--analyse-font-sm);
    color: var(--analyse-text-secondary);
    line-height: 1.5;
  }

  &__actions {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));

    :deep(.el-button) {
      .app-control-btn();
      margin: 0;
    }
  }

  &__body {
    flex: 1;
    min-height: 0;
    min-width: 0;
    max-width: 100%;
    overflow: auto;
    padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));

    :deep(.el-input),
    :deep(.el-select),
    :deep(.el-date-editor) {
      width: 100%;
    }
  }
}

.step-data-pane {
  flex: 1;
  min-height: calc(480 * 100vh / var(--design-h));

  &--scroll {
    overflow: auto;
    max-width: 100%;
  }
}

.crushing-eval-list {
  display: flex;
  flex-direction: column;
  gap: calc(14 * 100vh / var(--design-h));
}

.crushing-eval-card {
  margin-bottom: 0;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(12 * 100vw / var(--design-w));
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  &__title {
    font-size: var(--analyse-heading-font);
    font-weight: 600;
    color: var(--analyse-text);
  }

  &__actions {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));
  }

  &__perf-gap {
    margin-top: calc(10 * 100vh / var(--design-h));
    padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
    background: #fff7e6;
    border: 1px solid #ffd591;
    color: #ad6800;
    font-size: var(--analyse-font-sm);
    line-height: 1.6;
  }
}

.crushing-eval-descriptions {
  :deep(.el-descriptions__label) {
    font-size: var(--analyse-font-sm);
    color: var(--analyse-text-secondary);
    background: #f5f8fb !important;
  }

  :deep(.el-descriptions__content) {
    font-size: var(--analyse-font);
    color: var(--analyse-text);
  }
}

.crushing-size-list {
  display: flex;
  flex-direction: column;
  gap: calc(14 * 100vh / var(--design-h));
}

.crushing-size-card {
  margin-bottom: 0;

  &__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: calc(12 * 100vw / var(--design-w));
    margin-bottom: calc(10 * 100vh / var(--design-h));
  }

  &__head-main {
    display: flex;
    flex-direction: column;
    gap: calc(4 * 100vh / var(--design-h));
    min-width: 0;
  }

  &__title {
    font-size: var(--analyse-heading-font);
    font-weight: 600;
    color: var(--analyse-text);
  }

  &__meta {
    font-size: var(--analyse-font-sm);
    color: var(--analyse-text-secondary);
  }

  &__actions {
    flex-shrink: 0;
  }
}

.crushing-size-table {
  width: 100%;
}

.screening-perf-calc {
  margin-top: calc(10 * 100vh / var(--design-h));
  padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  border-radius: calc(6 * 100vw / var(--design-w));
  background: #f5f9ff;
  border: 1px solid #d6e4ff;
  font-size: var(--analyse-font-sm);
  line-height: 1.65;
  color: var(--analyse-text);

  &--compact {
    margin-top: calc(8 * 100vh / var(--design-h));
  }

  &--dialog {
    margin-top: calc(12 * 100vh / var(--design-h));
  }

  &__title {
    display: block;
    margin-bottom: calc(6 * 100vh / var(--design-h));
    font-weight: 600;
    color: #096dd9;
  }

  &__row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    margin-top: calc(6 * 100vh / var(--design-h));

    &--formula {
      padding-top: calc(4 * 100vh / var(--design-h));
      border-top: 1px dashed #dbe7f5;
    }
  }

  &__label {
    flex-shrink: 0;
    color: var(--analyse-text-secondary);
    font-weight: 500;
  }

  &__chip {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: calc(2 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
    margin-right: calc(8 * 100vw / var(--design-w));
    padding: calc(2 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    background: #fff;
    border: 1px solid #e8eef4;
  }

  &__sym {
    font-weight: 600;
    color: #096dd9;
  }

  &__name {
    flex-shrink: 0;
    min-width: calc(88 * 100vw / var(--design-w));
    font-weight: 600;
    color: var(--analyse-text);
  }

  &__formula {
    color: var(--analyse-text-secondary);
  }

  &__expr {
    color: #389e0d;
    font-weight: 500;

    &--pending {
      color: #ad6800;
      font-weight: 400;
    }
  }
}

.crushing-size-dialog {
  &__hint {
    margin-bottom: calc(10 * 100vh / var(--design-h));
    padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
    background: var(--analyse-primary-bg);
    color: #096dd9;
    font-size: var(--analyse-font-sm);
    line-height: 1.6;
  }

  &__table {
    width: 100%;
  }

  &__gap,
  &__preview {
    margin-top: calc(10 * 100vh / var(--design-h));
    padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
    font-size: var(--analyse-font-sm);
    line-height: 1.6;
  }

  &__gap {
    background: #fff7e6;
    border: 1px solid #ffd591;
    color: #ad6800;
  }

  &__preview {
    background: var(--analyse-success-bg);
    border: 1px solid #b7eb8f;
    color: #389e0d;
  }
}

.crushing-eval-dialog {
  &__form {
    width: 100%;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 16px;
    row-gap: 16px;

    &-item--full {
      grid-column: 1 / -1;
    }

    :deep(.el-form-item) {
      margin-bottom: 0;
    }

    :deep(.el-form-item__content) {
      min-width: 0;
    }

    :deep(.el-input),
    :deep(.el-date-editor),
    :deep(.el-select) {
      width: 100%;
    }
  }

  &__calc,
  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: calc(8 * 100vh / var(--design-h)) calc(20 * 100vw / var(--design-w));
    margin-top: calc(12 * 100vh / var(--design-h));
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    border-radius: calc(6 * 100vw / var(--design-w));
    font-size: var(--analyse-font-sm);
    line-height: 1.6;
  }

  &__calc {
    background: var(--analyse-primary-bg);
    color: #096dd9;
  }

  &__meta {
    background: #fafbfc;
    color: var(--analyse-text-secondary);
    border: 1px solid var(--analyse-border);

    &--warn {
      background: #fff7e6;
      border-color: #ffd591;
      color: #ad6800;
    }
  }
}

.preview-step {
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));
  align-content: flex-start;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;

  > .preview-section,
  > .report-charts {
    flex: 0 0 auto;
    width: 100%;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }

  :deep(.el-descriptions__label) {
    font-size: var(--analyse-font-sm);
    color: var(--analyse-text-secondary);
    background: #f5f8fb !important;
  }

  :deep(.el-descriptions__content) {
    font-size: var(--analyse-font);
    color: var(--analyse-text);
  }
}

.preview-block {
  padding: calc(4 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w));
  background: #fff;
  border: 1px solid var(--analyse-border);
  border-radius: calc(8 * 100vw / var(--design-w));
  margin-bottom: calc(12 * 100vh / var(--design-h));
}

.preview-section {
  padding: calc(14 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  background: #fff;
  border: 1px solid var(--analyse-border);
  border-radius: calc(8 * 100vw / var(--design-w));
  box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);
  width: 100%;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;

  &__title {
    margin-bottom: calc(12 * 100vh / var(--design-h));
    padding-left: calc(10 * 100vw / var(--design-w));
    border-left: calc(3 * 100vw / var(--design-w)) solid var(--analyse-primary);
    font-size: var(--analyse-heading-font);
    font-weight: 600;
    color: var(--analyse-text);
    line-height: 1.4;
  }

  &__scroll {
    overflow-x: auto;
    width: 100%;

    :deep(.el-table) {
      height: auto !important;
    }

    :deep(.el-table__inner-wrapper) {
      height: auto !important;
    }
  }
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

  .basic-form-wrap,
  .basic-form-wrap--wide {
    width: 100%;
  }
}

.problem-check-data {
  display: flex;
  flex-direction: column;
  gap: calc(10 * 100vh / var(--design-h));
  width: 100%;

  &__block {
    display: flex;
    flex-direction: column;
    gap: calc(4 * 100vh / var(--design-h));
  }

  &__label {
    font-size: var(--analyse-font-sm);
    font-weight: 500;
    color: var(--analyse-text-secondary);
  }

  &__content {
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.6;
    color: var(--analyse-text);

    &--readonly {
      padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
      background: #f5f8fb;
      border: 1px solid var(--analyse-border);
      border-radius: calc(4 * 100vw / var(--design-w));
    }
  }

  &--form {
    width: 100%;
  }
}

.preview-section--report {
  --report-font-size: max(11px, calc(12 * 100vw / var(--design-w)));
  --report-title-font-size: max(13px, calc(14 * 100vw / var(--design-w)));
  min-width: 0;
  padding-left: calc(10 * 100vw / var(--design-w));
  padding-right: calc(10 * 100vw / var(--design-w));

  .preview-section__report-table {
    width: 100%;
    min-width: 0;
    overflow: hidden;
  }
}

.report-table-title {
  margin: 0 0 calc(16 * 100vh / var(--design-h));
  text-align: center;
  font-size: var(--report-title-font-size);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #000;
}

.report-table {
  width: 100%;
  max-width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: var(--report-font-size);
  color: #000;
  box-sizing: border-box;

  td {
    border: 1px solid #000;
    padding: calc(5 * 100vh / var(--design-h)) calc(3 * 100vw / var(--design-w));
    vertical-align: middle;
    line-height: 1.35;
    word-break: break-word;
    overflow-wrap: anywhere;
    text-align: center;
    box-sizing: border-box;
  }

  &--crushing {
    td {
      padding: calc(4 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
    }
  }

  &--datasheet {
    td {
      padding: calc(4 * 100vh / var(--design-h)) calc(2 * 100vw / var(--design-w));
    }
  }

  &__section {
    font-weight: 700;
    background: #f7f7f7;
  }

  &__label {
    font-weight: 600;
    background: #fafafa;

    &[rowspan] {
      vertical-align: middle;
    }
  }

  &__subhead {
    font-weight: 600;
    background: #f5f5f5;
  }

  &__value {
    font-weight: 400;
    background: #fff;

    &--note {
      text-align: left;
    }
  }

  &__index-row td {
    color: #333;
    background: #fff;
  }
}

.report-table-note {
  margin: calc(12 * 100vh / var(--design-h)) 0 0;
  font-size: var(--report-font-size);
  color: #000;
  line-height: 1.6;
  text-align: left;
}
</style>
