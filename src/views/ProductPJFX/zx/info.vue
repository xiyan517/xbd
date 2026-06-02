<template>
  <el-dialog
    v-model="visible"
    v-loading="loading"
    fullscreen
    destroy-on-close
    append-to-body
    :close-on-click-modal="false"
    :show-close="false"
    class="zx-info-dialog"
    @closed="onClosed"
  >
    <div class="zx-info">
      <header class="zx-info__header">
        <div class="zx-info__header-text">
          <h1 class="zx-info__title">工艺性能评定报告</h1>
          <p class="zx-info__subtitle">{{ reportSubtitle }}</p>
        </div>
        <el-button class="zx-info__close" @click="visible = false">关闭</el-button>
      </header>

      <main v-if="reportModel" class="zx-info__body">
        <div class="report-sheet">
          <h2 class="report-table-title report-table-title--first">表 D.1&nbsp;&nbsp;重选设备工艺性能评定报告表</h2>

          <table class="report-table" cellspacing="0" cellpadding="0">
            <colgroup>
              <col span="1" style="width: 14%" />
              <col span="1" style="width: 10%" />
              <col span="1" style="width: 14%" />
              <col span="1" style="width: 16%" />
              <col span="1" style="width: 18%" />
              <col span="1" style="width: 28%" />
            </colgroup>
            <tbody>
              <!-- 试验编号 / 地点 / 日期 -->
              <tr>
                <td class="report-table__label">试验编号</td>
                <td class="report-table__value">{{ reportModel.testNo }}</td>
                <td class="report-table__label">试验地点</td>
                <td class="report-table__value">{{ reportModel.testLocation }}</td>
                <td class="report-table__label">试验日期</td>
                <td class="report-table__value">{{ reportModel.testDate }}</td>
              </tr>

              <!-- 概况 -->
              <tr>
                <td class="report-table__section" colspan="6">概况</td>
              </tr>
              <tr>
                <td class="report-table__label">设备型号及规格</td>
                <td class="report-table__value" colspan="5">{{ reportModel.deviceSpec }}</td>
              </tr>
              <tr>
                <td class="report-table__label">入料煤种</td>
                <td class="report-table__value">{{ reportModel.feedCoalType }}</td>
                <td class="report-table__label">入料粒度/mm</td>
                <td class="report-table__value">{{ reportModel.feedSize }}</td>
                <td class="report-table__label">入料灰分/%</td>
                <td class="report-table__value">{{ reportModel.feedAsh }}</td>
              </tr>
              <tr>
                <td class="report-table__label">作业性质</td>
                <td class="report-table__value">{{ reportModel.operationNature }}</td>
                <td class="report-table__label">处理能力/(t/h)</td>
                <td class="report-table__value">{{ reportModel.capacity }}</td>
                <td class="report-table__label">试验用时/h</td>
                <td class="report-table__value">{{ reportModel.testDuration }}</td>
              </tr>

              <!-- 分选产品 -->
              <tr>
                <td class="report-table__section" colspan="6">分选产品/%</td>
              </tr>
              <tr>
                <td class="report-table__subhead" colspan="2">精煤</td>
                <td class="report-table__subhead" colspan="2">中煤</td>
                <td class="report-table__subhead" colspan="2">矸石</td>
              </tr>
              <tr>
                <td class="report-table__label">产率</td>
                <td class="report-table__value">{{ reportModel.products.clean.yield }}</td>
                <td class="report-table__label">产率</td>
                <td class="report-table__value">{{ reportModel.products.middle.yield }}</td>
                <td class="report-table__label">产率</td>
                <td class="report-table__value">{{ reportModel.products.heavy.yield }}</td>
              </tr>
              <tr>
                <td class="report-table__label">灰分</td>
                <td class="report-table__value">{{ reportModel.products.clean.ash }}</td>
                <td class="report-table__label">灰分</td>
                <td class="report-table__value">{{ reportModel.products.middle.ash }}</td>
                <td class="report-table__label">灰分</td>
                <td class="report-table__value">{{ reportModel.products.heavy.ash }}</td>
              </tr>

              <!-- 分选密度 / 理论分选指标 -->
              <tr>
                <td class="report-table__subhead" colspan="3">分选密度/(g/cm³)</td>
                <td class="report-table__subhead" colspan="3">理论分选指标</td>
              </tr>
              <tr>
                <td class="report-table__label">一段</td>
                <td class="report-table__value" colspan="2">{{ reportModel.densityStage1 }}</td>
                <td class="report-table__label" colspan="2">理论精煤产率/%</td>
                <td class="report-table__value">{{ reportModel.gammaT }}</td>
              </tr>
              <tr>
                <td class="report-table__label">二段</td>
                <td class="report-table__value" colspan="2">{{ reportModel.densityStage2 }}</td>
                <td class="report-table__label" colspan="2">理论分选密度/(g/cm³)</td>
                <td class="report-table__value">{{ reportModel.theoreticalDensity }}</td>
              </tr>

              <!-- 工艺性能评定结果 -->
              <tr>
                <td class="report-table__section" colspan="6">工艺性能评定结果</td>
              </tr>
              <tr>
                <td class="report-table__label" colspan="2">给料速度/(t/h)</td>
                <td class="report-table__value" colspan="4">{{ reportModel.feedRate }}</td>
              </tr>
              <tr>
                <td class="report-table__label" colspan="2" rowspan="2">{{ reportModel.epRow.label }}</td>
                <td class="report-table__subhead" colspan="2">一段</td>
                <td class="report-table__subhead" colspan="2">二段</td>
              </tr>
              <tr>
                <td class="report-table__value" colspan="2">{{ reportModel.epRow.stage1 }}</td>
                <td class="report-table__value" colspan="2">{{ reportModel.epRow.stage2 }}</td>
              </tr>
              <template v-for="row in reportModel.performanceRows">
                <tr v-if="row.layout === 'dual'" :key="`${row.label}-dual`">
                  <td class="report-table__label" colspan="2">{{ row.label }}</td>
                  <td class="report-table__value" colspan="2">{{ row.stage1 }}</td>
                  <td class="report-table__value" colspan="2">{{ row.stage2 }}</td>
                </tr>
                <tr v-else-if="row.layout === 'full'" :key="`${row.label}-full`">
                  <td class="report-table__label" colspan="2">{{ row.label }}</td>
                  <td class="report-table__value" colspan="4">{{ row.value }}</td>
                </tr>
                <tr v-else-if="row.layout === 'wide'" :key="`${row.label}-wide`">
                  <td class="report-table__label" colspan="3">{{ row.label }}</td>
                  <td class="report-table__value" colspan="3">{{ row.value }}</td>
                </tr>
              </template>

              <tr>
                <td class="report-table__label">注:</td>
                <td class="report-table__value report-table__value--note" colspan="5">{{ reportModel.remark }}</td>
              </tr>
            </tbody>
          </table>

          <div v-if="reportModel.densityAnalysis" class="report-appendix">
            <h2 class="report-table-title">表 D.2&nbsp;&nbsp;入料和产品的密度分析</h2>
            <table class="report-table" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <td class="report-table__label" rowspan="2">密度级<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="2">入料</td>
                  <td class="report-table__subhead" colspan="2">精煤</td>
                  <td class="report-table__subhead" colspan="2">中煤</td>
                  <td class="report-table__subhead" colspan="2">矸石</td>
                </tr>
                <tr>
                  <td class="report-table__label">产率<br />%</td>
                  <td class="report-table__label">灰分<br />%</td>
                  <td class="report-table__label">产率<br />%</td>
                  <td class="report-table__label">灰分<br />%</td>
                  <td class="report-table__label">产率<br />%</td>
                  <td class="report-table__label">灰分<br />%</td>
                  <td class="report-table__label">产率<br />%</td>
                  <td class="report-table__label">灰分<br />%</td>
                </tr>
                <tr class="report-table__index-row">
                  <td>(1)</td>
                  <td>(2)</td>
                  <td>(3)</td>
                  <td>(4)</td>
                  <td>(5)</td>
                  <td>(6)</td>
                  <td>(7)</td>
                  <td>(8)</td>
                  <td>(9)</td>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in reportModel.densityAnalysis.rows" :key="idx">
                  <td class="report-table__label">{{ row.densityLevel }}</td>
                  <td class="report-table__value">{{ row.feedYield }}</td>
                  <td class="report-table__value">{{ row.feedAsh }}</td>
                  <td class="report-table__value">{{ row.cleanYield }}</td>
                  <td class="report-table__value">{{ row.cleanAsh }}</td>
                  <td class="report-table__value">{{ row.middleYield }}</td>
                  <td class="report-table__value">{{ row.middleAsh }}</td>
                  <td class="report-table__value">{{ row.heavyYield }}</td>
                  <td class="report-table__value">{{ row.heavyAsh }}</td>
                </tr>
                <tr class="report-table__total-row">
                  <td class="report-table__label">合计</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.feedYield }}</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.feedAsh }}</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.cleanYield }}</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.cleanAsh }}</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.middleYield }}</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.middleAsh }}</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.heavyYield }}</td>
                  <td class="report-table__value">{{ reportModel.densityAnalysis.total.heavyAsh }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="reportModel.productYieldCalc" class="report-appendix">
            <h2 class="report-table-title">表 D.3&nbsp;&nbsp;分选产品产率计算表</h2>
            <table class="report-table" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <td class="report-table__label">密度级<br />g/cm³</td>
                  <td class="report-table__subhead">G<sub>0j</sub>-G<sub>3j</sub><br />%</td>
                  <td class="report-table__subhead">G<sub>1j</sub>-G<sub>3j</sub><br />%</td>
                  <td class="report-table__subhead">G<sub>2j</sub>-G<sub>3j</sub><br />%</td>
                  <td class="report-table__subhead">(G<sub>0j</sub>-G<sub>3j</sub>)×(G<sub>1j</sub>-G<sub>3j</sub>)<br />%</td>
                  <td class="report-table__subhead">(G<sub>1j</sub>-G<sub>3j</sub>)²<br />%</td>
                  <td class="report-table__subhead">(G<sub>0j</sub>-G<sub>3j</sub>)×(G<sub>2j</sub>-G<sub>3j</sub>)<br />%</td>
                  <td class="report-table__subhead">(G<sub>1j</sub>-G<sub>3j</sub>)×(G<sub>2j</sub>-G<sub>3j</sub>)<br />%</td>
                  <td class="report-table__subhead">(G<sub>2j</sub>-G<sub>3j</sub>)²<br />%</td>
                </tr>
                <tr>
                  <td>(1)</td>
                  <td>(2)-(8)</td>
                  <td>(4)-(8)</td>
                  <td>(6)-(8)</td>
                  <td>(11)×(12)</td>
                  <td>(12)×(12)</td>
                  <td>(11)×(13)</td>
                  <td>(12)×(13)</td>
                  <td>(13)×(13)</td>
                </tr>
                <tr class="report-table__index-row">
                  <td>(10)</td>
                  <td>(11)</td>
                  <td>(12)</td>
                  <td>(13)</td>
                  <td>(14)</td>
                  <td>(15)</td>
                  <td>(16)</td>
                  <td>(17)</td>
                  <td>(18)</td>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in reportModel.productYieldCalc.rows" :key="idx">
                  <td class="report-table__label">{{ row.densityLevel }}</td>
                  <td class="report-table__value">{{ row.v11 }}</td>
                  <td class="report-table__value">{{ row.v12 }}</td>
                  <td class="report-table__value">{{ row.v13 }}</td>
                  <td class="report-table__value">{{ row.v14 }}</td>
                  <td class="report-table__value">{{ row.v15 }}</td>
                  <td class="report-table__value">{{ row.v16 }}</td>
                  <td class="report-table__value">{{ row.v17 }}</td>
                  <td class="report-table__value">{{ row.v18 }}</td>
                </tr>
                <tr class="report-table__total-row">
                  <td class="report-table__label">合计</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v11 }}</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v12 }}</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v13 }}</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v14 }}</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v15 }}</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v16 }}</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v17 }}</td>
                  <td class="report-table__value">{{ reportModel.productYieldCalc.total.v18 }}</td>
                </tr>
                <tr>
                  <td colspan="4"></td>
                  <td>g<sub>01</sub></td>
                  <td>g<sub>11</sub></td>
                  <td>g<sub>02</sub></td>
                  <td>g<sub>12</sub></td>
                  <td>g<sub>22</sub></td>
                </tr>
                <tr>
                  <td class="report-table__value report-table__value--note" colspan="9">
                    注：r<sub>1</sub> = (g<sub>01</sub>g<sub>22</sub> - g<sub>02</sub>g<sub>12</sub>) / (g<sub>11</sub>g<sub>22</sub> - g<sub>12</sub>g<sub>12</sub>) × 100 = {{ reportModel.productYieldCalc.r1 }}；
                    r<sub>2</sub> = (g<sub>02</sub>g<sub>11</sub> - g<sub>01</sub>g<sub>12</sub>) / (g<sub>11</sub>g<sub>22</sub> - g<sub>12</sub>g<sub>12</sub>) × 100 = {{ reportModel.productYieldCalc.r2 }}；
                    r<sub>3</sub> = 100 - r<sub>1</sub> - r<sub>2</sub> = {{ reportModel.productYieldCalc.r3 }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="reportModel.partitionRateCalc" class="report-appendix">
            <h2 class="report-table-title">表 D.4&nbsp;&nbsp;分配率计算</h2>
            <table class="report-table" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <td class="report-table__label" rowspan="2">密度级<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="3">入料 %</td>
                  <td class="report-table__subhead" rowspan="2">计算入料<br />G'<sub>0j</sub></td>
                  <td class="report-table__subhead" rowspan="2">平均密度<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="2">分配率 %</td>
                </tr>
                <tr>
                  <td class="report-table__label">精煤</td>
                  <td class="report-table__label">中煤</td>
                  <td class="report-table__label">矸石</td>
                  <td class="report-table__label">第一段</td>
                  <td class="report-table__label">第二段</td>
                </tr>
                <tr>
                  <td>(1)</td>
                  <td>r<sub>1</sub>×(4)</td>
                  <td>r<sub>2</sub>×(6)</td>
                  <td>r<sub>3</sub>×(8)</td>
                  <td>(20)+(21)+(22)</td>
                  <td></td>
                  <td>(22)÷(23)</td>
                  <td>(21)÷[(20)+(21)]</td>
                </tr>
                <tr class="report-table__index-row">
                  <td>(19)</td>
                  <td>(20)</td>
                  <td>(21)</td>
                  <td>(22)</td>
                  <td>(23)</td>
                  <td>(24)</td>
                  <td>(25)</td>
                  <td>(26)</td>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in reportModel.partitionRateCalc.rows" :key="idx">
                  <td class="report-table__label">{{ row.densityLevel }}</td>
                  <td class="report-table__value">{{ row.v20 }}</td>
                  <td class="report-table__value">{{ row.v21 }}</td>
                  <td class="report-table__value">{{ row.v22 }}</td>
                  <td class="report-table__value">{{ row.v23 }}</td>
                  <td class="report-table__value">{{ row.v24 }}</td>
                  <td class="report-table__value">{{ row.v25 }}</td>
                  <td class="report-table__value">{{ row.v26 }}</td>
                </tr>
                <tr class="report-table__total-row">
                  <td class="report-table__label">合计</td>
                  <td class="report-table__value">{{ reportModel.partitionRateCalc.total.v20 }}</td>
                  <td class="report-table__value">{{ reportModel.partitionRateCalc.total.v21 }}</td>
                  <td class="report-table__value">{{ reportModel.partitionRateCalc.total.v22 }}</td>
                  <td class="report-table__value">{{ reportModel.partitionRateCalc.total.v23 }}</td>
                  <td class="report-table__value">{{ reportModel.partitionRateCalc.total.v24 }}</td>
                  <td class="report-table__value">{{ reportModel.partitionRateCalc.total.v25 }}</td>
                  <td class="report-table__value">{{ reportModel.partitionRateCalc.total.v26 }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="reportModel.calculatedFeed" class="report-appendix">
            <h2 class="report-table-title">表 D.5&nbsp;&nbsp;计算入料的生成</h2>
            <table class="report-table" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <td class="report-table__label" rowspan="2">密度级<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="2">精煤 %</td>
                  <td class="report-table__subhead" colspan="2">中煤 %</td>
                  <td class="report-table__subhead" colspan="2">矸石 %</td>
                  <td class="report-table__subhead" colspan="2">计算入料 %</td>
                </tr>
                <tr>
                  <td class="report-table__label">产率</td>
                  <td class="report-table__label">灰分</td>
                  <td class="report-table__label">产率</td>
                  <td class="report-table__label">灰分</td>
                  <td class="report-table__label">产率</td>
                  <td class="report-table__label">灰分</td>
                  <td class="report-table__label">产率</td>
                  <td class="report-table__label">灰分</td>
                </tr>
                <tr>
                  <td>(1)</td>
                  <td>(20)</td>
                  <td>(5)</td>
                  <td>(21)</td>
                  <td>(7)</td>
                  <td>(22)</td>
                  <td>(9)</td>
                  <td>(28)+(30)+(32)</td>
                  <td>[(28)×(29)+(30)×(31)+(32)×(33)]÷(34)</td>
                </tr>
                <tr class="report-table__index-row">
                  <td>(27)</td>
                  <td>(28)</td>
                  <td>(29)</td>
                  <td>(30)</td>
                  <td>(31)</td>
                  <td>(32)</td>
                  <td>(33)</td>
                  <td>(34)</td>
                  <td>(35)</td>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in reportModel.calculatedFeed.rows" :key="idx">
                  <td class="report-table__label">{{ row.densityLevel }}</td>
                  <td class="report-table__value">{{ row.v28 }}</td>
                  <td class="report-table__value">{{ row.v29 }}</td>
                  <td class="report-table__value">{{ row.v30 }}</td>
                  <td class="report-table__value">{{ row.v31 }}</td>
                  <td class="report-table__value">{{ row.v32 }}</td>
                  <td class="report-table__value">{{ row.v33 }}</td>
                  <td class="report-table__value">{{ row.v34 }}</td>
                  <td class="report-table__value">{{ row.v35 }}</td>
                </tr>
                <tr class="report-table__total-row">
                  <td class="report-table__label">合计</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v28 }}</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v29 }}</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v30 }}</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v31 }}</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v32 }}</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v33 }}</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v34 }}</td>
                  <td class="report-table__value">{{ reportModel.calculatedFeed.total.v35 }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="reportModel.washability" class="report-appendix">
            <h2 class="report-table-title">表 D.6&nbsp;&nbsp;计算入料的可选性</h2>
            <table class="report-table" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <td class="report-table__label" rowspan="3">密度级<br />g/cm³</td>
                  <td class="report-table__subhead" rowspan="2">产率<br />%</td>
                  <td class="report-table__subhead" rowspan="2">灰分<br />%</td>
                  <td class="report-table__subhead" rowspan="2">密度<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="3">浮物累计 %</td>
                  <td class="report-table__subhead" colspan="2">沉物累计 %</td>
                </tr>
                <tr>
                  <td class="report-table__label">产率</td>
                  <td class="report-table__label">灰分量</td>
                  <td class="report-table__label">灰分</td>
                  <td class="report-table__label">产率</td>
                  <td class="report-table__label">灰分</td>
                </tr>
                <tr>
                  <td>(34)</td>
                  <td>(35)</td>
                  <td>(39)</td>
                  <td>∑(37)↓</td>
                  <td>∑[(37)×(38)]↓÷100</td>
                  <td>(41)÷(40)×100</td>
                  <td>∑(37)↑</td>
                  <td>∑[(37)×(38)]↑÷(43)</td>
                </tr>
                <tr class="report-table__index-row">
                  <td>(36)</td>
                  <td>(37)</td>
                  <td>(38)</td>
                  <td>(39)</td>
                  <td>(40)</td>
                  <td>(41)</td>
                  <td>(42)</td>
                  <td>(43)</td>
                  <td>(44)</td>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td>{{ reportModel.washability.boundaryMin.v39 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMin.v40 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMin.v41 }}</td>
                  <td>{{ reportModel.washability.boundaryMin.v42 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMin.v43 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMin.v44 }}</td>
                </tr>
                <tr v-for="(row, idx) in reportModel.washability.rows" :key="idx">
                  <td class="report-table__label">{{ row.densityLevel }}</td>
                  <td class="report-table__value">{{ row.v37 }}</td>
                  <td class="report-table__value">{{ row.v38 }}</td>
                  <td>{{ row.v39 }}</td>
                  <td class="report-table__value">{{ row.v40 }}</td>
                  <td class="report-table__value">{{ row.v41 }}</td>
                  <td class="report-table__value">{{ row.v42 }}</td>
                  <td class="report-table__value">{{ row.v43 }}</td>
                  <td class="report-table__value">{{ row.v44 }}</td>
                </tr>
                <tr>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td>{{ reportModel.washability.boundaryMax.v39 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMax.v40 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMax.v41 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMax.v42 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.boundaryMax.v43 }}</td>
                  <td>{{ reportModel.washability.boundaryMax.v44 }}</td>
                </tr>
                <tr class="report-table__total-row">
                  <td class="report-table__label">{{ reportModel.washability.total.densityLevel }}</td>
                  <td class="report-table__value">{{ reportModel.washability.total.v37 }}</td>
                  <td class="report-table__value">{{ reportModel.washability.total.v38 }}</td>
                  <td>{{ reportModel.washability.total.v39 }}</td>
                  <td>{{ reportModel.washability.total.v40 }}</td>
                  <td>{{ reportModel.washability.total.v41 }}</td>
                  <td>{{ reportModel.washability.total.v42 }}</td>
                  <td>{{ reportModel.washability.total.v43 }}</td>
                  <td>{{ reportModel.washability.total.v44 }}</td>
                </tr>
              </tbody>
            </table>
            <p class="report-table-note">{{ reportModel.washability.note }}</p>
          </div>

          <div v-if="reportModel.misplacedStage1" class="report-appendix">
            <h2 class="report-table-title">表 D.7&nbsp;&nbsp;第一段错配物计算</h2>
            <table class="report-table" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <td class="report-table__label" rowspan="2">密度级<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="4">占入料 %</td>
                  <td class="report-table__subhead" rowspan="2">密度<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="3">错配物 %</td>
                </tr>
                <tr>
                  <td class="report-table__label">精煤</td>
                  <td class="report-table__label">中煤</td>
                  <td class="report-table__label">矸石<br />(重产品)</td>
                  <td class="report-table__label">轻产品</td>
                  <td class="report-table__label">轻产品<br />中的沉物</td>
                  <td class="report-table__label">重产品<br />中的浮物</td>
                  <td class="report-table__label">合计</td>
                </tr>
                <tr>
                  <td>(1)</td>
                  <td>(20)</td>
                  <td>(21)</td>
                  <td>(22)</td>
                  <td>(46)+(47)</td>
                  <td></td>
                  <td>∑(49)↑</td>
                  <td>∑(48)↓</td>
                  <td>(51)+(52)</td>
                </tr>
                <tr class="report-table__index-row">
                  <td>(45)</td>
                  <td>(46)</td>
                  <td>(47)</td>
                  <td>(48)</td>
                  <td>(49)</td>
                  <td>(50)</td>
                  <td>(51)</td>
                  <td>(52)</td>
                  <td>(53)</td>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td>{{ reportModel.misplacedStage1.boundaryMin.v50 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage1.boundaryMin.v51 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage1.boundaryMin.v52 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage1.boundaryMin.v53 }}</td>
                </tr>
                <tr v-for="(row, idx) in reportModel.misplacedStage1.rows" :key="idx">
                  <td class="report-table__label">{{ row.densityLevel }}</td>
                  <td class="report-table__value">{{ row.v46 }}</td>
                  <td class="report-table__value">{{ row.v47 }}</td>
                  <td class="report-table__value">{{ row.v48 }}</td>
                  <td class="report-table__value">{{ row.v49 }}</td>
                  <td>{{ row.v50 }}</td>
                  <td class="report-table__value">{{ row.v51 }}</td>
                  <td class="report-table__value">{{ row.v52 }}</td>
                  <td class="report-table__value">{{ row.v53 }}</td>
                </tr>
                <tr class="report-table__total-row">
                  <td class="report-table__label">{{ reportModel.misplacedStage1.total.densityLevel }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage1.total.v46 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage1.total.v47 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage1.total.v48 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage1.total.v49 }}</td>
                  <td>{{ reportModel.misplacedStage1.total.v50 }}</td>
                  <td>{{ reportModel.misplacedStage1.total.v51 }}</td>
                  <td>{{ reportModel.misplacedStage1.total.v52 }}</td>
                  <td>{{ reportModel.misplacedStage1.total.v53 }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="reportModel.misplacedStage2" class="report-appendix">
            <h2 class="report-table-title">表 D.8&nbsp;&nbsp;第二段错配物计算</h2>
            <table class="report-table" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <td class="report-table__label" rowspan="2">密度级<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="2">占入料 %</td>
                  <td class="report-table__subhead" colspan="2">占本段入料 %</td>
                  <td class="report-table__subhead" rowspan="2">密度<br />g/cm³</td>
                  <td class="report-table__subhead" colspan="3">错配物 %</td>
                </tr>
                <tr>
                  <td class="report-table__label">精煤</td>
                  <td class="report-table__label">中煤</td>
                  <td class="report-table__label">轻产品</td>
                  <td class="report-table__label">重产品</td>
                  <td class="report-table__label">轻产品<br />中的沉物</td>
                  <td class="report-table__label">重产品<br />中的浮物</td>
                  <td class="report-table__label">合计</td>
                </tr>
                <tr>
                  <td>(1)</td>
                  <td>(20)</td>
                  <td>(21)</td>
                  <td>(55)÷{{ reportModel.misplacedStage2.stageDivisor }}</td>
                  <td>(56)÷{{ reportModel.misplacedStage2.stageDivisor }}</td>
                  <td></td>
                  <td>∑(57)↑</td>
                  <td>∑(58)↓</td>
                  <td>(60)+(61)</td>
                </tr>
                <tr class="report-table__index-row">
                  <td>(54)</td>
                  <td>(55)</td>
                  <td>(56)</td>
                  <td>(57)</td>
                  <td>(58)</td>
                  <td>(59)</td>
                  <td>(60)</td>
                  <td>(61)</td>
                  <td>(62)</td>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td>{{ reportModel.misplacedStage2.boundaryMin.v59 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage2.boundaryMin.v60 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage2.boundaryMin.v61 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage2.boundaryMin.v62 }}</td>
                </tr>
                <tr v-for="(row, idx) in reportModel.misplacedStage2.rows" :key="idx">
                  <td class="report-table__label">{{ row.densityLevel }}</td>
                  <td class="report-table__value">{{ row.v55 }}</td>
                  <td class="report-table__value">{{ row.v56 }}</td>
                  <td class="report-table__value">{{ row.v57 }}</td>
                  <td class="report-table__value">{{ row.v58 }}</td>
                  <td>{{ row.v59 }}</td>
                  <td class="report-table__value">{{ row.v60 }}</td>
                  <td class="report-table__value">{{ row.v61 }}</td>
                  <td class="report-table__value">{{ row.v62 }}</td>
                </tr>
                <tr class="report-table__total-row">
                  <td class="report-table__label">{{ reportModel.misplacedStage2.total.densityLevel }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage2.total.v55 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage2.total.v56 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage2.total.v57 }}</td>
                  <td class="report-table__value">{{ reportModel.misplacedStage2.total.v58 }}</td>
                  <td>{{ reportModel.misplacedStage2.total.v59 }}</td>
                  <td>{{ reportModel.misplacedStage2.total.v60 }}</td>
                  <td>{{ reportModel.misplacedStage2.total.v61 }}</td>
                  <td>{{ reportModel.misplacedStage2.total.v62 }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <ZxReportCharts v-if="reportModel.chartData" :chart-data="reportModel.chartData" />

          <p v-if="reportModel.reportOrg !== EMPTY" class="report-sheet__org">编制单位：{{ reportModel.reportOrg }}</p>
        </div>
      </main>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import moment from 'moment'
import { ElMessage } from 'element-plus'
import { GetZxRecordDetail } from '@/api/productPjfx'
import ZxReportCharts from './ZxReportCharts.vue'

const EMPTY = '--'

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

const FLOAT_SINK_AVG_DENSITY = {
  '<1.30': 1.25,
  '1.30-1.40': 1.32,
  '1.40-1.50': 1.45,
  '1.50-1.60': 1.54,
  '1.60-1.70': 1.65,
  '1.70-1.80': 1.75,
  '1.80-2.00': 1.89,
  '>2.00': 2.29,
}

const FLOAT_SINK_UPPER_BOUND = {
  '<1.30': 1.3,
  '1.30-1.40': 1.4,
  '1.40-1.50': 1.5,
  '1.50-1.60': 1.6,
  '1.60-1.70': 1.7,
  '1.70-1.80': 1.8,
  '1.80-2.00': 2.0,
  '>2.00': null,
}

const visible = ref(false)
const loading = ref(false)
const detail = ref(null)

const recordData = computed(() => {
  const raw = detail.value?.record ?? detail.value?.Record
  if (!raw) return null
  return {
    recordNo: raw.recordNo ?? raw.RecordNo,
    recordDate: raw.recordDate ?? raw.RecordDate,
    deviceName: raw.deviceName ?? raw.DeviceName,
    deviceType: raw.deviceType ?? raw.DeviceType,
    deviceModel: raw.deviceModel ?? raw.DeviceModel,
    productMode: raw.productMode ?? raw.ProductMode,
    location: raw.location ?? raw.Location,
    feedCoalType: raw.feedCoalType ?? raw.FeedCoalType ?? raw.reportName ?? raw.ReportName,
    reportOrg: raw.reportOrg ?? raw.ReportOrg,
    remark: raw.remark ?? raw.Remark,
  }
})

const isThreeProductMode = computed(() => recordData.value?.productMode === '三产品')

const reportSubtitle = computed(() => {
  const record = recordData.value
  if (!record) return 'GB/T 15715 煤用重选设备工艺性能评定方法'
  const no = record.recordNo
  const coalType = record.feedCoalType
  if (no && coalType) return `${no} · ${coalType}`
  return no || coalType || 'GB/T 15715 煤用重选设备工艺性能评定方法'
})

function formatNum(val) {
  if (val == null || val === '') return null
  const n = Number(val)
  if (!Number.isFinite(n)) return String(val).trim() || null
  return String(Math.round(n * 1000) / 1000)
}

function formatDate(val) {
  if (!val) return EMPTY
  return moment(val).isValid() ? moment(val).format('YYYY-MM-DD') : String(val)
}

function cell(val) {
  const formatted = formatNum(val)
  if (formatted == null || formatted === '') return EMPTY
  return formatted
}

function cell2(val) {
  if (val == null || val === '') return EMPTY
  const n = Number(val)
  if (!Number.isFinite(n)) return String(val).trim() || EMPTY
  return (Math.round(n * 100) / 100).toFixed(2)
}

function num(val) {
  const n = Number(val)
  return Number.isFinite(n) ? n : 0
}

function cellText(val) {
  if (val == null || val === '') return EMPTY
  const text = String(val).trim()
  if (!text) return EMPTY
  return text
}

function getOpParam(name) {
  const list = detail.value?.operationParams ?? detail.value?.OperationParams ?? []
  const item = list.find((p) => (p.paramName ?? p.ParamName) === name)
  return item?.paramValue ?? item?.ParamValue ?? null
}

function getProductBalance(...names) {
  const list = detail.value?.productBalances ?? detail.value?.ProductBalances ?? []
  for (const name of names) {
    const item = list.find((b) => (b.productName ?? b.ProductName) === name)
    if (item) return item
  }
  return null
}

function findEvalIndicator(...keywords) {
  const list = detail.value?.evaluationResults ?? detail.value?.EvaluationResults ?? []
  for (const keyword of keywords) {
    const item = list.find((r) => String(r.indicatorName ?? r.IndicatorName ?? '').includes(keyword))
    if (!item) continue
    const val = item.indicatorValue ?? item.IndicatorValue ?? item.indicatorValueNum ?? item.IndicatorValueNum
    if (val != null && val !== '') return val
  }
  return null
}

function getBoundary(no) {
  const list = detail.value?.boundaryEvaluations ?? detail.value?.BoundaryEvaluations ?? []
  return list.find((b) => Number(b.boundaryNo ?? b.BoundaryNo) === no) ?? null
}

function calcFeedAshPct() {
  const compositions = detail.value?.floatSinkCompositions ?? detail.value?.FloatSinkCompositions ?? []
  let totalMass = 0
  let weightedAsh = 0
  for (const item of compositions) {
    const mass = Number(item.feedMass ?? item.FeedMass)
    const ash = Number(item.feedAshPct ?? item.FeedAshPct)
    if (Number.isFinite(mass) && mass > 0 && Number.isFinite(ash)) {
      totalMass += mass
      weightedAsh += mass * ash
    }
  }
  if (totalMass <= 0) return null
  return weightedAsh / totalMass
}

function resolveDensityStage1(isThree, boundary1) {
  if (isThree) return getOpParam('一段介质密度')
  const media = getOpParam('悬浮液/介质密度')
  if (media != null && media !== '') return media
  return boundary1?.delta50 ?? boundary1?.Delta50 ?? null
}

function resolveTheoreticalDensity(boundary1) {
  const fromEval = findEvalIndicator('理论分选密度')
  if (fromEval != null && fromEval !== '') return fromEval
  return boundary1?.delta50 ?? boundary1?.Delta50 ?? null
}

function stageCell(val, enabled) {
  if (!enabled) return EMPTY
  return cell(val)
}

function formatDensityLevelDisplay(level) {
  if (!level) return EMPTY
  const text = String(level)
  if (text.startsWith('<')) return text.replace('<', '-')
  if (text.startsWith('>')) return text.replace('>', '+')
  return text.replace(/-/g, ' ~ ')
}

function pickField(item, ...keys) {
  if (!item) return null
  for (const key of keys) {
    const val = item[key]
    if (val != null && val !== '') return val
  }
  return null
}

function accumulateYieldAsh(yieldVal, ashVal, acc) {
  const y = Number(yieldVal)
  const a = Number(ashVal)
  if (Number.isFinite(y)) acc.yieldSum += y
  if (Number.isFinite(y) && Number.isFinite(a) && y > 0) {
    acc.ashWeighted += y * a
    acc.ashWeight += y
  }
}

function weightedAsh(acc) {
  if (acc.ashWeight <= 0) return null
  return acc.ashWeighted / acc.ashWeight
}

function buildDensityAnalysis(isThree) {
  const list = detail.value?.floatSinkCompositions ?? detail.value?.FloatSinkCompositions ?? []
  if (!Array.isArray(list) || !list.length) return null

  const totals = {
    feed: { yieldSum: 0, ashWeighted: 0, ashWeight: 0 },
    clean: { yieldSum: 0, ashWeighted: 0, ashWeight: 0 },
    middle: { yieldSum: 0, ashWeighted: 0, ashWeight: 0 },
    heavy: { yieldSum: 0, ashWeighted: 0, ashWeight: 0 },
  }

  const rows = FLOAT_SINK_DENSITY_LEVELS.map((level) => {
    const item = list.find((row) => (row.densityLevel ?? row.DensityLevel) === level)
    const feedYield = pickField(item, 'feedYieldPct', 'FeedYieldPct')
    const feedAsh = pickField(item, 'feedAshPct', 'FeedAshPct')
    const cleanYield = pickField(item, 'cleanYieldPct', 'CleanYieldPct')
    const cleanAsh = pickField(item, 'cleanAshPct', 'CleanAshPct')
    const middleYield = pickField(item, 'middleYieldPct', 'MiddleYieldPct')
    const middleAsh = pickField(item, 'middleAshPct', 'MiddleAshPct')
    const heavyYield = pickField(item, 'heavyYieldPct', 'HeavyYieldPct')
    const heavyAsh = pickField(item, 'heavyAshPct', 'HeavyAshPct')

    accumulateYieldAsh(feedYield, feedAsh, totals.feed)
    accumulateYieldAsh(cleanYield, cleanAsh, totals.clean)
    if (isThree) accumulateYieldAsh(middleYield, middleAsh, totals.middle)
    accumulateYieldAsh(heavyYield, heavyAsh, totals.heavy)

    return {
      densityLevel: formatDensityLevelDisplay(level),
      feedYield: cell2(feedYield),
      feedAsh: cell2(feedAsh),
      cleanYield: cell2(cleanYield),
      cleanAsh: cell2(cleanAsh),
      middleYield: isThree ? cell2(middleYield) : EMPTY,
      middleAsh: isThree ? cell2(middleAsh) : EMPTY,
      heavyYield: cell2(heavyYield),
      heavyAsh: cell2(heavyAsh),
    }
  })

  const feedAshTotal = calcFeedAshPct() ?? weightedAsh(totals.feed)

  return {
    rows,
    total: {
      feedYield: cell2(totals.feed.yieldSum),
      feedAsh: cell2(feedAshTotal),
      cleanYield: cell2(totals.clean.yieldSum),
      cleanAsh: cell2(weightedAsh(totals.clean)),
      middleYield: isThree ? cell2(totals.middle.yieldSum) : EMPTY,
      middleAsh: isThree ? cell2(weightedAsh(totals.middle)) : EMPTY,
      heavyYield: cell2(totals.heavy.yieldSum),
      heavyAsh: cell2(weightedAsh(totals.heavy)),
    },
  }
}

function getFloatSinkList() {
  const list = detail.value?.floatSinkCompositions ?? detail.value?.FloatSinkCompositions ?? []
  if (!Array.isArray(list) || !list.length) return null
  return list
}

function calcPctRatio(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || Math.abs(denominator) < 1e-9) return null
  return (numerator / denominator) * 100
}

function buildProductYieldData(isThree) {
  const list = getFloatSinkList()
  if (!list) return null

  const sum = { v11: 0, v12: 0, v13: 0, v14: 0, v15: 0, v16: 0, v17: 0, v18: 0 }
  const rows = FLOAT_SINK_DENSITY_LEVELS.map((level) => {
    const item = list.find((row) => (row.densityLevel ?? row.DensityLevel) === level)
    const feed = num(pickField(item, 'feedYieldPct', 'FeedYieldPct'))
    const clean = num(pickField(item, 'cleanYieldPct', 'CleanYieldPct'))
    const middle = isThree ? num(pickField(item, 'middleYieldPct', 'MiddleYieldPct')) : 0
    const heavy = num(pickField(item, 'heavyYieldPct', 'HeavyYieldPct'))

    const v11 = feed - heavy
    const v12 = clean - heavy
    const v13 = middle - heavy
    const v14 = v11 * v12
    const v15 = v12 * v12
    const v16 = v11 * v13
    const v17 = v12 * v13
    const v18 = v13 * v13

    sum.v11 += v11
    sum.v12 += v12
    sum.v13 += v13
    sum.v14 += v14
    sum.v15 += v15
    sum.v16 += v16
    sum.v17 += v17
    sum.v18 += v18

    return {
      densityLevel: formatDensityLevelDisplay(level),
      v11,
      v12,
      v13,
      v14,
      v15,
      v16,
      v17,
      v18,
    }
  })

  const g01 = sum.v14
  const g11 = sum.v15
  const g02 = sum.v16
  const g12 = sum.v17
  const g22 = sum.v18
  const denom = g11 * g22 - g12 * g12

  let r1 = null
  let r2 = null
  let r3 = null
  if (Math.abs(denom) > 1e-9) {
    r1 = (g01 * g22 - g02 * g12) / denom * 100
    r2 = (g02 * g11 - g01 * g12) / denom * 100
    r3 = 100 - r1 - r2
  }

  return { rows, sum, g01, g11, g02, g12, g22, r1, r2, r3 }
}

function buildProductYieldCalc(isThree) {
  const data = buildProductYieldData(isThree)
  if (!data) return null

  const fmtR = (val) => (val == null || !Number.isFinite(val) ? EMPTY : cell2(val))

  return {
    rows: data.rows.map((row) => ({
      densityLevel: row.densityLevel,
      v11: cell2(row.v11),
      v12: cell2(row.v12),
      v13: cell2(row.v13),
      v14: cell2(row.v14),
      v15: cell2(row.v15),
      v16: cell2(row.v16),
      v17: cell2(row.v17),
      v18: cell2(row.v18),
    })),
    total: {
      v11: cell2(data.sum.v11),
      v12: cell2(data.sum.v12),
      v13: cell2(data.sum.v13),
      v14: cell2(data.g01),
      v15: cell2(data.g11),
      v16: cell2(data.g02),
      v17: cell2(data.g12),
      v18: cell2(data.g22),
    },
    r1: fmtR(data.r1),
    r2: fmtR(data.r2),
    r3: fmtR(data.r3),
  }
}

function calcWashabilityDmin() {
  return FLOAT_SINK_UPPER_BOUND['<1.30'] - 0.07
}

function calcWashabilityDmax() {
  return 2 * FLOAT_SINK_AVG_DENSITY['>2.00'] - 1.99
}

function weightedAshByYield(rows, yieldKey, ashKey) {
  let weight = 0
  let sum = 0
  for (const row of rows) {
    const y = row[yieldKey]
    const a = row[ashKey]
    if (Number.isFinite(y) && y > 0 && Number.isFinite(a)) {
      weight += y
      sum += y * a
    }
  }
  return weight > 0 ? sum / weight : null
}

function buildPartitionRateRaw(isThree, yieldData) {
  const data = yieldData ?? buildProductYieldData(isThree)
  if (!data || data.r1 == null || data.r2 == null || data.r3 == null) return null

  const list = getFloatSinkList()
  const { r1, r2, r3 } = data
  const totals = { v20: 0, v21: 0, v22: 0, v23: 0 }

  const rows = FLOAT_SINK_DENSITY_LEVELS.map((level) => {
    const item = list.find((row) => (row.densityLevel ?? row.DensityLevel) === level)
    const clean = num(pickField(item, 'cleanYieldPct', 'CleanYieldPct'))
    const middle = isThree ? num(pickField(item, 'middleYieldPct', 'MiddleYieldPct')) : 0
    const heavy = num(pickField(item, 'heavyYieldPct', 'HeavyYieldPct'))

    const v20 = (r1 / 100) * clean
    const v21 = isThree ? (r2 / 100) * middle : 0
    const v22 = (r3 / 100) * heavy
    const v23 = v20 + v21 + v22
    const v24 = FLOAT_SINK_AVG_DENSITY[level] ?? null
    const v25 = calcPctRatio(v22, v23)
    const v26 = isThree ? calcPctRatio(v21, v20 + v21) : null

    totals.v20 += v20
    totals.v21 += v21
    totals.v22 += v22
    totals.v23 += v23

    return {
      level,
      densityLevel: formatDensityLevelDisplay(level),
      v20,
      v21,
      v22,
      v23,
      v24,
      v25,
      v26,
    }
  })

  return { rows, totals, r1, r2, r3 }
}

function buildPartitionRateCalc(isThree) {
  const raw = buildPartitionRateRaw(isThree)
  if (!raw) return null

  return {
    rows: raw.rows.map((row) => ({
      densityLevel: row.densityLevel,
      v20: cell2(row.v20),
      v21: isThree ? cell2(row.v21) : EMPTY,
      v22: cell2(row.v22),
      v23: cell2(row.v23),
      v24: cell2(row.v24),
      v25: cell2(row.v25),
      v26: isThree ? cell2(row.v26) : EMPTY,
    })),
    total: {
      v20: cell2(raw.totals.v20),
      v21: isThree ? cell2(raw.totals.v21) : EMPTY,
      v22: cell2(raw.totals.v22),
      v23: cell2(raw.totals.v23),
      v24: EMPTY,
      v25: EMPTY,
      v26: EMPTY,
    },
  }
}

function buildCalculatedFeedRaw(isThree, partitionRaw) {
  if (!partitionRaw) return null

  const list = getFloatSinkList()
  const rows = partitionRaw.rows.map((prow) => {
    const item = list.find((row) => (row.densityLevel ?? row.DensityLevel) === prow.level)
    const v28 = prow.v20
    const v29 = num(pickField(item, 'cleanAshPct', 'CleanAshPct'))
    const v30 = isThree ? prow.v21 : 0
    const v31 = isThree ? num(pickField(item, 'middleAshPct', 'MiddleAshPct')) : 0
    const v32 = prow.v22
    const v33 = num(pickField(item, 'heavyAshPct', 'HeavyAshPct'))
    const v34 = v28 + v30 + v32
    const v35 = v34 > 1e-9 ? (v28 * v29 + v30 * v31 + v32 * v33) / v34 : null

    return {
      level: prow.level,
      densityLevel: prow.densityLevel,
      v28,
      v29,
      v30,
      v31,
      v32,
      v33,
      v34,
      v35,
    }
  })

  const totals = {
    v28: rows.reduce((s, r) => s + r.v28, 0),
    v30: rows.reduce((s, r) => s + r.v30, 0),
    v32: rows.reduce((s, r) => s + r.v32, 0),
    v34: rows.reduce((s, r) => s + r.v34, 0),
  }
  totals.v29 = weightedAshByYield(rows, 'v28', 'v29')
  totals.v31 = isThree ? weightedAshByYield(rows, 'v30', 'v31') : null
  totals.v33 = weightedAshByYield(rows, 'v32', 'v33')
  totals.v35 = weightedAshByYield(rows, 'v34', 'v35')

  return { rows, totals }
}

function buildCalculatedFeed(isThree, partitionRaw) {
  const raw = buildCalculatedFeedRaw(isThree, partitionRaw)
  if (!raw) return null

  return {
    rows: raw.rows.map((row) => ({
      densityLevel: row.densityLevel,
      v28: cell2(row.v28),
      v29: cell2(row.v29),
      v30: isThree ? cell2(row.v30) : EMPTY,
      v31: isThree ? cell2(row.v31) : EMPTY,
      v32: cell2(row.v32),
      v33: cell2(row.v33),
      v34: cell2(row.v34),
      v35: cell2(row.v35),
    })),
    total: {
      v28: cell2(raw.totals.v28),
      v29: cell2(raw.totals.v29),
      v30: isThree ? cell2(raw.totals.v30) : EMPTY,
      v31: isThree ? cell2(raw.totals.v31) : EMPTY,
      v32: cell2(raw.totals.v32),
      v33: cell2(raw.totals.v33),
      v34: cell2(raw.totals.v34),
      v35: cell2(raw.totals.v35),
    },
  }
}

function buildWashability(feedRaw) {
  if (!feedRaw) return null

  const { rows } = feedRaw
  const n = rows.length
  const totalAsh = feedRaw.totals.v35
  const dmin = calcWashabilityDmin()
  const dmax = calcWashabilityDmax()

  let floatYield = 0
  let floatAshProd = 0
  const dataRows = rows.map((row, i) => {
    floatYield += row.v34
    floatAshProd += (row.v34 * row.v35) / 100

    let sinkYield = 0
    let sinkAshProd = 0
    for (let j = n - 1; j >= i; j--) {
      sinkYield += rows[j].v34
      sinkAshProd += (rows[j].v34 * rows[j].v35) / 100
    }

    const densityVal = row.level === '>2.00' ? 2.0 : FLOAT_SINK_UPPER_BOUND[row.level]

    return {
      densityLevel: row.densityLevel,
      v37: cell2(row.v34),
      v38: cell2(row.v35),
      v39: cell2(densityVal),
      v40: cell2(floatYield),
      v41: cell2(floatAshProd),
      v42: cell2(floatYield > 1e-9 ? (floatAshProd / floatYield) * 100 : null),
      v43: cell2(sinkYield),
      v44: cell2(sinkYield > 1e-9 ? (sinkAshProd / sinkYield) * 100 : null),
    }
  })

  return {
    boundaryMin: {
      v39: 'Dmin',
      v40: cell2(0),
      v41: cell2(0),
      v42: 'Amin',
      v43: cell2(100),
      v44: cell2(totalAsh),
    },
    rows: dataRows,
    boundaryMax: {
      v39: 'Dmax',
      v40: cell2(100),
      v41: cell2(totalAsh),
      v42: cell2(totalAsh),
      v43: cell2(0),
      v44: 'Amax',
    },
    total: {
      densityLevel: '合计',
      v37: cell2(feedRaw.totals.v34),
      v38: cell2(totalAsh),
      v39: EMPTY,
      v40: EMPTY,
      v41: EMPTY,
      v42: EMPTY,
      v43: EMPTY,
      v44: EMPTY,
    },
    note: `注：本例中，Dmin = ${cell2(dmin)} g/cm³；Dmax = ${cell2(dmax)} g/cm³。`,
  }
}

function buildMisplacedStage1(partitionRaw, isThree) {
  if (!partitionRaw) return null

  const rows = partitionRaw.rows.map((row) => {
    const v46 = row.v20
    const v47 = isThree ? row.v21 : 0
    const v48 = row.v22
    const v49 = v46 + v47
    return { ...row, v46, v47, v48, v49 }
  })

  const n = rows.length
  const totalV49 = rows.reduce((s, r) => s + r.v49, 0)

  const dataRows = rows.map((row, i) => {
    let v51 = 0
    for (let j = i + 1; j < n; j++) v51 += rows[j].v49
    let v52 = 0
    for (let j = 0; j <= i; j++) v52 += rows[j].v48
    const v53 = v51 + v52
    const isLast = i === n - 1

    return {
      densityLevel: row.densityLevel,
      v46: cell2(row.v46),
      v47: isThree ? cell2(row.v47) : EMPTY,
      v48: cell2(row.v48),
      v49: cell2(row.v49),
      v50: isLast ? 'Dmax' : cell2(FLOAT_SINK_UPPER_BOUND[row.level]),
      v51: cell2(v51),
      v52: cell2(v52),
      v53: cell2(v53),
    }
  })

  return {
    boundaryMin: {
      v50: 'Dmin',
      v51: cell2(totalV49),
      v52: cell2(0),
      v53: cell2(totalV49),
    },
    rows: dataRows,
    total: {
      densityLevel: '合计',
      v46: cell2(partitionRaw.totals.v20),
      v47: isThree ? cell2(partitionRaw.totals.v21) : EMPTY,
      v48: cell2(partitionRaw.totals.v22),
      v49: cell2(totalV49),
      v50: EMPTY,
      v51: EMPTY,
      v52: EMPTY,
      v53: EMPTY,
    },
  }
}

function buildMisplacedStage2(partitionRaw) {
  if (!partitionRaw) return null

  const stageFeedSum = partitionRaw.totals.v20 + partitionRaw.totals.v21
  if (stageFeedSum <= 1e-9) return null

  const stageDivisor = stageFeedSum / 100

  const rows = partitionRaw.rows.map((row) => {
    const v55 = row.v20
    const v56 = row.v21
    const v57 = v55 / stageDivisor
    const v58 = v56 / stageDivisor
    return { ...row, v55, v56, v57, v58 }
  })

  const n = rows.length
  const totalV57 = rows.reduce((s, r) => s + r.v57, 0)
  const totalV58 = rows.reduce((s, r) => s + r.v58, 0)

  const dataRows = rows.map((row, i) => {
    let v60 = 0
    for (let j = i + 1; j < n; j++) v60 += rows[j].v57
    let v61 = 0
    for (let j = 0; j <= i; j++) v61 += rows[j].v58
    const v62 = v60 + v61
    const isLast = i === n - 1

    return {
      densityLevel: row.densityLevel,
      v55: cell2(row.v55),
      v56: cell2(row.v56),
      v57: cell2(row.v57),
      v58: cell2(row.v58),
      v59: isLast ? 'Dmax' : cell2(FLOAT_SINK_UPPER_BOUND[row.level]),
      v60: cell2(v60),
      v61: cell2(v61),
      v62: cell2(v62),
    }
  })

  return {
    stageDivisor: cell2(stageDivisor),
    boundaryMin: {
      v59: 'Dmin',
      v60: cell2(totalV57),
      v61: cell2(0),
      v62: cell2(totalV57),
    },
    rows: dataRows,
    total: {
      densityLevel: '合计',
      v55: cell2(partitionRaw.totals.v20),
      v56: cell2(partitionRaw.totals.v21),
      v57: cell2(totalV57),
      v58: cell2(totalV58),
      v59: EMPTY,
      v60: EMPTY,
      v61: EMPTY,
      v62: EMPTY,
    },
  }
}

function densityAtLevel(level) {
  if (level === '>2.00') return 2.0
  return FLOAT_SINK_UPPER_BOUND[level] ?? null
}

function sortPointsByX(points) {
  return [...points].sort((a, b) => a[0] - b[0])
}

function interpolateCurveY(points, x) {
  if (!points.length) return 0
  if (x <= points[0][0]) return points[0][1]
  if (x >= points[points.length - 1][0]) return points[points.length - 1][1]
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i]
    const [x2, y2] = points[i + 1]
    if (x >= x1 && x <= x2) {
      if (Math.abs(x2 - x1) < 1e-9) return y1
      return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)
    }
  }
  return points[points.length - 1][1]
}

function findCurveIntersection(pointsA, pointsB, xMin, xMax) {
  let bestX = null
  let bestDiff = Infinity
  let bestY = 0
  for (let x = xMin; x <= xMax; x += 0.001) {
    const diff = Math.abs(interpolateCurveY(pointsA, x) - interpolateCurveY(pointsB, x))
    if (diff < bestDiff) {
      bestDiff = diff
      bestX = x
      bestY = (interpolateCurveY(pointsA, x) + interpolateCurveY(pointsB, x)) / 2
    }
  }
  if (bestX == null || bestDiff > 5) return null
  return { x: bestX, y: bestY }
}

function findCurveMinimum(points, xMin, xMax) {
  let minX = null
  let minY = Infinity
  for (let x = xMin; x <= xMax; x += 0.001) {
    const y = interpolateCurveY(points, x)
    if (y < minY) {
      minY = y
      minX = x
    }
  }
  if (minX == null) return null
  return { x: minX, y: minY }
}

function buildPartitionCurveData(partitionRaw, isThree) {
  const dmin = calcWashabilityDmin()
  const dmax = calcWashabilityDmax()

  const stage1Inner = sortPointsByX(
    partitionRaw.rows
      .map((row) => {
        const x = densityAtLevel(row.level)
        return x != null && row.v25 != null ? [x, row.v25] : null
      })
      .filter(Boolean),
  )
  const stage1 = sortPointsByX([[dmin, 0], ...stage1Inner, [dmax, 100]])

  let stage2 = null
  if (isThree) {
    const stage2Inner = sortPointsByX(
      partitionRaw.rows
        .map((row) => {
          const x = densityAtLevel(row.level)
          return x != null && row.v26 != null ? [x, row.v26] : null
        })
        .filter(Boolean),
    )
    stage2 = sortPointsByX([[dmin, 0], ...stage2Inner, [dmax, 100]])
  }

  return { isThree, stage1, stage2, xMin: 1.2, xMax: 2.4, dmin, dmax }
}

function buildWashabilityCurveData(feedRaw) {
  if (!feedRaw) return null

  const dmin = calcWashabilityDmin()
  const dmax = calcWashabilityDmax()
  const totalAsh = feedRaw.totals.v35 ?? 0

  let floatYield = 0
  let floatAshProd = 0
  const mCurve = [{ ash: 0, yield: 0 }]
  const deltaCurve = [{ density: dmin, yield: 0 }]

  for (const row of feedRaw.rows) {
    floatYield += row.v34
    floatAshProd += (row.v34 * row.v35) / 100
    const ash = floatYield > 1e-9 ? (floatAshProd / floatYield) * 100 : 0
    mCurve.push({ ash, yield: floatYield })

    const density = densityAtLevel(row.level)
    if (density != null) {
      deltaCurve.push({ density, yield: floatYield })
    }
  }

  mCurve.push({ ash: totalAsh, yield: 100 })
  deltaCurve.push({ density: dmax, yield: 100 })

  const maxAsh = Math.max(35, Math.ceil((totalAsh + 5) / 5) * 5)

  return { mCurve, deltaCurve, dmin, dmax, maxAsh }
}

function buildMisplacedStage1CurveData(partitionRaw, isThree) {
  const rows = partitionRaw.rows.map((row) => {
    const v46 = row.v20
    const v47 = isThree ? row.v21 : 0
    const v48 = row.v22
    const v49 = v46 + v47
    return { ...row, v46, v47, v48, v49 }
  })

  const n = rows.length
  const dmin = calcWashabilityDmin()
  const dmax = calcWashabilityDmax()
  const totalV49 = rows.reduce((s, r) => s + r.v49, 0)
  const totalV48 = rows.reduce((s, r) => s + r.v48, 0)

  const contamination = [[dmin, totalV49]]
  const loss = [[dmin, 0]]
  const total = [[dmin, totalV49]]

  rows.forEach((row, i) => {
    let v51 = 0
    for (let j = i + 1; j < n; j++) v51 += rows[j].v49
    let v52 = 0
    for (let j = 0; j <= i; j++) v52 += rows[j].v48
    const x = densityAtLevel(row.level)
    if (x == null) return
    contamination.push([x, v51])
    loss.push([x, v52])
    total.push([x, v51 + v52])
  })

  contamination.push([dmax, 0])
  loss.push([dmax, totalV48])
  total.push([dmax, totalV48])

  const yMaxRaw = Math.max(...total.map((p) => p[1]), 16)
  const yMax = Math.ceil(yMaxRaw / 2) * 2

  return {
    contamination: sortPointsByX(contamination),
    loss: sortPointsByX(loss),
    total: sortPointsByX(total),
    xMin: 1.3,
    xMax: 2.3,
    yMax,
    yInterval: yMax <= 16 ? 2 : Math.ceil(yMax / 8),
  }
}

function buildMisplacedStage2CurveData(partitionRaw) {
  const stageFeedSum = partitionRaw.totals.v20 + partitionRaw.totals.v21
  if (stageFeedSum <= 1e-9) return null

  const stageDivisor = stageFeedSum / 100
  const rows = partitionRaw.rows.map((row) => ({
    ...row,
    v55: row.v20,
    v56: row.v21,
    v57: row.v20 / stageDivisor,
    v58: row.v21 / stageDivisor,
  }))

  const n = rows.length
  const dmin = calcWashabilityDmin()
  const dmax = calcWashabilityDmax()
  const totalV57 = rows.reduce((s, r) => s + r.v57, 0)
  const totalV58 = rows.reduce((s, r) => s + r.v58, 0)

  const contamination = [[dmin, totalV57]]
  const loss = [[dmin, 0]]
  const total = [[dmin, totalV57]]

  rows.forEach((row, i) => {
    let v60 = 0
    for (let j = i + 1; j < n; j++) v60 += rows[j].v57
    let v61 = 0
    for (let j = 0; j <= i; j++) v61 += rows[j].v58
    const x = densityAtLevel(row.level)
    if (x == null) return
    contamination.push([x, v60])
    loss.push([x, v61])
    total.push([x, v60 + v61])
  })

  contamination.push([dmax, 0])
  loss.push([dmax, totalV58])
  total.push([dmax, totalV58])

  const contaminationPts = sortPointsByX(contamination)
  const lossPts = sortPointsByX(loss)
  const totalPts = sortPointsByX(total)
  const xMin = 1.2
  const xMax = 1.7

  const equalError = findCurveIntersection(contaminationPts, lossPts, xMin, xMax)
  const separation = findCurveMinimum(totalPts, xMin, xMax)

  const yMaxRaw = Math.max(...totalPts.map((p) => p[1]), 80)
  const yMax = Math.min(80, Math.ceil(yMaxRaw / 10) * 10)

  return {
    contamination: contaminationPts,
    loss: lossPts,
    total: totalPts,
    xMin,
    xMax,
    yMax: Math.max(yMax, 10),
    equalErrorDensity: equalError?.x ?? null,
    equalErrorY: equalError?.y ?? null,
    separationDensity: separation?.x ?? null,
    separationY: separation?.y ?? null,
  }
}

function buildReportChartData(isThree, partitionRaw, feedRaw) {
  if (!partitionRaw) return null

  return {
    partition: buildPartitionCurveData(partitionRaw, isThree),
    washability: buildWashabilityCurveData(feedRaw),
    misplacedStage1: buildMisplacedStage1CurveData(partitionRaw, isThree),
    misplacedStage2: isThree ? buildMisplacedStage2CurveData(partitionRaw) : null,
  }
}

function buildAppendixTables(isThree) {
  const partitionRaw = buildPartitionRateRaw(isThree)
  if (!partitionRaw) {
    return {
      productYieldCalc: null,
      partitionRateCalc: null,
      calculatedFeed: null,
      washability: null,
      misplacedStage1: null,
      misplacedStage2: null,
      chartData: null,
    }
  }

  const feedRaw = buildCalculatedFeedRaw(isThree, partitionRaw)

  return {
    productYieldCalc: buildProductYieldCalc(isThree),
    partitionRateCalc: buildPartitionRateCalc(isThree),
    calculatedFeed: buildCalculatedFeed(isThree, partitionRaw),
    washability: buildWashability(feedRaw),
    misplacedStage1: buildMisplacedStage1(partitionRaw, isThree),
    misplacedStage2: isThree ? buildMisplacedStage2(partitionRaw) : null,
    chartData: buildReportChartData(isThree, partitionRaw, feedRaw),
  }
}

const reportModel = computed(() => {
  const record = recordData.value
  if (!record) return null

  const isThree = isThreeProductMode.value
  const hasSecondStage = isThree && record.deviceType === '三产品重介'

  const clean = getProductBalance('精煤')
  const middle = getProductBalance('中煤')
  const heavy = getProductBalance('矸石', '矸石/尾煤')
  const boundary1 = getBoundary(1)
  const boundary2 = getBoundary(2)

  const densityStage1Val = resolveDensityStage1(isThree, boundary1)
  const theoreticalDensityVal = resolveTheoreticalDensity(boundary1)

  const deviceSpec = record.deviceModel || record.deviceName || ''

  const epRow = {
    label: '可能偏差 E/(g/cm³)',
    stage1: cell(boundary1?.ep ?? boundary1?.Ep),
    stage2: stageCell(boundary2?.ep ?? boundary2?.Ep, hasSecondStage),
  }

  const performanceRows = [
    {
      layout: 'dual',
      label: '不完善度 I',
      stage1: cell(boundary1?.imperfection ?? boundary1?.Imperfection),
      stage2: stageCell(boundary2?.imperfection ?? boundary2?.Imperfection, hasSecondStage),
    },
    {
      layout: 'full',
      label: '数量效率 ηe/%',
      value: cell(findEvalIndicator('数量效率')),
    },
    {
      layout: 'full',
      label: '灰分误差 Ae/%',
      value: cell(findEvalIndicator('灰分误差')),
    },
    {
      layout: 'dual',
      label: '总错配物含量 M0/%',
      stage1: cell(findEvalIndicator('总错配物')),
      stage2: EMPTY,
    },
    {
      layout: 'dual',
      label: '等误密度/(g/cm³)',
      stage1: cell(boundary1?.delta50 ?? boundary1?.Delta50),
      stage2: stageCell(boundary2?.delta50 ?? boundary2?.Delta50, hasSecondStage),
    },
    {
      layout: 'wide',
      label: '邻近密度物含量 (±0.1 g/cm³)/%',
      value: cell(findEvalIndicator('邻近密度')),
    },
  ]

  return {
    testNo: cellText(record.recordNo),
    testLocation: cellText(record.location),
    testDate: formatDate(record.recordDate),
    deviceSpec: cellText(deviceSpec),
    feedCoalType: cellText(record.feedCoalType),
    feedSize: cellText(getOpParam('入料粒度范围')),
    feedAsh: cell(calcFeedAshPct()),
    operationNature: '重选设备工艺',
    capacity: cell(getOpParam('给料速度')),
    testDuration: cell(getOpParam('采样时间')),
    products: {
      clean: {
        yield: cell(clean?.productYieldPct ?? clean?.ProductYieldPct),
        ash: cell(clean?.ashPct ?? clean?.AshPct),
      },
      middle: {
        yield: isThree ? cell(middle?.productYieldPct ?? middle?.ProductYieldPct) : EMPTY,
        ash: isThree ? cell(middle?.ashPct ?? middle?.AshPct) : EMPTY,
      },
      heavy: {
        yield: cell(heavy?.productYieldPct ?? heavy?.ProductYieldPct),
        ash: cell(heavy?.ashPct ?? heavy?.AshPct),
      },
    },
    densityStage1: cell(densityStage1Val),
    densityStage2: hasSecondStage ? cell(getOpParam('二段介质密度')) : EMPTY,
    gammaT: cell(findEvalIndicator('理论精煤产率')),
    theoreticalDensity: cell(theoreticalDensityVal),
    feedRate: cell(getOpParam('给料速度')),
    epRow,
    performanceRows,
    remark: cellText(record.remark) === EMPTY ? EMPTY : cellText(record.remark),
    reportOrg: cellText(record.reportOrg),
    densityAnalysis: buildDensityAnalysis(isThree),
    ...buildAppendixTables(isThree),
  }
})

function resolveRecordId(row) {
  const id = row?.id ?? row?.Id
  return id != null && id !== '' ? Number(id) : 0
}

function onClosed() {
  detail.value = null
}

async function open(row) {
  const id = resolveRecordId(row)
  if (!id) {
    ElMessage.error('记录 ID 无效')
    return
  }

  loading.value = true
  visible.value = true
  detail.value = null

  try {
    const res = await GetZxRecordDetail(id)
    if (res.code !== 200) {
      ElMessage.error(res.msg || '加载报告失败')
      visible.value = false
      return
    }
    detail.value = res.data
  } catch {
    ElMessage.error('加载报告失败')
    visible.value = false
  } finally {
    loading.value = false
  }
}

function openWithDetail(data) {
  const record = data?.record ?? data?.Record
  if (!record) {
    ElMessage.error('报告数据无效')
    return
  }
  detail.value = data
  visible.value = true
}

defineExpose({ open, openWithDetail, detail })
</script>

<style scoped lang="less">
.zx-info {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: #eef1f5;
}

.zx-info__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(16 * 100vw / var(--design-w));
  padding: calc(16 * 100vh / var(--design-h)) calc(24 * 100vw / var(--design-w));
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}

.zx-info__title {
  margin: 0;
  font-size: calc(20 * 100vw / var(--design-w));
  font-weight: 600;
  color: #000;
}

.zx-info__subtitle {
  margin: calc(6 * 100vh / var(--design-h)) 0 0;
  font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  color: #909399;
}

.zx-info__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: calc(24 * 100vh / var(--design-h)) calc(24 * 100vw / var(--design-w));
}

.report-sheet {
  max-width: 1100px;
  margin: 0 auto;
  padding: calc(28 * 100vh / var(--design-h)) calc(32 * 100vw / var(--design-w));
  background: #fff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  --report-font-size: max(12px, calc(13 * 100vw / var(--design-w)));
  --report-title-font-size: max(14px, calc(15 * 100vw / var(--design-w)));
}

.report-appendix {
  margin-top: calc(28 * 100vh / var(--design-h));
  padding-top: calc(8 * 100vh / var(--design-h));
}

.report-table-title {
  margin: 0 0 calc(16 * 100vh / var(--design-h));
  text-align: center;
  font-size: var(--report-title-font-size);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #000;

  &--first {
    margin-bottom: calc(20 * 100vh / var(--design-h));
  }
}

.report-sheet__org {
  margin: calc(16 * 100vh / var(--design-h)) 0 0;
  text-align: right;
  font-size: var(--report-font-size);
  color: #606266;
}

.report-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: var(--report-font-size);
  color: #000;

  td {
    border: 1px solid #000;
    padding: calc(7 * 100vh / var(--design-h)) calc(6 * 100vw / var(--design-w));
    vertical-align: middle;
    line-height: 1.4;
    word-break: break-word;
    text-align: center;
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
      min-height: calc(44 * 100vh / var(--design-h));
    }
  }

  &__index-row td {
    color: #333;
    background: #fff;
  }

  &__total-row {
    font-weight: 700;

    .report-table__label,
    .report-table__value {
      font-weight: 700;
      background: #fafafa;
    }
  }
}

.report-table-note {
  margin: calc(12 * 100vh / var(--design-h)) 0 0;
  font-size: var(--report-font-size);
  color: #000;
  line-height: 1.6;
}
</style>

<style lang="less">
.zx-info-dialog.el-dialog {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  margin: 0 !important;
  width: 100vw !important;
  max-width: 100vw !important;
  height: 100vh !important;
  height: 100dvh !important;
  max-height: 100vh !important;
  max-height: 100dvh !important;
  padding: 0;
  border-radius: 0;
  overflow: hidden;
}

.zx-info-dialog .el-dialog__header {
  display: none;
  margin: 0;
  padding: 0;
}

.zx-info-dialog .el-dialog__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100%;
  padding: 0;
  overflow: hidden;
}

.zx-info-dialog .el-dialog__body > * {
  flex: 1;
  min-height: 0;
  height: 100%;
}
</style>
