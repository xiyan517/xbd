<template>
  <div class="analyse-page">
    <header class="page-header">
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
                disabled: !readonly && !isEditMode && active < index,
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
            <p class="info-text">每步填写完成后可进入下一步</p>
            <p v-if="readonly" class="info-text">查看模式下可自由切换各步骤</p>
            <p v-else-if="isEditMode" class="info-text">修改模式下可自由切换各步骤</p>
          </div>
        </div>
      </aside>

      <main class="step-main">
        <el-card shadow="never" class="step-card">
          <template #header>
            <div class="card-header">
              <div class="card-header__main">
                <div class="card-title">{{ steps[active].title }}</div>
                <div class="card-desc">{{ steps[active].desc }}11</div>
              </div>
            </div>
          </template>

          <div class="step-body">
            <!-- 步骤1：基本信息 -->
            <div v-show="active === 0" class="basic-form-wrap basic-form-wrap--wide">
              <el-form ref="basicFormRef" :model="record" :rules="basicRules" label-width="110px" :disabled="readonly" class="analyse-form analyse-form--wide">
                <div class="basic-form-grid">
                  <div class="basic-form-grid__item">
                    <el-form-item label="检测编号" prop="recordNo">
                      <el-input v-model="record.recordNo" placeholder="留空则系统自动生成" clearable />
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item">
                    <el-form-item label="检测日期" prop="recordDate">
                      <el-date-picker v-model="record.recordDate" type="date" value-format="YYYY-MM-DD" />
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item">
                    <el-form-item label="设备名称" :prop="readonly ? undefined : 'equBaseInfoId'">
                      <span v-if="readonly" class="analyse-form__readonly">{{ record.deviceName || '—' }}</span>
                      <el-select
                        v-else
                        v-model="record.equBaseInfoId"
                        placeholder="请选择设备"
                        filterable
                        clearable
                        :loading="equipmentLoading"
                        @change="onEquipmentChange"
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
                  <div class="basic-form-grid__item">
                    <el-form-item label="设备类型" prop="deviceType">
                      <el-select v-model="record.deviceType" placeholder="请选择设备类型" clearable @change="onDeviceTypeChange">
                        <el-option
                          v-for="item in deviceTypeOptions"
                          :key="item"
                          :label="item"
                          :value="item"
                        />
                      </el-select>
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item">
                    <el-form-item label="设备型号" prop="deviceModel">
                      <el-input v-model="record.deviceModel" placeholder="请输入设备型号/编号" clearable />
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item">
                    <el-form-item label="产品模式" prop="productMode">
                      <el-select v-model="record.productMode" placeholder="请选择" clearable @change="onProductModeChange">
                        <el-option label="二产品" value="二产品" />
                        <el-option label="三产品" value="三产品" />
                      </el-select>
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item basic-form-grid__item--full">
                    <el-form-item label="检测地点" prop="location">
                      <el-input v-model="record.location" placeholder="请输入检测地点" clearable />
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item basic-form-grid__item--full">
                    <el-form-item label="入料煤种" prop="feedCoalType">
                      <el-input v-model="record.feedCoalType" placeholder="请输入入料煤种，如：9#原煤" clearable />
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item basic-form-grid__item--full">
                    <el-form-item label="编制单位" prop="reportOrg">
                      <el-input v-model="record.reportOrg" placeholder="请输入编制单位" clearable />
                    </el-form-item>
                  </div>
                  <div class="basic-form-grid__item basic-form-grid__item--full">
                    <el-form-item label="备注">
                      <el-input v-model="record.remark" type="textarea" :rows="3" placeholder="可选" />
                    </el-form-item>
                  </div>
                </div>
              </el-form>
            </div>

            <!-- 步骤2：设备运行参数 -->
            <div v-show="active === 1" class="operation-param-step">
              <template v-if="hasOperationParamTemplate">
                <div class="step-data-panel">
                  <div class="step-data-panel__head">
                    <div class="step-data-panel__head-main">
                      <span class="step-data-panel__title">{{ operationParamPanelMeta.panelTitle }}</span>
                      <span class="step-data-panel__badge">{{ record.deviceType }}</span>
                    </div>
                    <span class="step-data-panel__hint">给料速度 = 采样总量 ÷ 采样时间（自动计算）</span>
                  </div>
                  <div class="step-data-panel__body">
                    <el-table
                      :data="operationParamTableData"
                      border
                      stripe
                      class="analyse-import-table operation-param-table"
                      :row-class-name="operationParamRowClass"
                    >
                      <el-table-column label="项目参数" min-width="168" align="center">
                        <template #default="{ row }">
                          <div class="op-param-name">
                            <span class="op-param-name__text">{{ row.paramName }}</span>
                            <span v-if="row.computed" class="op-param-tag op-param-tag--calc">自动</span>
                            <span v-else-if="row.readonly" class="op-param-tag op-param-tag--ref">引用</span>
                          </div>
                        </template>
                      </el-table-column>
                      <el-table-column label="数值" min-width="168" align="center">
                        <template #default="{ row }">
                          <span
                            v-if="row.readonly"
                            class="op-param-value op-param-value--readonly"
                          >{{ row.paramValue || '—' }}</span>
                          <span
                            v-else-if="row.computed"
                            class="op-param-value op-param-value--computed"
                          >{{ row.paramValue || '—' }}</span>
                          <el-input
                            v-else
                            v-model="row.paramValue"
                            :disabled="readonly"
                            placeholder="请输入"
                            class="op-param-input"
                          />
                        </template>
                      </el-table-column>
                      <el-table-column label="单位" width="96" align="center">
                        <template #default="{ row }">
                          <span class="op-param-unit">{{ row.paramUnit || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="说明" min-width="240" align="center">
                        <template #default="{ row }">
                          <span class="op-param-desc">{{ row.paramDesc || '—' }}</span>
                        </template>
                      </el-table-column>
                    </el-table>
                  </div>
                </div>
              </template>
              <div v-else class="step-placeholder">
                <div class="step-placeholder__inner">
                  <span class="step-placeholder__title">暂未选择设备类型</span>
                  <span class="step-placeholder__desc">请先在「基本信息」中选择设备类型（五种类型均已支持运行参数填报）</span>
                </div>
              </div>
            </div>

            <!-- 步骤3：产品平衡表 -->
            <div v-show="active === 2" class="product-balance-step">
              <template v-if="hasProductBalanceTemplate">
                <div class="step-data-panel">
                  <div class="step-data-panel__head">
                    <div class="step-data-panel__head-main">
                      <span class="step-data-panel__title">{{ productBalancePanelTitle }}</span>
                      <span class="step-data-panel__badge">{{ record.deviceType }}</span>
                      <span class="step-data-panel__badge step-data-panel__badge--mode">{{ record.productMode || '二产品' }}</span>
                    </div>
                    <span class="step-data-panel__hint">产率% = 各行产量 ÷ 总产量 × 100（自动计算）</span>
                  </div>
                  <div class="step-data-panel__body">
                    <el-table
                      :data="productBalanceTableData"
                      border
                      stripe
                      class="analyse-import-table product-balance-table"
                      :cell-class-name="productBalanceCellClass"
                      :row-class-name="productBalanceRowClass"
                    >
                      <el-table-column label="产品" prop="productName" min-width="120" align="center">
                        <template #default="{ row }">
                          <span class="pb-product-name" :class="{ 'pb-product-name--total': row.isTotal }">{{ row.productName }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="产量" min-width="140" align="center">
                        <template #default="{ row }">
                          <el-input
                            v-if="!row.isTotal"
                            v-model="row.productOutput"
                            :disabled="readonly"
                            placeholder="请输入"
                            class="pb-input"
                            @input="calcProductYieldRates"
                          />
                          <span v-else class="op-param-value op-param-value--computed">{{ row.productOutput || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="产率%" min-width="120" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.productYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="灰分%" min-width="120" align="center">
                        <template #default="{ row }">
                          <el-input
                            v-if="!row.isTotal"
                            v-model="row.ashPct"
                            :disabled="readonly"
                            placeholder="请输入"
                            class="pb-input"
                          />
                          <span v-else class="op-param-value op-param-value--computed">{{ row.ashPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="水分%" min-width="120" align="center">
                        <template #default="{ row }">
                          <el-input
                            v-if="!row.isTotal"
                            v-model="row.moisturePct"
                            :disabled="readonly"
                            placeholder="请输入"
                            class="pb-input"
                          />
                          <span v-else class="op-param-value op-param-value--computed">{{ row.moisturePct || '—' }}</span>
                        </template>
                      </el-table-column>
                    </el-table>
                  </div>
                </div>
              </template>
              <div v-else class="step-placeholder">
                <div class="step-placeholder__inner">
                  <span class="step-placeholder__title">产品平衡表</span>
                  <span class="step-placeholder__desc">请先在「基本信息」中选择设备类型</span>
                </div>
              </div>
            </div>

            <!-- 步骤4：浮沉组成与分配率计算 -->
            <div v-show="active === 3" class="float-sink-step">
              <template v-if="hasFloatSinkTemplate">
                <div class="step-data-panel">
                  <div class="step-data-panel__head">
                    <div class="step-data-panel__head-main">
                      <span class="step-data-panel__title">{{ floatSinkPanelTitle }}</span>
                      <span class="step-data-panel__badge">{{ record.deviceType }}</span>
                      <span class="step-data-panel__badge step-data-panel__badge--mode">{{ record.productMode || '二产品' }}</span>
                    </div>
                    <span v-if="!isThreeProductMode" class="step-data-panel__hint">入料/精煤/重产品产率%、重产品分配率% 自动计算</span>
                    <span v-else class="step-data-panel__hint">入料/精煤/中煤/矸石产率%、第一/第二边界分配率% 自动计算</span>
                  </div>
                  <div class="step-data-panel__body float-sink-step__body">
                    <!-- 二产品：扁平表头 -->
                    <el-table
                      v-if="!isThreeProductMode"
                      :data="floatSinkTableData"
                      border
                      stripe
                      class="analyse-import-table float-sink-table float-sink-table--flat float-sink-table--flat-two"
                      :cell-class-name="floatSinkTwoProductCellClass"
                    >
                      <el-table-column label="密度级" prop="densityLevel" fixed width="96" align="center">
                        <template #default="{ row }">
                          <span class="fs-density">{{ row.densityLevel }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="入料质量" min-width="92" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.feedMass" :disabled="readonly" placeholder="请输入" class="fs-input" @input="calcFloatSinkDerived" />
                        </template>
                      </el-table-column>
                      <el-table-column label="入料产率%" min-width="92" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.feedYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="入料灰分%" min-width="92" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.feedAshPct" :disabled="readonly" placeholder="请输入" class="fs-input" />
                        </template>
                      </el-table-column>
                      <el-table-column label="精煤质量" min-width="92" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.cleanMass" :disabled="readonly" placeholder="请输入" class="fs-input" @input="calcFloatSinkDerived" />
                        </template>
                      </el-table-column>
                      <el-table-column label="精煤产率%" min-width="92" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.cleanYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="精煤灰分%" min-width="92" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.cleanAshPct" :disabled="readonly" placeholder="请输入" class="fs-input" />
                        </template>
                      </el-table-column>
                      <el-table-column label="重产品质量" min-width="92" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.heavyMass" :disabled="readonly" placeholder="请输入" class="fs-input" @input="calcFloatSinkDerived" />
                        </template>
                      </el-table-column>
                      <el-table-column label="重产品产率%" min-width="92" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.heavyYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="重产品灰分%" min-width="92" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.heavyAshPct" :disabled="readonly" placeholder="请输入" class="fs-input" />
                        </template>
                      </el-table-column>
                      <el-table-column label="重产品分配率%" min-width="108" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.partition1Pct || '—' }}</span>
                        </template>
                      </el-table-column>
                    </el-table>

                    <!-- 三产品：扁平表头 -->
                    <el-table
                      v-else
                      :data="floatSinkTableData"
                      border
                      stripe
                      class="analyse-import-table float-sink-table float-sink-table--flat float-sink-table--flat-three"
                      :cell-class-name="floatSinkThreeProductCellClass"
                    >
                      <el-table-column label="密度级" prop="densityLevel" fixed width="96" align="center">
                        <template #default="{ row }">
                          <span class="fs-density">{{ row.densityLevel }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="入料质量" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.feedMass" :disabled="readonly" placeholder="请输入" class="fs-input" @input="calcFloatSinkDerived" />
                        </template>
                      </el-table-column>
                      <el-table-column label="入料产率%" min-width="88" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.feedYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="入料灰分%" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.feedAshPct" :disabled="readonly" placeholder="请输入" class="fs-input" />
                        </template>
                      </el-table-column>
                      <el-table-column label="精煤质量" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.cleanMass" :disabled="readonly" placeholder="请输入" class="fs-input" @input="calcFloatSinkDerived" />
                        </template>
                      </el-table-column>
                      <el-table-column label="精煤产率%" min-width="88" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.cleanYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="精煤灰分%" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.cleanAshPct" :disabled="readonly" placeholder="请输入" class="fs-input" />
                        </template>
                      </el-table-column>
                      <el-table-column label="中煤质量" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.middleMass" :disabled="readonly" placeholder="请输入" class="fs-input" @input="calcFloatSinkDerived" />
                        </template>
                      </el-table-column>
                      <el-table-column label="中煤产率%" min-width="88" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.middleYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="中煤灰分%" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.middleAshPct" :disabled="readonly" placeholder="请输入" class="fs-input" />
                        </template>
                      </el-table-column>
                      <el-table-column label="矸石质量" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.heavyMass" :disabled="readonly" placeholder="请输入" class="fs-input" @input="calcFloatSinkDerived" />
                        </template>
                      </el-table-column>
                      <el-table-column label="矸石产率%" min-width="88" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.heavyYieldPct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="矸石灰分%" min-width="88" align="center">
                        <template #default="{ row }">
                          <el-input v-model="row.heavyAshPct" :disabled="readonly" placeholder="请输入" class="fs-input" />
                        </template>
                      </el-table-column>
                      <el-table-column label="第一边界分配率%" min-width="108" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.partition1Pct || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="第二边界分配率%" min-width="108" align="center">
                        <template #default="{ row }">
                          <span class="op-param-value op-param-value--computed">{{ row.partition2Pct || '—' }}</span>
                        </template>
                      </el-table-column>
                    </el-table>
                  </div>
                </div>
              </template>
              <div v-else class="step-placeholder">
                <div class="step-placeholder__inner">
                  <span class="step-placeholder__title">浮沉组成与分配率</span>
                  <span class="step-placeholder__desc">请先在「基本信息」中选择设备类型</span>
                </div>
              </div>
            </div>

            <!-- 步骤5：评价结果与公式 -->
            <div v-show="active === 4" class="evaluation-step">
              <template v-if="hasTwoProductEvaluationTemplate">
                <div class="step-data-panel">
                  <div class="step-data-panel__head">
                    <div class="step-data-panel__head-main">
                      <span class="step-data-panel__title">{{ evaluationPanelTitle }}</span>
                      <span class="step-data-panel__badge">{{ record.deviceType }}</span>
                      <span class="step-data-panel__badge step-data-panel__badge--mode">{{ record.productMode || '二产品' }}</span>
                    </div>
                    <span class="step-data-panel__hint">浅蓝底为自动计算项；理论指标、错配物及 δ 值需手工录入</span>
                  </div>
                  <div class="step-data-panel__body">
                    <el-table
                      :data="evaluationRows"
                      border
                      stripe
                      class="analyse-import-table evaluation-result-table"
                      :cell-class-name="evaluationCellClass"
                    >
                      <el-table-column label="指标" prop="indicatorName" min-width="200" align="center">
                        <template #default="{ row }">
                          <span class="eval-indicator-name">{{ row.indicatorName }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="录入/计算值" min-width="140" align="center">
                        <template #default="{ row }">
                          <el-input
                            v-if="row.input"
                            v-model="row.indicatorValue"
                            :disabled="readonly"
                            placeholder="请输入"
                            class="eval-input"
                            @input="calcEvaluationDerived"
                          />
                          <span v-else class="op-param-value op-param-value--computed">{{ row.indicatorValue || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="公式" prop="formulaText" min-width="280" align="center">
                        <template #default="{ row }">
                          <span class="eval-formula">{{ row.formulaText || '—' }}</span>
                        </template>
                      </el-table-column>
                      <el-table-column label="说明" prop="indicatorDesc" min-width="240" align="center">
                        <template #default="{ row }">
                          <span class="eval-desc">{{ row.indicatorDesc || '—' }}</span>
                        </template>
                      </el-table-column>
                    </el-table>
                  </div>
                </div>
              </template>
              <div v-else-if="hasEvaluationStepTemplate" class="step-placeholder">
                <div class="step-placeholder__inner">
                  <span class="step-placeholder__title">评价结果与公式</span>
                  <span class="step-placeholder__desc">三产品模式评价指标开发中，请切换为二产品模式</span>
                </div>
              </div>
              <div v-else class="step-placeholder">
                <div class="step-placeholder__inner">
                  <span class="step-placeholder__title">评价结果与公式</span>
                  <span class="step-placeholder__desc">请先在「基本信息」中选择设备类型</span>
                </div>
              </div>
            </div>

            <!-- 步骤6：总览 -->
            <div v-show="active === 5" class="preview-step">
              <el-descriptions title="基本信息" :column="2" border class="preview-block">
                <el-descriptions-item label="检测编号">{{ record.recordNo || '系统自动生成' }}</el-descriptions-item>
                <el-descriptions-item label="检测日期">{{ record.recordDate || '—' }}</el-descriptions-item>
                <el-descriptions-item label="设备名称">{{ record.deviceName || '—' }}</el-descriptions-item>
                <el-descriptions-item label="设备类型">{{ record.deviceType || '—' }}</el-descriptions-item>
                <el-descriptions-item label="设备型号">{{ record.deviceModel || '—' }}</el-descriptions-item>
                <el-descriptions-item label="产品模式">{{ record.productMode || '—' }}</el-descriptions-item>
                <el-descriptions-item label="检测地点">{{ record.location || '—' }}</el-descriptions-item>
                <el-descriptions-item label="入料煤种" :span="2">{{ record.feedCoalType || '—' }}</el-descriptions-item>
                <el-descriptions-item label="编制单位" :span="2">{{ record.reportOrg || '—' }}</el-descriptions-item>
                <el-descriptions-item label="备注" :span="2">{{ record.remark || '—' }}</el-descriptions-item>
              </el-descriptions>

              <div v-if="hasOperationParamTemplate && operationParamPreviewRows.length" class="preview-section">
                <div class="preview-section__title">设备运行参数</div>
                <el-table :data="operationParamPreviewRows" border stripe size="small" class="analyse-import-table">
                  <el-table-column prop="paramName" label="项目" min-width="140" />
                  <el-table-column prop="paramValue" label="数值" min-width="120" />
                  <el-table-column prop="paramUnit" label="单位" width="90" />
                  <el-table-column prop="paramDesc" label="说明" min-width="180" />
                </el-table>
              </div>

              <div v-if="hasProductBalanceTemplate && productBalancePreviewRows.length" class="preview-section">
                <div class="preview-section__title">产品平衡表</div>
                <el-table :data="productBalancePreviewRows" border stripe size="small" class="analyse-import-table">
                  <el-table-column prop="productName" label="产品" min-width="100" />
                  <el-table-column prop="productOutput" label="产量" min-width="100" />
                  <el-table-column prop="productYieldPct" label="产率%" min-width="90" />
                  <el-table-column prop="ashPct" label="灰分%" min-width="90" />
                  <el-table-column prop="moisturePct" label="水分%" min-width="90" />
                </el-table>
              </div>

              <div v-if="hasProductBalanceTemplate && hasProductYieldPiePreview" class="preview-section">
                <div class="preview-section__title">产品产率构成</div>
                <ProductYieldPiePanel
                  ref="productYieldPiePanelRef"
                  :is-three-product="isThreeProductMode"
                  :rows="productYieldPieRows"
                />
              </div>

              <div v-if="hasFloatSinkTemplate && floatSinkPreviewRows.length" class="preview-section">
                <div class="preview-section__title">浮沉组成与分配率</div>
                <div class="preview-section__scroll">
                  <el-table :data="floatSinkPreviewRows" border stripe size="small" class="analyse-import-table float-sink-table">
                    <el-table-column prop="densityLevel" label="密度级" width="96" fixed />
                    <el-table-column prop="feedMass" label="入料质量" min-width="88" />
                    <el-table-column prop="feedYieldPct" label="入料产率%" min-width="88" />
                    <el-table-column prop="feedAshPct" label="入料灰分%" min-width="88" />
                    <el-table-column prop="cleanMass" label="精煤质量" min-width="88" />
                    <el-table-column prop="cleanYieldPct" label="精煤产率%" min-width="88" />
                    <el-table-column prop="cleanAshPct" label="精煤灰分%" min-width="88" />
                    <template v-if="isThreeProductMode">
                      <el-table-column prop="middleMass" label="中煤质量" min-width="88" />
                      <el-table-column prop="middleYieldPct" label="中煤产率%" min-width="88" />
                      <el-table-column prop="middleAshPct" label="中煤灰分%" min-width="88" />
                      <el-table-column prop="heavyMass" label="矸石质量" min-width="88" />
                      <el-table-column prop="heavyYieldPct" label="矸石产率%" min-width="88" />
                      <el-table-column prop="heavyAshPct" label="矸石灰分%" min-width="88" />
                      <el-table-column prop="partition1Pct" label="第一边界分配率%" min-width="110" />
                      <el-table-column prop="partition2Pct" label="第二边界分配率%" min-width="110" />
                    </template>
                    <template v-else>
                      <el-table-column prop="heavyMass" label="重产品质量" min-width="88" />
                      <el-table-column prop="heavyYieldPct" label="重产品产率%" min-width="88" />
                      <el-table-column prop="heavyAshPct" label="重产品灰分%" min-width="88" />
                      <el-table-column prop="partition1Pct" label="重产品分配率%" min-width="110" />
                    </template>
                  </el-table>
                </div>
              </div>

              <div v-if="hasFloatSinkTemplate && hasPartitionCurvePreview" class="preview-section">
                <div class="preview-section__title">分配率曲线</div>
                <PartitionCurvePanel
                  ref="partitionCurvePanelRef"
                  :is-three-product="isThreeProductMode"
                  :rows="partitionCurveRows"
                />
              </div>

              <div v-if="hasTwoProductEvaluationTemplate && evaluationPreviewRows.length" class="preview-section">
                <div class="preview-section__title">评价结果与公式</div>
                <el-table :data="evaluationPreviewRows" border stripe size="small" class="analyse-import-table evaluation-result-table">
                  <el-table-column prop="indicatorName" label="指标" min-width="160" />
                  <el-table-column prop="indicatorValue" label="录入/计算值" min-width="100" />
                  <el-table-column prop="formulaText" label="公式" min-width="200" />
                  <el-table-column prop="indicatorDesc" label="说明" min-width="180" />
                </el-table>
              </div>
            </div>
          </div>

          <footer class="analyse-footer">
            <div class="analyse-footer__steps">
              <el-button v-show="active > 0" @click="prevStep">上一步</el-button>
              <el-button v-show="active < steps.length - 1" type="primary" @click="nextStep">下一步</el-button>
              <el-button v-show="active === steps.length - 1" type="primary" plain @click="generateReport">生成报告</el-button>
              <el-button v-show="!readonly && active === steps.length - 1" type="success" :loading="saving" @click="submitRecord">{{ saveButtonText }}</el-button>
            </div>
            <el-button class="analyse-footer__close" @click="emit('close')">{{ readonly ? '关闭' : '取消' }}</el-button>
          </footer>
        </el-card>
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import moment from 'moment'
import { ElMessage ,ElDescriptions,ElDescriptionsItem } from 'element-plus'
import { GetEquipmentList } from '@/api/equipment'
import { SaveZxRecordFull } from '@/api/productPjfx'
import PartitionCurvePanel from './PartitionCurvePanel.vue'
import ProductYieldPiePanel from './ProductYieldPiePanel.vue'

const props = defineProps({
  readonly: { type: Boolean, default: false },
  initialData: { type: Object, default: null },
})

const emit = defineEmits(['close', 'success', 'report'])

const steps = [
  { title: '基本信息', desc: '填写检测与设备基础信息' },
  { title: '设备运行参数', desc: '录入设备运行参数' },
  { title: '产品平衡表', desc: '填写各产品产量与灰分' },
  { title: '浮沉组成与分配率', desc: '浮沉数据及分配率计算' },
  { title: '评价结果与公式', desc: '工艺性能评价指标' },
  { title: '总览', desc: '预览全部填报数据' },
]

const active = ref(0)
const saving = ref(false)
const basicFormRef = ref()
const equipmentLoading = ref(false)
const equipmentOptions = ref([])

const deviceTypeOptions = [
  '二产品重介',
  '三产品重介',
  '跳汰机',
  '螺旋摇床',
  '干法重选',
]

const operationParamRows = ref([])

function createTwoProductHeavyMediumParams() {
  return [
    { paramName: '入料粒度范围', paramUnit: 'mm', paramDesc: '例: 50-0.5', paramValue: '', required: true },
    { paramName: '采样总量', paramUnit: 't', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '采样时间', paramUnit: 'h', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '给料速度', paramUnit: 't/h', paramDesc: '自动计算', paramValue: '', computed: true },
    { paramName: '悬浮液/介质密度', paramUnit: 'g/cm³', paramDesc: '设备运行参数', paramValue: '', required: true, numeric: true },
    { paramName: '入料压力', paramUnit: 'MPa', paramDesc: '旋流器填写；浅槽可留空', paramValue: '', required: false, numeric: true },
  ]
}

function createThreeProductHeavyMediumParams() {
  return [
    { paramName: '入料粒度范围', paramUnit: 'mm', paramDesc: '例: 50-0.25', paramValue: '', required: true },
    { paramName: '采样总量', paramUnit: 't', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '采样时间', paramUnit: 'h', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '给料速度', paramUnit: 't/h', paramDesc: '自动计算', paramValue: '', computed: true },
    { paramName: '一段介质密度', paramUnit: 'g/cm³', paramDesc: '精煤/中煤边界', paramValue: '', required: true, numeric: true },
    { paramName: '二段介质密度', paramUnit: 'g/cm³', paramDesc: '中煤/矸石边界', paramValue: '', required: true, numeric: true },
    { paramName: '入料压力', paramUnit: 'MPa', paramDesc: '设备运行参数', paramValue: '', required: false, numeric: true },
  ]
}

function createJigParams() {
  return [
    { paramName: '入料粒度范围', paramUnit: 'mm', paramDesc: '例: 80-0.5', paramValue: '', required: true },
    { paramName: '采样总量', paramUnit: 't', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '采样时间', paramUnit: 'h', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '给料速度', paramUnit: 't/h', paramDesc: '自动计算', paramValue: '', computed: true },
    { paramName: '床层厚度', paramUnit: 'mm', paramDesc: '设备运行参数', paramValue: '', required: true, numeric: true },
    { paramName: '风量/风压', paramUnit: 'MPa', paramDesc: '设备运行参数', paramValue: '', required: true },
    { paramName: '用水量', paramUnit: 'm³/h', paramDesc: '设备运行参数', paramValue: '', required: true, numeric: true },
    { paramName: '跳汰频率', paramUnit: '次/min', paramDesc: '设备运行参数', paramValue: '', required: true, numeric: true },
    { paramName: '排料制度', paramUnit: '', paramDesc: '如连续排料', paramValue: '', required: true },
  ]
}

function createSpiralShakingTableParams() {
  return [
    { paramName: '入料粒度范围', paramUnit: 'mm', paramDesc: '例: 3-0.1', paramValue: '', required: true },
    { paramName: '采样总量', paramUnit: 't', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '采样时间', paramUnit: 'h', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '给料速度', paramUnit: 't/h', paramDesc: '自动计算', paramValue: '', computed: true },
    { paramName: '入料浓度', paramUnit: '%', paramDesc: '矿浆浓度', paramValue: '', required: true, numeric: true },
    { paramName: '矿浆量', paramUnit: 'm³/h', paramDesc: '设备运行参数', paramValue: '', required: true, numeric: true },
    { paramName: '冲洗水量', paramUnit: 'm³/h', paramDesc: '螺旋/摇床相关', paramValue: '', required: true, numeric: true },
  ]
}

function createDryGravitySeparationParams() {
  return [
    { paramName: '入料粒度范围', paramUnit: 'mm', paramDesc: '例: 80-6', paramValue: '', required: true },
    { paramName: '采样总量', paramUnit: 't', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '采样时间', paramUnit: 'h', paramDesc: '用于计算给料速度', paramValue: '', required: true, numeric: true },
    { paramName: '给料速度', paramUnit: 't/h', paramDesc: '自动计算', paramValue: '', computed: true },
    { paramName: '入料外在水分', paramUnit: '%', paramDesc: '干法分选需重点记录', paramValue: '', required: true, numeric: true },
    { paramName: '风量/风压', paramUnit: 'm³/h', paramDesc: '设备运行参数', paramValue: '', required: true, numeric: true },
    { paramName: '振动频率', paramUnit: 'Hz', paramDesc: '设备运行参数', paramValue: '', required: true, numeric: true },
    { paramName: '床层/倾角', paramUnit: '', paramDesc: '如倾角6°', paramValue: '', required: true },
  ]
}

const operationParamDeviceConfig = {
  二产品重介: {
    panelTitle: '二产品重介运行参数',
    deviceNameDesc: '如重介浅槽、二产品重介旋流器',
    createParams: createTwoProductHeavyMediumParams,
  },
  三产品重介: {
    panelTitle: '三产品重介运行参数',
    deviceNameDesc: '如三产品重介旋流器',
    createParams: createThreeProductHeavyMediumParams,
  },
  跳汰机: {
    panelTitle: '跳汰机运行参数',
    deviceNameDesc: '如块煤跳汰机、末煤跳汰机',
    createParams: createJigParams,
  },
  螺旋摇床: {
    panelTitle: '螺旋摇床运行参数',
    deviceNameDesc: '螺旋分选机、摇床等细粒重选设备',
    createParams: createSpiralShakingTableParams,
  },
  干法重选: {
    panelTitle: '干法重选运行参数',
    deviceNameDesc: '复合式干选、风力重选等',
    createParams: createDryGravitySeparationParams,
  },
}

const productBalanceRows = ref([])

function createTwoProductBalanceRows() {
  return [
    { productName: '精煤', productOutput: '', productYieldPct: '', ashPct: '', moisturePct: '' },
    { productName: '矸石/尾煤', productOutput: '', productYieldPct: '', ashPct: '', moisturePct: '' },
  ]
}

function createThreeProductBalanceRows() {
  return [
    { productName: '精煤', productOutput: '', productYieldPct: '', ashPct: '', moisturePct: '' },
    { productName: '中煤', productOutput: '', productYieldPct: '', ashPct: '', moisturePct: '' },
    { productName: '矸石', productOutput: '', productYieldPct: '', ashPct: '', moisturePct: '' },
  ]
}

function createProductBalanceRowsByMode() {
  return record.productMode === '三产品' ? createThreeProductBalanceRows() : createTwoProductBalanceRows()
}

const hasProductBalanceTemplate = computed(() => !!operationParamDeviceConfig[record.deviceType])

const productBalancePanelTitle = computed(() => {
  const map = {
    二产品重介: '二产品重介产品平衡表',
    三产品重介: '三产品重介产品平衡表',
    跳汰机: '跳汰机产品平衡表',
    螺旋摇床: '螺旋摇床产品平衡表',
    干法重选: '干法重选产品平衡表',
  }
  return map[record.deviceType] || '产品平衡表'
})

function initProductBalances() {
  if (!hasProductBalanceTemplate.value) {
    productBalanceRows.value = []
    return
  }
  productBalanceRows.value = createProductBalanceRowsByMode()
  calcProductYieldRates()
}

function calcProductYieldRates() {
  const total = productBalanceRows.value.reduce((sum, row) => {
    const n = Number(row.productOutput)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
  for (const row of productBalanceRows.value) {
    const out = Number(row.productOutput)
    if (Number.isFinite(out) && total > 0) {
      row.productYieldPct = String(Math.round((out / total) * 10000) / 100)
    } else {
      row.productYieldPct = ''
    }
  }
}

const productBalanceTotalOutput = computed(() =>
  productBalanceRows.value.reduce((sum, row) => {
    const n = Number(row.productOutput)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0),
)

function calcWeightedPct(field) {
  const totalOutput = productBalanceTotalOutput.value
  if (totalOutput <= 0) return ''
  let weightedSum = 0
  let hasValue = false
  for (const row of productBalanceRows.value) {
    const out = Number(row.productOutput)
    const val = Number(row[field])
    if (Number.isFinite(out) && out > 0 && Number.isFinite(val)) {
      weightedSum += out * val
      hasValue = true
    }
  }
  if (!hasValue) return ''
  return String(Math.round((weightedSum / totalOutput) * 100) / 100)
}

const productBalanceTotalRow = computed(() => {
  const totalOutput = productBalanceTotalOutput.value
  const yieldTotal = productBalanceRows.value.reduce((sum, row) => {
    const n = Number(row.productYieldPct)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
  return {
    productName: '合计',
    productOutput: totalOutput > 0 ? String(Math.round(totalOutput * 100) / 100) : '',
    productYieldPct: yieldTotal > 0 ? String(Math.round(yieldTotal * 100) / 100) : '',
    ashPct: calcWeightedPct('ashPct'),
    moisturePct: calcWeightedPct('moisturePct'),
    isTotal: true,
  }
})

const productBalanceTableData = computed(() => [
  ...productBalanceRows.value,
  productBalanceTotalRow.value,
])

const productBalancePreviewRows = computed(() =>
  productBalanceTableData.value
    .filter((row) => {
      if (row.isTotal) return productBalanceTotalOutput.value > 0
      return (
        String(row.productOutput ?? '').trim()
        || String(row.ashPct ?? '').trim()
        || String(row.moisturePct ?? '').trim()
      )
    })
    .map((row) => ({
      productName: row.productName,
      productOutput: row.productOutput || '—',
      productYieldPct: row.productYieldPct || '—',
      ashPct: row.ashPct || '—',
      moisturePct: row.moisturePct || '—',
    })),
)

const productYieldPieRows = computed(() =>
  productBalanceRows.value.map((row) => ({
    productName: row.productName,
    productYieldPct: row.productYieldPct,
  })),
)

const hasProductYieldPiePreview = computed(() =>
  productYieldPieRows.value.some((row) => {
    const n = Number(row.productYieldPct)
    return Number.isFinite(n) && n > 0
  }),
)

const productYieldPiePanelRef = ref(null)

function productBalanceCellClass({ row, column }) {
  if (row?.isTotal) return 'pb-cell--total'
  const label = column?.label
  if (label === '产率%') return 'pb-cell--computed'
  return ''
}

function productBalanceRowClass({ row }) {
  return row?.isTotal ? 'pb-row--total' : ''
}

const FLOAT_SINK_DENSITY_LEVELS = [
  '<1.30',
  '1.30-1.40',
  '1.40-1.50',
  '1.50-1.60',
  '1.60-1.70',
  '1.70-1.80',
  '1.80-2.00',
  '>2.00',
]

const floatSinkRows = ref([])

const hasFloatSinkTemplate = computed(() => !!operationParamDeviceConfig[record.deviceType])

const isThreeProductMode = computed(() => record.productMode === '三产品')

const floatSinkPanelTitle = computed(() => {
  const map = {
    二产品重介: '二产品重介浮沉组成与分配率',
    三产品重介: '三产品重介浮沉组成与分配率',
    跳汰机: '跳汰机浮沉组成与分配率',
    螺旋摇床: '螺旋摇床浮沉组成与分配率',
    干法重选: '干法重选浮沉组成与分配率',
  }
  return map[record.deviceType] || '浮沉组成与分配率'
})

function createFloatSinkRows() {
  return FLOAT_SINK_DENSITY_LEVELS.map((densityLevel) => ({
    densityLevel,
    feedMass: '',
    feedYieldPct: '',
    feedAshPct: '',
    cleanMass: '',
    cleanYieldPct: '',
    cleanAshPct: '',
    middleMass: '',
    middleYieldPct: '',
    middleAshPct: '',
    heavyMass: '',
    heavyYieldPct: '',
    heavyAshPct: '',
    partition1Pct: '',
    partition2Pct: '',
  }))
}

function initFloatSinkRows() {
  if (hasFloatSinkTemplate.value) {
    floatSinkRows.value = createFloatSinkRows()
    calcFloatSinkDerived()
  } else {
    floatSinkRows.value = []
  }
}

function sumFloatSinkField(rows, field) {
  return rows.reduce((sum, row) => {
    const n = Number(row[field])
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
}

function calcFloatSinkGroupYield(rows, massField, yieldField) {
  const total = sumFloatSinkField(rows, massField)
  for (const row of rows) {
      const mass = Number(row[massField])
      if (Number.isFinite(mass) && total > 0) {
      row[yieldField] = String(Math.round((mass / total) * 10000) / 100)
    } else {
      row[yieldField] = ''
    }
  }
}

function calcPartitionPct(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) return ''
  return String(Math.round((numerator / denominator) * 10000) / 100)
}

function calcFloatSinkDerived() {
  const rows = floatSinkRows.value
  if (!rows.length) return
  calcFloatSinkGroupYield(rows, 'feedMass', 'feedYieldPct')
  calcFloatSinkGroupYield(rows, 'cleanMass', 'cleanYieldPct')
  calcFloatSinkGroupYield(rows, 'middleMass', 'middleYieldPct')
  calcFloatSinkGroupYield(rows, 'heavyMass', 'heavyYieldPct')
  if (isThreeProductMode.value) {
    calcThreeProductPartitionRates(rows)
  } else {
    calcTwoProductPartitionRates(rows)
  }
}

function calcTwoProductPartitionRates(rows) {
  for (const row of rows) {
    const clean = Number(row.cleanMass)
    const heavy = Number(row.heavyMass)
    row.partition1Pct = calcPartitionPct(heavy, clean + heavy)
  }
}

function calcThreeProductPartitionRates(rows) {
  for (const row of rows) {
    const clean = Number(row.cleanMass)
    const middle = Number(row.middleMass)
    const heavy = Number(row.heavyMass)
    row.partition1Pct = calcPartitionPct(middle, clean + middle)
    row.partition2Pct = calcPartitionPct(heavy, middle + heavy)
  }
}

const floatSinkTableData = computed(() => floatSinkRows.value)

const floatSinkPreviewRows = computed(() =>
  floatSinkRows.value
    .filter((row) =>
      String(row.feedMass ?? '').trim()
      || String(row.cleanMass ?? '').trim()
      || String(row.heavyMass ?? '').trim(),
    )
    .map((row) => ({
      densityLevel: row.densityLevel,
      feedMass: row.feedMass || '—',
      feedYieldPct: row.feedYieldPct || '—',
      feedAshPct: row.feedAshPct || '—',
      cleanMass: row.cleanMass || '—',
      cleanYieldPct: row.cleanYieldPct || '—',
      cleanAshPct: row.cleanAshPct || '—',
      middleMass: row.middleMass || '—',
      middleYieldPct: row.middleYieldPct || '—',
      middleAshPct: row.middleAshPct || '—',
      heavyMass: row.heavyMass || '—',
      heavyYieldPct: row.heavyYieldPct || '—',
      heavyAshPct: row.heavyAshPct || '—',
      partition1Pct: row.partition1Pct || '—',
      partition2Pct: row.partition2Pct || '—',
    })),
)

const partitionCurveRows = computed(() =>
  floatSinkRows.value.map((row) => ({
    densityLevel: row.densityLevel,
    partition1Pct: row.partition1Pct,
    partition2Pct: row.partition2Pct,
  })),
)

const partitionCurvePanelRef = ref(null)

const hasPartitionCurvePreview = computed(() =>
  partitionCurveRows.value.some((row) => {
    const p1 = Number(row.partition1Pct)
    const p2 = Number(row.partition2Pct)
    return Number.isFinite(p1) || (isThreeProductMode.value && Number.isFinite(p2))
  }),
)

const FLOAT_SINK_TWO_PRODUCT_COMPUTED_LABELS = new Set([
  '入料产率%',
  '精煤产率%',
  '重产品产率%',
  '重产品分配率%',
])

function floatSinkTwoProductCellClass({ column }) {
  const label = column?.label || ''
  if (FLOAT_SINK_TWO_PRODUCT_COMPUTED_LABELS.has(label)) return 'fs-cell--computed'
  return ''
}

const FLOAT_SINK_THREE_PRODUCT_COMPUTED_LABELS = new Set([
  '入料产率%',
  '精煤产率%',
  '中煤产率%',
  '矸石产率%',
  '第一边界分配率%',
  '第二边界分配率%',
])

function floatSinkThreeProductCellClass({ column }) {
  const label = column?.label || ''
  if (FLOAT_SINK_THREE_PRODUCT_COMPUTED_LABELS.has(label)) return 'fs-cell--computed'
  return ''
}

const evaluationRows = ref([])

const BOUNDARY_EVAL_KEYS = new Set(['delta_25', 'delta_50', 'delta_75', 'ep', 'imperfection'])

const hasEvaluationStepTemplate = computed(() => !!operationParamDeviceConfig[record.deviceType])

const hasTwoProductEvaluationTemplate = computed(
  () => hasEvaluationStepTemplate.value && !isThreeProductMode.value,
)

const evaluationPanelTitle = computed(() => {
  const map = {
    二产品重介: '二产品重介评价结果与公式',
    三产品重介: '三产品重介评价结果与公式',
    跳汰机: '跳汰机评价结果与公式',
    螺旋摇床: '螺旋摇床评价结果与公式',
    干法重选: '干法重选评价结果与公式',
  }
  return map[record.deviceType] || '评价结果与公式'
})

const evaluationPreviewRows = computed(() =>
  evaluationRows.value.map((row) => ({
    indicatorName: row.indicatorName,
    indicatorValue: row.indicatorValue || '—',
    formulaText: row.formulaText || '—',
    indicatorDesc: row.indicatorDesc || '—',
  })),
)

function createTwoProductEvaluationRows() {
  return [
    {
      key: 'gamma_c',
      indicatorName: '实际精煤产率 γc',
      indicatorValue: '',
      formulaText: 'γc = 精煤量 / 产品总量 × 100%',
      indicatorDesc: '来自产品平衡表',
      computed: true,
      input: false,
    },
    {
      key: 'gamma_t',
      indicatorName: '理论精煤产率 γt',
      indicatorValue: '',
      formulaText: '',
      // indicatorDesc: '由入料可选性曲线取得，需要手工录入',
      indicatorDesc: '--',
      computed: false,
      input: true,
    },
    {
      key: 'eta',
      indicatorName: '数量效率 η',
      indicatorValue: '',
      formulaText: 'η = γc / γt × 100%',
      indicatorDesc: '越接近 100% 越好',
      computed: true,
      input: false,
    },
    {
      key: 'ash_c',
      indicatorName: '实际精煤灰分 Ac',
      indicatorValue: '',
      formulaText: '',
      indicatorDesc: '产品化验值，来自产品平衡表',
      computed: true,
      input: false,
    },
    {
      key: 'ash_t',
      indicatorName: '理论精煤灰分 At',
      indicatorValue: '',
      formulaText: '',
      // indicatorDesc: '由入料可选性曲线取得，黄色单元格录入',
      indicatorDesc: '--',
      computed: false,
      input: true,
    },
    {
      key: 'delta_a',
      indicatorName: '灰分误差 ΔA',
      indicatorValue: '',
      formulaText: 'ΔA = Ac - At',
      indicatorDesc: '越接近 0 越好',
      computed: true,
      input: false,
    },
    {
      key: 'low_misplaced',
      indicatorName: '低密度物误入重产品质量',
      indicatorValue: '',
      formulaText: '',
      indicatorDesc: '--',
      // indicatorDesc: '黄色单元格录入或由错配物曲线读取',
      computed: false,
      input: true,
    },
    {
      key: 'high_misplaced',
      indicatorName: '高密度物误入轻产品质量',
      indicatorValue: '',
      formulaText: '',
      // indicatorDesc: '黄色单元格录入或由错配物曲线读取',
      indicatorDesc: '--',
      computed: false,
      input: true,
    },
    {
      key: 'total_misplaced',
      indicatorName: '总错配物含量',
      indicatorValue: '',
      formulaText: 'M错配 = (低密度误入重产品 + 高密度误入轻产品) / 入料总量',
      indicatorDesc: '越低越好',
      computed: true,
      input: false,
    },
    {
      key: 'near_density',
      indicatorName: '邻近密度物含量 N',
      indicatorValue: '',
      formulaText: 'N = δ50 ± 0.1 密度范围产率',
      indicatorDesc: '--',
      computed: false,
      input: true,
    },
    {
      key: 'delta_25',
      indicatorName: 'δ25',
      indicatorValue: '',
      formulaText: '',
      indicatorDesc: '--',
      // indicatorDesc: '由分配曲线读取',
      computed: false,
      input: true,
    },
    {
      key: 'delta_50',
      indicatorName: 'δ50',
      indicatorValue: '',
      formulaText: '',
      indicatorDesc: '分选密度',
      computed: false,
      input: true,
    },
    {
      key: 'delta_75',
      indicatorName: 'δ75',
      indicatorValue: '',
      formulaText: '',
      indicatorDesc: '--',
      // indicatorDesc: '由分配曲线读取',
      computed: false,
      input: true,
    },
    {
      key: 'ep',
      indicatorName: '可能偏差 Ep',
      indicatorValue: '',
      formulaText: 'Ep = (δ75 - δ25) / 2',
      indicatorDesc: '越小分选越精确',
      computed: true,
      input: false,
    },
    {
      key: 'imperfection',
      indicatorName: '不完善度 I',
      indicatorValue: '',
      formulaText: 'I = Ep / (δ50 - 1)',
      indicatorDesc: '用于相对比较评价',
      computed: true,
      input: false,
    },
  ]
}

function getEvalRow(key) {
  return evaluationRows.value.find((row) => row.key === key)
}

function formatEvalNum(value) {
  if (!Number.isFinite(value)) return ''
  return String(Math.round(value * 100) / 100)
}

function toEvalNum(value) {
  if (value === '' || value == null) return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

function initEvaluationRows() {
  if (!hasTwoProductEvaluationTemplate.value) {
    evaluationRows.value = []
    return
  }
  evaluationRows.value = createTwoProductEvaluationRows()
  calcEvaluationDerived()
}

function calcEvaluationDerived() {
  if (!hasTwoProductEvaluationTemplate.value || !evaluationRows.value.length) return

  const cleanBalance = productBalanceRows.value.find((row) => row.productName === '精煤')
  const gammaC = getEvalRow('gamma_c')
  const ashC = getEvalRow('ash_c')
  if (gammaC) {
    gammaC.indicatorValue = cleanBalance?.productYieldPct != null && cleanBalance?.productYieldPct !== ''
      ? String(cleanBalance.productYieldPct)
      : ''
  }
  if (ashC) {
    ashC.indicatorValue = cleanBalance?.ashPct != null && cleanBalance?.ashPct !== ''
      ? String(cleanBalance.ashPct)
      : ''
  }

  const gammaCNum = Number(gammaC?.indicatorValue)
  const gammaT = Number(getEvalRow('gamma_t')?.indicatorValue)
  const eta = getEvalRow('eta')
  if (eta) {
    if (Number.isFinite(gammaCNum) && Number.isFinite(gammaT) && gammaT > 0) {
      eta.indicatorValue = formatEvalNum((gammaCNum / gammaT) * 100)
    } else {
      eta.indicatorValue = ''
    }
  }

  const ashCNum = Number(ashC?.indicatorValue)
  const ashT = Number(getEvalRow('ash_t')?.indicatorValue)
  const deltaA = getEvalRow('delta_a')
  if (deltaA) {
    if (Number.isFinite(ashCNum) && Number.isFinite(ashT)) {
      deltaA.indicatorValue = formatEvalNum(ashCNum - ashT)
    } else {
      deltaA.indicatorValue = ''
    }
  }

  const low = Number(getEvalRow('low_misplaced')?.indicatorValue)
  const high = Number(getEvalRow('high_misplaced')?.indicatorValue)
  const feedTotal = sumFloatSinkField(floatSinkRows.value, 'feedMass') || productBalanceTotalOutput.value
  const totalMis = getEvalRow('total_misplaced')
  if (totalMis) {
    if (Number.isFinite(low) && Number.isFinite(high) && feedTotal > 0) {
      totalMis.indicatorValue = formatEvalNum(((low + high) / feedTotal) * 100)
    } else {
      totalMis.indicatorValue = ''
    }
  }

  const d25 = Number(getEvalRow('delta_25')?.indicatorValue)
  const d50 = Number(getEvalRow('delta_50')?.indicatorValue)
  const d75 = Number(getEvalRow('delta_75')?.indicatorValue)
  const ep = getEvalRow('ep')
  if (ep) {
    if (Number.isFinite(d25) && Number.isFinite(d75)) {
      ep.indicatorValue = formatEvalNum((d75 - d25) / 2)
    } else {
      ep.indicatorValue = ''
    }
  }

  const epNum = Number(ep?.indicatorValue)
  const imperfection = getEvalRow('imperfection')
  if (imperfection) {
    if (Number.isFinite(epNum) && Number.isFinite(d50) && d50 !== 1) {
      imperfection.indicatorValue = formatEvalNum(epNum / (d50 - 1))
    } else {
      imperfection.indicatorValue = ''
    }
  }
}

function evaluationCellClass({ row, column }) {
  if (column?.label === '录入/计算值' && row.computed) return 'eval-cell--computed'
  return ''
}

function applyEvaluationFromData(data) {
  if (!hasTwoProductEvaluationTemplate.value || !evaluationRows.value.length) return

  const list = data?.evaluationResults ?? data?.EvaluationResults
  if (Array.isArray(list)) {
    for (const row of evaluationRows.value) {
      if (row.computed || BOUNDARY_EVAL_KEYS.has(row.key)) continue
      const found = list.find((item) => (item.indicatorName ?? item.IndicatorName) === row.indicatorName)
      if (found) {
        const raw = found.indicatorValue ?? found.IndicatorValue ?? ''
        row.indicatorValue = raw === '' ? '' : String(raw)
      }
    }
  }

  const boundaries = data?.boundaryEvaluations ?? data?.BoundaryEvaluations
  const boundary = Array.isArray(boundaries)
    ? boundaries.find((item) => Number(item.boundaryNo ?? item.BoundaryNo) === 1) || boundaries[0]
    : null
  if (boundary) {
    const map = {
      delta_25: boundary.delta25 ?? boundary.Delta25,
      delta_50: boundary.delta50 ?? boundary.Delta50,
      delta_75: boundary.delta75 ?? boundary.Delta75,
    }
    for (const [key, val] of Object.entries(map)) {
      const row = getEvalRow(key)
      if (row && val != null && val !== '') row.indicatorValue = String(val)
    }
  }

  calcEvaluationDerived()
}

function validateEvaluationStep() {
  if (!hasTwoProductEvaluationTemplate.value) return true
  calcEvaluationDerived()
  for (const row of evaluationRows.value) {
    if (!row.input) continue
    if (!String(row.indicatorValue ?? '').trim()) {
      ElMessage.warning(`请填写「${row.indicatorName}」`)
      return false
    }
    if (!Number.isFinite(Number(row.indicatorValue))) {
      ElMessage.warning(`「${row.indicatorName}」须为有效数值`)
      return false
    }
  }
  const gammaT = Number(getEvalRow('gamma_t')?.indicatorValue)
  if (!Number.isFinite(gammaT) || gammaT <= 0) {
    ElMessage.warning('理论精煤产率 γt 须大于 0')
    return false
  }
  const d50 = Number(getEvalRow('delta_50')?.indicatorValue)
  if (Number.isFinite(d50) && d50 === 1) {
    ElMessage.warning('δ50 不能等于 1，无法计算不完善度 I')
    return false
  }
  return true
}

function toPayloadString(value) {
  if (value === '' || value == null) return undefined
  return String(value)
}

function buildEvaluationResultsPayload() {
  if (!hasTwoProductEvaluationTemplate.value) return []
  calcEvaluationDerived()
  return evaluationRows.value
    .filter((row) => !BOUNDARY_EVAL_KEYS.has(row.key))
    .map((row) => ({
      indicatorName: row.indicatorName,
      indicatorValue: toPayloadString(row.indicatorValue),
      indicatorValueNum: toEvalNum(row.indicatorValue),
      formulaText: row.formulaText || undefined,
      indicatorDesc: row.indicatorDesc || undefined,
    }))
}

function buildBoundaryEvaluationsPayload() {
  if (!hasTwoProductEvaluationTemplate.value) return []
  calcEvaluationDerived()
  return [{
    boundaryNo: 1,
    boundaryName: '二产品分选边界',
    delta25: toEvalNum(getEvalRow('delta_25')?.indicatorValue),
    delta50: toEvalNum(getEvalRow('delta_50')?.indicatorValue),
    delta75: toEvalNum(getEvalRow('delta_75')?.indicatorValue),
    ep: toEvalNum(getEvalRow('ep')?.indicatorValue),
    imperfection: toEvalNum(getEvalRow('imperfection')?.indicatorValue),
  }]
}

function toFloatSinkNumber(value) {
  if (value === '' || value == null) return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

function toPayloadInt(value) {
  if (value === '' || value == null) return undefined
  const n = Number(value)
  if (!Number.isFinite(n)) return undefined
  return Math.trunc(n)
}

function toPayloadLong(value) {
  if (value === '' || value == null) return undefined
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return undefined
  return Math.trunc(n)
}

function applyFloatSinkFromData(data) {
  const list = data?.floatSinkCompositions ?? data?.FloatSinkCompositions
  const partitions = data?.partitionResults ?? data?.PartitionResults
  if (!hasFloatSinkTemplate.value) return
  if (!Array.isArray(list) || !list.length) return
  for (const row of floatSinkRows.value) {
    const found = list.find((item) => (item.densityLevel ?? item.DensityLevel) === row.densityLevel)
    if (!found) continue
    row.feedMass = found.feedMass ?? found.FeedMass ?? ''
    row.feedYieldPct = found.feedYieldPct ?? found.FeedYieldPct ?? ''
    row.feedAshPct = found.feedAshPct ?? found.FeedAshPct ?? ''
    row.cleanMass = found.cleanMass ?? found.CleanMass ?? ''
    row.cleanYieldPct = found.cleanYieldPct ?? found.CleanYieldPct ?? ''
    row.cleanAshPct = found.cleanAshPct ?? found.CleanAshPct ?? ''
    row.middleMass = found.middleMass ?? found.MiddleMass ?? ''
    row.middleYieldPct = found.middleYieldPct ?? found.MiddleYieldPct ?? ''
    row.middleAshPct = found.middleAshPct ?? found.MiddleAshPct ?? ''
    row.heavyMass = found.heavyMass ?? found.HeavyMass ?? ''
    row.heavyYieldPct = found.heavyYieldPct ?? found.HeavyYieldPct ?? ''
    row.heavyAshPct = found.heavyAshPct ?? found.HeavyAshPct ?? ''
  }
  if (Array.isArray(partitions)) {
    for (const row of floatSinkRows.value) {
      const level = row.densityLevel
      const p1 = partitions.find((item) =>
        (item.densityLevel ?? item.DensityLevel) === level
        && Number(item.boundaryNo ?? item.BoundaryNo) === 1,
      )
      const p2 = partitions.find((item) =>
        (item.densityLevel ?? item.DensityLevel) === level
        && Number(item.boundaryNo ?? item.BoundaryNo) === 2,
      )
      row.partition1Pct = p1?.partitionPct ?? p1?.PartitionPct ?? ''
      row.partition2Pct = p2?.partitionPct ?? p2?.PartitionPct ?? ''
    }
  }
  calcFloatSinkDerived()
}

const hasOperationParamTemplate = computed(() => !!operationParamDeviceConfig[record.deviceType])

const operationParamPanelMeta = computed(() => operationParamDeviceConfig[record.deviceType] || {})

function initOperationParamsForDeviceType() {
  const config = operationParamDeviceConfig[record.deviceType]
  if (config) {
    operationParamRows.value = config.createParams()
    calcFeedRate()
  } else {
    operationParamRows.value = []
  }
}

function getOpParam(paramName) {
  return operationParamRows.value.find((row) => row.paramName === paramName)
}

function calcFeedRate() {
  const totalRow = getOpParam('采样总量')
  const timeRow = getOpParam('采样时间')
  const rateRow = getOpParam('给料速度')
  if (!totalRow || !timeRow || !rateRow) return
  const total = Number(totalRow.paramValue)
  const time = Number(timeRow.paramValue)
  if (Number.isFinite(total) && Number.isFinite(time) && time > 0) {
    rateRow.paramValue = String(Math.round((total / time) * 100) / 100)
  } else {
    rateRow.paramValue = ''
  }
}

const operationParamTableData = computed(() => {
  const config = operationParamDeviceConfig[record.deviceType]
  if (!config) return []
  return [
    {
      paramName: '设备名称',
      paramValue: record.deviceName,
      paramUnit: '',
      paramDesc: config.deviceNameDesc,
      readonly: true,
    },
    {
      paramName: '设备型号/编号',
      paramValue: record.deviceModel,
      paramUnit: '',
      paramDesc: '',
      readonly: true,
    },
    ...operationParamRows.value,
  ]
})

const operationParamPreviewRows = computed(() =>
  operationParamTableData.value.filter((row) => row.paramValue !== '' && row.paramValue != null),
)

function operationParamRowClass({ row }) {
  if (row.computed) return 'op-param-row--computed'
  if (row.readonly) return 'op-param-row--readonly'
  return ''
}

const record = reactive(createRecord())

const basicRules = {
  recordDate: [{ required: true, message: '请选择检测日期', trigger: 'change' }],
  equBaseInfoId: [{ required: true, message: '请选择设备名称', trigger: 'change' }],
  deviceType: [{ required: true, message: '请选择设备类型', trigger: 'change' }],
  feedCoalType: [{ required: true, message: '请输入入料煤种', trigger: 'blur' }],
}

const progressPercent = computed(() => {
  if (steps.length <= 1) return 100
  return Math.round((active.value / (steps.length - 1)) * 100)
})

const isEditMode = computed(() => !props.readonly && !!record.id)

const pageTitle = computed(() => {
  if (props.readonly) return '查看报告'
  if (isEditMode.value) return '修改评定记录'
  return '重选设备工艺性能评定填报'
})

const pageSubtitle = computed(() => {
  if (props.readonly) return '浏览各步骤已填报的数据'
  if (isEditMode.value) return '已从总览进入，可切换步骤修改后保存'
  return '按步骤填写基本信息、运行参数、产品平衡及评价结果'
})

const saveButtonText = computed(() => (isEditMode.value ? '保存修改' : '保存'))

function createRecord() {
  return {
    id: null,
    recordNo: '',
    recordDate: moment().format('YYYY-MM-DD'),
    equBaseInfoId: null,
    deviceName: '',
    deviceType: '',
    deviceModel: '',
    productMode: '二产品',
    location: '',
    feedCoalType: '',
    reportOrg: '',
    remark: '',
  }
}

function applyInitialData(data) {
  if (!data) {
    Object.assign(record, createRecord())
    initOperationParamsForDeviceType()
    initProductBalances()
    initFloatSinkRows()
    initEvaluationRows()
    active.value = 0
    return
  }
  const r = data.record || data.Record || data
  Object.assign(record, {
    id: toPayloadLong(r.id ?? r.Id) ?? null,
    recordNo: r.recordNo ?? r.RecordNo ?? '',
    recordDate: r.recordDate ? moment(r.recordDate).format('YYYY-MM-DD') : (r.RecordDate ? moment(r.RecordDate).format('YYYY-MM-DD') : ''),
    equBaseInfoId: toPayloadInt(r.equBaseInfoId ?? r.EquBaseInfoId) ?? null,
    deviceName: r.deviceName ?? r.DeviceName ?? '',
    deviceType: r.deviceType ?? r.DeviceType ?? '',
    deviceModel: r.deviceModel ?? r.DeviceModel ?? '',
    productMode: r.productMode ?? r.ProductMode ?? '二产品',
    location: r.location ?? r.Location ?? '',
    feedCoalType: r.feedCoalType ?? r.FeedCoalType ?? r.reportName ?? r.ReportName ?? '',
    reportOrg: r.reportOrg ?? r.ReportOrg ?? '',
    remark: r.remark ?? r.Remark ?? '',
  })
  initOperationParamsForDeviceType()
  initProductBalances()
  initFloatSinkRows()
  initEvaluationRows()
  applyOperationParamsFromData(data)
  applyProductBalancesFromData(data)
  applyFloatSinkFromData(data)
  applyEvaluationFromData(data)
  active.value = record.id ? steps.length - 1 : 0
}

function applyProductBalancesFromData(data) {
  const list = data?.productBalances ?? data?.ProductBalances
  if (!Array.isArray(list) || !hasProductBalanceTemplate.value) return
  for (const row of productBalanceRows.value) {
    const found = list.find((item) => (item.productName ?? item.ProductName) === row.productName)
    if (!found) continue
    row.productOutput = found.productOutput ?? found.ProductOutput ?? ''
    row.productYieldPct = found.productYieldPct ?? found.ProductYieldPct ?? ''
    row.ashPct = found.ashPct ?? found.AshPct ?? ''
    row.moisturePct = found.moisturePct ?? found.MoisturePct ?? ''
  }
  calcProductYieldRates()
}

function applyOperationParamsFromData(data) {
  const list = data?.operationParams ?? data?.OperationParams
  if (!Array.isArray(list) || !operationParamDeviceConfig[record.deviceType]) return
  for (const row of operationParamRows.value) {
    const found = list.find((item) => (item.paramName ?? item.ParamName) === row.paramName)
    if (found) row.paramValue = found.paramValue ?? found.ParamValue ?? ''
  }
  calcFeedRate()
}

watch(() => props.initialData, (val) => applyInitialData(val), { immediate: true })

watch(active, (step) => {
  if (step === steps.length - 1) {
    calcProductYieldRates()
    calcFloatSinkDerived()
    nextTick(() => {
      productYieldPiePanelRef.value?.renderChart?.()
      partitionCurvePanelRef.value?.renderChart?.()
    })
  }
})

watch(operationParamRows, () => {
  calcFeedRate()
}, { deep: true })

watch(productBalanceRows, () => {
  calcProductYieldRates()
  calcEvaluationDerived()
}, { deep: true })

watch(floatSinkRows, () => {
  calcFloatSinkDerived()
  calcEvaluationDerived()
}, { deep: true })

function syncProductModeForDeviceType() {
  if (record.deviceType === '三产品重介') {
    record.productMode = '三产品'
  } else if (record.deviceType === '二产品重介' || record.deviceType === '干法重选') {
    record.productMode = '二产品'
  } else if (!record.productMode) {
    record.productMode = '二产品'
  }
}

function onDeviceTypeChange() {
  syncProductModeForDeviceType()
  initOperationParamsForDeviceType()
  initProductBalances()
  initFloatSinkRows()
  initEvaluationRows()
}

function onProductModeChange() {
  if (hasProductBalanceTemplate.value) {
    initProductBalances()
  }
  if (hasFloatSinkTemplate.value) {
    initFloatSinkRows()
  }
  initEvaluationRows()
}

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
    localAddress: String(row?.LocalAddress ?? row?.localAddress ?? '').trim(),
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
  } catch {
    ElMessage.error('获取设备列表失败')
    equipmentOptions.value = []
  } finally {
    equipmentLoading.value = false
  }
}

function onEquipmentChange(id) {
  const option = equipmentOptions.value.find((item) => item.value === id)
  if (!option) {
    record.deviceName = ''
    record.deviceModel = ''
    return
  }
  record.deviceName = option.name
  record.deviceModel = option.code
  if (!record.location && option.localAddress) {
    record.location = option.localAddress
  }
}

onMounted(() => {
  loadEquipmentOptions()
})

function goStep(index) {
  if (props.readonly || isEditMode.value) {
    active.value = index
    return
  }
  if (index <= active.value) active.value = index
}

async function nextStep() {
  if (active.value === 0 && !props.readonly) {
    const ok = await validateBasicStep()
    if (!ok) return
  }
  if (active.value === 1 && !props.readonly) {
    calcFeedRate()
    const ok = validateOperationStep()
    if (!ok) return
  }
  if (active.value === 2 && !props.readonly) {
    calcProductYieldRates()
    const ok = validateProductBalanceStep()
    if (!ok) return
  }
  if (active.value === 3 && !props.readonly) {
    calcFloatSinkDerived()
    const ok = validateFloatSinkStep()
    if (!ok) return
  }
  if (active.value === 4 && !props.readonly) {
    calcEvaluationDerived()
    const ok = validateEvaluationStep()
    if (!ok) return
  }
  if (active.value < steps.length - 1) active.value += 1
}

function prevStep() {
  if (active.value > 0) active.value -= 1
}

async function validateBasicStep() {
  const valid = await basicFormRef.value?.validate?.().catch(() => false)
  return !!valid
}

function validateOperationStep() {
  if (!operationParamDeviceConfig[record.deviceType]) {
    ElMessage.warning('请先在基本信息中选择已配置运行参数模板的设备类型')
    active.value = 0
    return false
  }
  for (const row of operationParamRows.value) {
    if (row.computed || !row.required) continue
    if (!String(row.paramValue ?? '').trim()) {
      ElMessage.warning(`请填写${row.paramName}`)
      return false
    }
  }
  return true
}

function validateProductBalanceStep() {
  if (!hasProductBalanceTemplate.value) {
    return true
  }
  calcProductYieldRates()
  for (const row of productBalanceRows.value) {
    if (!String(row.productOutput ?? '').trim()) {
      ElMessage.warning(`请填写「${row.productName}」产量`)
      return false
    }
    const out = Number(row.productOutput)
    if (!Number.isFinite(out) || out < 0) {
      ElMessage.warning(`「${row.productName}」产量须为有效数值`)
      return false
    }
    if (!String(row.ashPct ?? '').trim()) {
      ElMessage.warning(`请填写「${row.productName}」灰分%`)
      return false
    }
    if (!Number.isFinite(Number(row.ashPct))) {
      ElMessage.warning(`「${row.productName}」灰分%须为有效数值`)
      return false
    }
    if (!String(row.moisturePct ?? '').trim()) {
      ElMessage.warning(`请填写「${row.productName}」水分%`)
      return false
    }
    if (!Number.isFinite(Number(row.moisturePct))) {
      ElMessage.warning(`「${row.productName}」水分%须为有效数值`)
      return false
    }
  }
  if (productBalanceTotalOutput.value <= 0) {
    ElMessage.warning('产品总产量须大于 0')
    return false
  }
  return true
}

function validateFloatSinkStep() {
  if (!hasFloatSinkTemplate.value) return true
  calcFloatSinkDerived()
  const heavyLabel = isThreeProductMode.value ? '矸石' : '重产品'
  const requiredGroups = [
    ['feedMass', 'feedAshPct', '入料'],
    ['cleanMass', 'cleanAshPct', '精煤'],
    ['heavyMass', 'heavyAshPct', heavyLabel],
  ]
  if (isThreeProductMode.value) {
    requiredGroups.splice(2, 0, ['middleMass', 'middleAshPct', '中煤'])
  }
  for (const row of floatSinkRows.value) {
    for (const [massField, ashField, label] of requiredGroups) {
      if (!String(row[massField] ?? '').trim()) {
        ElMessage.warning(`请填写密度级「${row.densityLevel}」${label}质量`)
        return false
      }
      if (!Number.isFinite(Number(row[massField]))) {
        ElMessage.warning(`密度级「${row.densityLevel}」${label}质量须为有效数值`)
        return false
      }
      if (!String(row[ashField] ?? '').trim()) {
        ElMessage.warning(`请填写密度级「${row.densityLevel}」${label}灰分%`)
        return false
      }
      if (!Number.isFinite(Number(row[ashField]))) {
        ElMessage.warning(`密度级「${row.densityLevel}」${label}灰分%须为有效数值`)
        return false
      }
    }
  }
  return true
}

function buildRecordPayload() {
  const payload = {
    recordNo: record.recordNo?.trim() || undefined,
    recordDate: record.recordDate || undefined,
    equBaseInfoId: toPayloadInt(record.equBaseInfoId),
    deviceName: record.deviceName?.trim() || undefined,
    deviceType: record.deviceType || undefined,
    deviceModel: record.deviceModel?.trim() || undefined,
    productMode: record.productMode || undefined,
    location: record.location?.trim() || undefined,
    feedCoalType: record.feedCoalType?.trim() || undefined,
    reportOrg: record.reportOrg?.trim() || undefined,
    remark: record.remark?.trim() || undefined,
  }
  const id = toPayloadLong(record.id)
  if (id) payload.id = id
  return payload
}

function buildOperationParamsPayload() {
  if (!operationParamDeviceConfig[record.deviceType]) return []
  calcFeedRate()
  return operationParamRows.value
    .filter((row) => String(row.paramValue ?? '').trim())
    .map((row) => ({
      paramName: row.paramName,
      paramValue: String(row.paramValue).trim(),
      paramUnit: row.paramUnit || undefined,
      paramDesc: row.paramDesc || undefined,
    }))
}

function buildProductBalancesPayload() {
  if (!hasProductBalanceTemplate.value) return []
  calcProductYieldRates()
  return productBalanceRows.value.map((row) => ({
    productName: row.productName,
    productOutput: toFloatSinkNumber(row.productOutput),
    productYieldPct: toFloatSinkNumber(row.productYieldPct),
    ashPct: toFloatSinkNumber(row.ashPct),
    moisturePct: toFloatSinkNumber(row.moisturePct),
  }))
}

function buildFloatSinkCompositionsPayload() {
  if (!hasFloatSinkTemplate.value) return []
  calcFloatSinkDerived()
  return floatSinkRows.value.map((row) => ({
    densityLevel: row.densityLevel,
    feedMass: toFloatSinkNumber(row.feedMass),
    feedYieldPct: toFloatSinkNumber(row.feedYieldPct),
    feedAshPct: toFloatSinkNumber(row.feedAshPct),
    cleanMass: toFloatSinkNumber(row.cleanMass),
    cleanYieldPct: toFloatSinkNumber(row.cleanYieldPct),
    cleanAshPct: toFloatSinkNumber(row.cleanAshPct),
    middleMass: isThreeProductMode.value ? toFloatSinkNumber(row.middleMass) : undefined,
    middleYieldPct: isThreeProductMode.value ? toFloatSinkNumber(row.middleYieldPct) : undefined,
    middleAshPct: isThreeProductMode.value ? toFloatSinkNumber(row.middleAshPct) : undefined,
    heavyMass: toFloatSinkNumber(row.heavyMass),
    heavyYieldPct: toFloatSinkNumber(row.heavyYieldPct),
    heavyAshPct: toFloatSinkNumber(row.heavyAshPct),
  }))
}

function buildPartitionResultsPayload() {
  if (!hasFloatSinkTemplate.value) return []
  const results = []
  for (const row of floatSinkRows.value) {
    if (String(row.partition1Pct ?? '').trim()) {
      results.push({
        boundaryNo: 1,
        boundaryName: isThreeProductMode.value ? '第一边界' : '重产品分配率',
        densityLevel: row.densityLevel,
        partitionPct: toFloatSinkNumber(row.partition1Pct),
      })
    }
    if (isThreeProductMode.value && String(row.partition2Pct ?? '').trim()) {
      results.push({
        boundaryNo: 2,
        boundaryName: '第二边界',
        densityLevel: row.densityLevel,
        partitionPct: toFloatSinkNumber(row.partition2Pct),
      })
    }
  }
  return results
}

function buildFullPayload() {
  return {
    record: buildRecordPayload(),
    operationParams: buildOperationParamsPayload(),
    productBalances: buildProductBalancesPayload(),
    floatSinkCompositions: buildFloatSinkCompositionsPayload(),
    partitionResults: buildPartitionResultsPayload(),
    evaluationResults: buildEvaluationResultsPayload(),
    boundaryEvaluations: buildBoundaryEvaluationsPayload(),
  }
}

function prepareReportData() {
  if (operationParamDeviceConfig[record.deviceType]) {
    calcFeedRate()
  }
  if (hasProductBalanceTemplate.value) {
    calcProductYieldRates()
  }
  if (hasFloatSinkTemplate.value) {
    calcFloatSinkDerived()
  }
  if (hasTwoProductEvaluationTemplate.value) {
    calcEvaluationDerived()
  }
  return buildFullPayload()
}

function generateReport() {
  if (!record.deviceType) {
    ElMessage.warning('请先填写基本信息并选择设备类型')
    active.value = 0
    return
  }
  emit('report', prepareReportData())
}

async function submitRecord() {
  const basicOk = await validateBasicStep()
  if (!basicOk) {
    active.value = 0
    return
  }
  if (operationParamDeviceConfig[record.deviceType]) {
    calcFeedRate()
    const opOk = validateOperationStep()
    if (!opOk) {
      active.value = 1
      return
    }
  }
  if (hasProductBalanceTemplate.value) {
    calcProductYieldRates()
    const pbOk = validateProductBalanceStep()
    if (!pbOk) {
      active.value = 2
      return
    }
  }
  if (hasFloatSinkTemplate.value) {
    calcFloatSinkDerived()
    const fsOk = validateFloatSinkStep()
    if (!fsOk) {
      active.value = 3
      return
    }
  }
  if (hasTwoProductEvaluationTemplate.value) {
    calcEvaluationDerived()
    const evalOk = validateEvaluationStep()
    if (!evalOk) {
      active.value = 4
      return
    }
  }
  saving.value = true
  try {
    const res = await SaveZxRecordFull(buildFullPayload())
    if (res.code === 200) {
      const id = res.data?.Id ?? res.data?.id
      if (id) record.id = toPayloadLong(id) ?? record.id
      ElMessage.success(res.msg || (isEditMode.value ? '修改成功' : '保存成功'))
      emit('success')
      emit('close')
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
  --analyse-date-width: max(140px, calc(140 * 100vw / var(--design-w)));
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

  &:not(.disabled):hover {
    border-color: rgba(24, 144, 255, 0.25);
    background: #fafcff;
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

  :deep(.el-table .el-input__wrapper),
  :deep(.el-table .el-input-number .el-input__wrapper) {
    box-shadow: none;
    background: transparent;
    padding-left: 0;
    padding-right: 0;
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

  &__readonly {
    display: inline-flex;
    align-items: center;
    min-height: max(var(--app-control-input-min-height-px), var(--app-control-input-height));
    font-size: var(--analyse-font);
    color: var(--analyse-text);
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
  border: 1px solid var(--analyse-border);
  border-radius: calc(8 * 100vw / var(--design-w));
  background: #fff;
  overflow: hidden;
  box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    background: linear-gradient(180deg, #fafbfc 0%, #f5f8fb 100%);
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

  &__badge {
    display: inline-flex;
    align-items: center;
    padding: 0 calc(10 * 100vw / var(--design-w));
    height: calc(24 * 100vh / var(--design-h));
    min-height: 22px;
    border-radius: calc(12 * 100vw / var(--design-w));
    font-size: var(--analyse-font-sm);
    color: #096dd9;
    background: var(--analyse-primary-bg);
    border: 1px solid rgba(24, 144, 255, 0.18);

    &--mode {
      color: #389e0d;
      background: var(--analyse-success-bg);
      border-color: rgba(82, 196, 26, 0.22);
    }
  }

  &__hint {
    font-size: var(--analyse-font-sm);
    color: var(--analyse-text-secondary);
  }

  &__body {
    padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
  }
}

.operation-param-table {
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }
}

.op-param-name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(6 * 100vw / var(--design-w));

  &__text {
    font-weight: 500;
    color: var(--analyse-text);
  }
}

.op-param-tag {
  display: inline-flex;
  align-items: center;
  padding: 0 calc(6 * 100vw / var(--design-w));
  height: calc(20 * 100vh / var(--design-h));
  min-height: 18px;
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: max(11px, calc(11 * 100vw / var(--design-w)));
  line-height: 1;
  font-weight: 500;

  &--calc {
    color: #096dd9;
    background: rgba(24, 144, 255, 0.1);
  }

  &--ref {
    color: #606266;
    background: #f0f2f5;
  }
}

.op-param-value {
  display: inline-block;
  min-height: calc(28 * 100vh / var(--design-h));
  line-height: calc(28 * 100vh / var(--design-h));
  color: var(--analyse-text);

  &--readonly {
    color: #606266;
  }

  &--computed {
    font-weight: 600;
    color: #096dd9;
  }
}

.op-param-unit {
  display: inline-block;
  padding: calc(2 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  border-radius: calc(4 * 100vw / var(--design-w));
  font-size: var(--analyse-font-sm);
  color: #606266;
  background: #f5f8fb;
}

.op-param-desc {
  color: var(--analyse-text-secondary);
  font-size: var(--analyse-font-sm);
  line-height: 1.55;
}

.operation-param-step {
  min-height: 0;

  :deep(.el-table .el-input.op-param-input .el-input__wrapper) {
    background: #fff;
    box-shadow: 0 0 0 1px #dcdfe6 inset;
    padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    transition: box-shadow 0.2s;

    &:hover {
      box-shadow: 0 0 0 1px #c0c4cc inset;
    }

    &.is-focus {
      box-shadow: 0 0 0 1px var(--analyse-primary) inset;
    }
  }

  :deep(.el-table__body tr.op-param-row--computed > td.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table--striped .el-table__body tr.op-param-row--computed.el-table__row--striped > td.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table__body tr.op-param-row--readonly > td.el-table__cell) {
    background-color: #f5f8fb !important;
  }

  :deep(.el-table--striped .el-table__body tr.op-param-row--readonly.el-table__row--striped > td.el-table__cell) {
    background-color: #f5f8fb !important;
  }
}

.product-balance-step {
  min-height: 0;

  :deep(.el-table .el-input.pb-input .el-input__wrapper) {
    background: #fff;
    box-shadow: 0 0 0 1px #dcdfe6 inset;
    padding: calc(4 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    transition: box-shadow 0.2s;

    &:hover {
      box-shadow: 0 0 0 1px #c0c4cc inset;
    }

    &.is-focus {
      box-shadow: 0 0 0 1px var(--analyse-primary) inset;
    }
  }

  :deep(.el-table__body td.pb-cell--computed.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.pb-cell--computed.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table__body tr.pb-row--total > td.el-table__cell) {
    background-color: #f0f7ff !important;
    font-weight: 600;
  }

  :deep(.el-table--striped .el-table__body tr.pb-row--total.el-table__row--striped > td.el-table__cell) {
    background-color: #f0f7ff !important;
  }

  :deep(.el-table__body td.pb-cell--total.el-table__cell) {
    background-color: #f0f7ff !important;
  }
}

.product-balance-table {
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }
}

.pb-product-name {
  font-weight: 500;
  color: var(--analyse-text);

  &--total {
    font-weight: 600;
  }
}

.float-sink-step {
  min-height: 0;

  &__body {
    overflow-x: auto;
  }

  :deep(.el-table .el-input.fs-input .el-input__wrapper) {
    background: #fff;
    box-shadow: 0 0 0 1px #dcdfe6 inset;
    padding: calc(4 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    border-radius: calc(4 * 100vw / var(--design-w));
    transition: box-shadow 0.2s;

    &:hover {
      box-shadow: 0 0 0 1px #c0c4cc inset;
    }

    &.is-focus {
      box-shadow: 0 0 0 1px var(--analyse-primary) inset;
    }
  }

  :deep(.el-table__body td.fs-cell--input.el-table__cell) {
    background-color: #fff9e6 !important;
  }

  :deep(.el-table__body td.fs-cell--feed.el-table__cell) {
    background-color: #fff9e6 !important;
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.fs-cell--feed.el-table__cell) {
    background-color: #fff9e6 !important;
  }

  :deep(.el-table__body td.fs-cell--product.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.fs-cell--product.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.fs-cell--input.el-table__cell) {
    background-color: #fff9e6 !important;
  }

  :deep(.el-table__body td.fs-cell--computed.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.fs-cell--computed.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table__header th.el-table__cell) {
    background: #f5f8fb !important;
    color: #606266;
    font-weight: 600;
    border-bottom: 1px solid var(--analyse-border);
  }

  :deep(.el-table__header th.el-table__cell .cell) {
    color: #606266;
  }
}

.float-sink-table {
  min-width: max(100%, calc(980 * 100vw / var(--design-w)));
  border-radius: calc(6 * 100vw / var(--design-w));
  overflow: hidden;

  &--flat {
    min-width: max(100%, calc(1100 * 100vw / var(--design-w)));

    &-two {
      :deep(.el-table__body td.fs-cell--computed.el-table__cell) {
        background-color: #e8f4ff !important;
      }

      :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.fs-cell--computed.el-table__cell) {
        background-color: #e8f4ff !important;
      }
    }

    &-three {
      min-width: max(100%, calc(1480 * 100vw / var(--design-w)));

      :deep(.el-table__body td.fs-cell--computed.el-table__cell) {
        background-color: #e8f4ff !important;
      }

      :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.fs-cell--computed.el-table__cell) {
        background-color: #e8f4ff !important;
      }
    }
  }

  :deep(.el-table__inner-wrapper::before) {
    display: none;
  }
}

.fs-density {
  font-weight: 500;
  color: var(--analyse-text);

  &--total {
    font-weight: 600;
  }
}

.evaluation-step {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.evaluation-result-table {
  :deep(.el-table__body td.eval-cell--computed.el-table__cell) {
    background-color: #e8f4ff !important;
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped > td.eval-cell--computed.el-table__cell) {
    background-color: #e8f4ff !important;
  }
}

.eval-indicator-name {
  font-weight: 500;
  color: var(--analyse-text);
}

.eval-formula,
.eval-desc {
  color: #606266;
  line-height: 1.5;
}

.eval-input {
  :deep(.el-input__wrapper) {
    box-shadow: 0 0 0 1px var(--analyse-border) inset;
  }
}

.step-table-toolbar {
  margin-bottom: calc(12 * 100vh / var(--design-h));

  :deep(.el-button) {
    .app-control-btn();
    margin: 0;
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

.analyse-data-panel__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: calc(12 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
}

.analyse-data-pane {
  min-height: min(calc(320 * 100vh / var(--design-h)), 48vh);

  &--scroll {
    overflow-x: auto;
  }
}

.zx-step-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;

  :deep(.el-tabs__header) {
    flex-shrink: 0;
    margin: 0;
    padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w)) 0;
    background: #fafbfc;
    border-bottom: 1px solid var(--analyse-border);
  }

  :deep(.el-tabs__content) {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  :deep(.el-tabs__item) {
    font-size: var(--analyse-font);
    height: max(38px, calc(40 * 100vh / var(--design-h)));
    line-height: max(38px, calc(40 * 100vh / var(--design-h)));
  }

  :deep(.el-tabs__item.is-active) {
    color: var(--analyse-primary);
    font-weight: 600;
  }

  :deep(.el-tabs__active-bar) {
    background-color: var(--analyse-primary);
  }
}

.analyse-import-table {
  width: 100%;

  &--wide {
    min-width: 1200px;
  }
}

.preview-step {
  display: flex;
  flex-direction: column;
  gap: calc(16 * 100vh / var(--design-h));

  :deep(.el-descriptions__title) {
    font-size: var(--analyse-card-title-font);
    font-weight: 600;
    color: var(--analyse-text);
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
}

.preview-section {
  padding: calc(14 * 100vh / var(--design-h)) calc(14 * 100vw / var(--design-w));
  background: #fff;
  border: 1px solid var(--analyse-border);
  border-radius: calc(8 * 100vw / var(--design-w));
  box-shadow: 0 calc(1 * 100vh / var(--design-h)) calc(4 * 100vw / var(--design-w)) rgba(15, 35, 75, 0.04);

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
</style>
