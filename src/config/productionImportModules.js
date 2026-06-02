/** 生产分析页导入配置（预览、编辑、按日期+煤种覆盖） */
export const PRODUCTION_IMPORT_MODULES = {
  quality: {
    title: '煤质化验',
    apiBase: '/api/quality',
    templateFilename: '煤质化验导入模板.xlsx',
    dateField: 'testDate',
    overwriteHint: '保存时按「化验时间 + 采样地点 + 样品编号/采样时间」覆盖库中已有记录',
    rowKey: (r) =>
      `${r.testDate}|${r.sampleLocation}|${r.sampleCode ?? ''}|${r.sampleTime ?? r.sampleTimeStart ?? ''}`,
    existingKey: (x) =>
      `${x.testDate}|${x.sampleLocation}|${x.sampleCode ?? ''}|${x.sampleTime ?? x.sampleTimeStart ?? ''}`,
    columns: [
      { prop: 'testDate', label: '化验时间', type: 'date', width: 138, fixed: true },
      {
        prop: 'sampleLocation',
        label: '采样地点/送样名称',
        type: 'select',
        width: 130,
        options: ['原煤', '混煤', '块精煤']
      },
      { prop: 'sampleTime', label: '采样时间', type: 'text', width: 120 },
      { prop: 'sampleCode', label: '样品编号', type: 'text', width: 100 },
      { prop: 'coalType', label: '煤种', type: 'text', width: 90 },
      { prop: 'mt', label: '全水 Mt (%)', type: 'number', width: 100, precision: 2 },
      { prop: 'mad', label: 'Mad (%)', type: 'number', width: 100, precision: 2 },
      { prop: 'ad', label: '灰分 Ad (%)', type: 'number', width: 100, precision: 2 },
      { prop: 'vdaf', label: 'Vdaf (%)', type: 'number', width: 100, precision: 2 },
      { prop: 'stD', label: '全硫 St,d (%)', type: 'number', width: 108, precision: 2 },
      { prop: 'qgrD', label: 'Qgr,d (MJ/kg)', type: 'number', width: 118, precision: 2 },
      { prop: 'qnetAr', label: 'Qnet,ar (kcal/kg)', type: 'number', width: 128, precision: 2 }
    ]
  },
  sales: {
    title: '商品煤销售',
    apiBase: '/api/sales',
    templateFilename: '商品煤销售导入模板.xlsx',
    dateField: 'saleDate',
    overwriteHint: '保存时按「日期 + 煤种类型」覆盖库中已有记录',
    rowKey: (r) => `${r.saleDate}|${r.coalType}`,
    existingKey: (x) => `${x.saleDate}|${x.coalType}`,
    columns: [
      { prop: 'saleDate', label: '日期', type: 'date', width: 138, fixed: true },
      { prop: 'coalType', label: '煤种类型', type: 'text', width: 96, fixed: true },
      { prop: 'trainCount', label: '火车列数', type: 'number', width: 88, precision: 0 },
      { prop: 'trainCars', label: '装车节数', type: 'number', width: 88, precision: 0 },
      { prop: 'trainTonnage', label: '吨位0点-0点', type: 'number', width: 108, precision: 2 },
      { prop: 'truckMixedCount', label: '混煤2装车辆', type: 'number', width: 100, precision: 0 },
      { prop: 'truckMixedTonnage', label: '混煤吨位', type: 'number', width: 96, precision: 2 },
      { prop: 'truckLumpCount', label: '三八块装车辆', type: 'number', width: 104, precision: 0 },
      { prop: 'truckLumpTonnage', label: '块煤吨位', type: 'number', width: 96, precision: 2 },
      { prop: 'gangueCompany1Vehicles', label: '矸石车(煤矿运营)', type: 'number', width: 120, precision: 0 },
      { prop: 'gangueCompany2Vehicles', label: '矸石车(泰新隆)', type: 'number', width: 112, precision: 0 },
      { prop: 'gangueCompany1Tonnage', label: '矸石吨(煤矿运营)', type: 'number', width: 120, precision: 2 },
      { prop: 'gangueCompany2Tonnage', label: '矸石吨(泰新隆)', type: 'number', width: 112, precision: 2 }
    ]
  },
  consumption: {
    title: '生产消耗',
    apiBase: '/api/consumption',
    templateFilename: '生产消耗导入模板.xlsx',
    dateField: 'recordDate',
    overwriteHint: '保存时按「日期」覆盖库中已有记录',
    rowKey: (r) => `${r.recordDate}`,
    existingKey: (x) => `${x.recordDate}`,
    columns: [
      { prop: 'recordDate', label: '日期', type: 'date', width: 138, fixed: true },
      { prop: 'screening', label: '筛选量(吨)B', type: 'number', width: 108, precision: 2 },
      { prop: 'screeningExtra', label: '筛选量(吨)C', type: 'number', width: 108, precision: 2 },
      { prop: 'washing', label: '入洗量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'cleanCoal', label: '精煤量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'lumpCleanCoal', label: '块精煤量(吨)', type: 'number', width: 108, precision: 2 },
      { prop: 'gangue', label: '922矸石量(吨)', type: 'number', width: 112, precision: 2 },
      { prop: 'slime', label: '煤泥量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'electricity', label: '电耗(KW·h)', type: 'number', width: 108, precision: 2 },
      { prop: 'flocculant', label: '药耗絮凝剂(25Kg/袋)', type: 'number', width: 132, precision: 0 },
      { prop: 'coagulant', label: '药耗凝聚剂(25Kg/袋)', type: 'number', width: 132, precision: 0 },
      { prop: 'medium', label: '介耗(t)', type: 'number', width: 96, precision: 2 },
      { prop: 'water', label: '水耗(m3)', type: 'number', width: 96, precision: 2 }
    ]
  },
  inventory: {
    title: '生产物资库存',
    apiBase: '/api/inventory',
    templateFilename: '生产物资库存导入模板.xlsx',
    dateField: 'recordDate',
    overwriteHint: '保存时按「日期」覆盖库中已有记录',
    rowKey: (r) => `${r.recordDate}`,
    existingKey: (x) => `${x.recordDate}`,
    columns: [
      { prop: 'recordDate', label: '日期', type: 'date', width: 138, fixed: true },
      { prop: 'whiteReagent', label: '白药(袋)', type: 'number', width: 100, precision: 0 },
      { prop: 'yellowReagent', label: '黄药(袋)', type: 'number', width: 100, precision: 0 },
      { prop: 'medium', label: '介质(吨)', type: 'number', width: 100, precision: 2 }
    ]
  },
  belt: {
    title: '皮带秤',
    apiBase: '/api/belt',
    templateFilename: '皮带秤导入模板.xlsx',
    dateField: 'recordDate',
    overwriteHint: '保存时按「日期 + 班次」覆盖库中已有记录（Excel 宽表每行日期展开为三班次）',
    rowKey: (r) => `${r.recordDate}|${r.shift}`,
    existingKey: (x) => `${x.recordDate}|${x.shift}`,
    columns: [
      { prop: 'recordDate', label: '日期', type: 'date', width: 120, fixed: true },
      {
        prop: 'shift',
        label: '班次',
        type: 'select',
        width: 88,
        fixed: true,
        options: ['0点班', '8点班', '4点班']
      },
      { prop: 'scale2301', label: '2301皮带秤(t)', type: 'number', width: 108, precision: 2 },
      { prop: 'scale2401', label: '2401皮带秤(t)', type: 'number', width: 108, precision: 2 },
      { prop: 'scale3702', label: '3702皮带秤(t)', type: 'number', width: 108, precision: 2 },
      { prop: 'scale8302', label: '8302/3901皮带秤(t)', type: 'number', width: 120, precision: 2 },
      { prop: 'scale920', label: '920皮带秤(t)', type: 'number', width: 100, precision: 2 },
      { prop: 'scale921', label: '921皮带秤(t)', type: 'number', width: 100, precision: 2 },
      { prop: 'scale926', label: '926皮带秤(t)', type: 'number', width: 100, precision: 2 },
      { prop: 'scale922', label: '922皮带秤(t)', type: 'number', width: 100, precision: 2 },
      { prop: 'scale8301', label: '8301皮带秤(t)', type: 'number', width: 108, precision: 2 },
      { prop: 'scale8303', label: '8303皮带秤(t)', type: 'number', width: 108, precision: 2 },
      { prop: 'scale8363', label: '8363皮带秤(t)', type: 'number', width: 108, precision: 2 },
      { prop: 'scale8364', label: '8364皮带秤(t)', type: 'number', width: 108, precision: 2 }
    ]
  },
  feeder: {
    title: '给煤机运行',
    apiBase: '/api/feeder',
    templateFilename: '给煤机运行记录导入模板.xlsx',
    dateField: 'recordDate',
    overwriteHint:
      '保存时按「日期 + 班次 + 类型 + 给煤机编号 + 起始时间」覆盖；支持导入客户宽表（原煤/末煤分 sheet）',
    rowKey: (r) =>
      `${r.recordDate}|${r.shift}|${r.feederType}|${r.feederNo}|${r.startTime ?? ''}`,
    existingKey: (x) =>
      `${x.recordDate}|${x.shift}|${x.feederType}|${x.feederNo}|${x.startTime ?? ''}`,
    columns: [
      { prop: 'recordDate', label: '日期', type: 'date', width: 110, fixed: true },
      {
        prop: 'shift',
        label: '班次',
        type: 'select',
        width: 88,
        fixed: true,
        options: ['0点班', '8点班', '4点班']
      },
      {
        prop: 'feederType',
        label: '类型',
        type: 'select',
        width: 72,
        options: ['原煤', '末煤']
      },
      { prop: 'feederNo', label: '给煤机编号', type: 'text', width: 100 },
      { prop: 'startTime', label: '起始时间', type: 'time', width: 96 },
      { prop: 'endTime', label: '结束时间', type: 'time', width: 96 },
      { prop: 'durationMinutes', label: '合计（分钟）', type: 'number', width: 100, precision: 0 },
      { prop: 'operatorName', label: '记录员', type: 'text', width: 88 }
    ]
  },
  downtime: {
    title: '误时管理',
    apiBase: '/api/downtime',
    templateFilename: '误时管理导入模板.xlsx',
    dateField: 'recordDate',
    overwriteHint:
      '保存时按「日期 + 车间 + 开始时间 + 故障原因」覆盖；支持导入客户误时表（快装/筛分/主洗/电工 分 sheet，时间列如 17:55-18:19）',
    rowKey: (r) => `${r.recordDate}|${r.workshop}|${r.startTime}|${r.faultReason}`,
    existingKey: (x) => `${x.recordDate}|${x.workshop}|${x.startTime}|${x.faultReason}`,
    columns: [
      { prop: 'recordDate', label: '日期', type: 'date', width: 110, fixed: true },
      {
        prop: 'workshop',
        label: '车间',
        type: 'select',
        width: 80,
        fixed: true,
        options: ['快装', '筛分', '主洗', '电工']
      },
      { prop: 'startTime', label: '开始时间', type: 'text', width: 150 },
      { prop: 'endTime', label: '结束时间', type: 'text', width: 150 },
      { prop: 'durationMinutes', label: '停机时长(分钟)', type: 'number', width: 120, precision: 0 },
      { prop: 'faultReason', label: '运行问题/故障原因', type: 'text', width: 200 },
      {
        prop: 'causeCategory',
        label: '原因分类',
        type: 'select',
        width: 100,
        options: ['机械故障', '电气故障', '工艺问题', '操作失误', '外部因素', '检修维护', '未分类']
      },
      { prop: 'isEmergencyStop', label: '急停', type: 'text', width: 60 },
      { prop: 'remark', label: '备注', type: 'text', width: 100 }
    ]
  },
  maintenance: {
    title: '设备检修',
    apiBase: '/api/maintenance',
    templateFilename: '设备检修导入模板.xlsx',
    dateField: 'planDate',
    overwriteHint: '保存时按「日期 + 车间 + 检修内容」覆盖库中已有记录；支持导入客户「检修计划」宽表',
    rowKey: (r) => `${r.planDate}|${r.workshop}|${r.content}`,
    existingKey: (x) => `${x.planDate}|${x.workshop}|${x.content}`,
    columns: [
      { prop: 'planDate', label: '日期', type: 'date', width: 110, fixed: true },
      {
        prop: 'workshop',
        label: '车间',
        type: 'select',
        width: 100,
        fixed: true,
        options: ['原煤车间', '主洗车间', '电工班组', '外委']
      },
      { prop: 'content', label: '检修内容（含风险等级）', type: 'text', width: 220 },
      { prop: 'personnel', label: '检修人员', type: 'text', width: 100 },
      { prop: 'actualDuration', label: '实际检修时间', type: 'text', width: 110 },
      {
        prop: 'shift',
        label: '检修班次',
        type: 'select',
        width: 88,
        options: ['0点班', '8点班', '4点班']
      },
      { prop: 'verifier', label: '验收人', type: 'text', width: 88 },
      { prop: 'completionStatus', label: '完成情况', type: 'text', width: 88 }
    ]
  },
  washing: {
    title: '原煤入洗',
    apiBase: '/api/production/washing',
    templateFilename: '原煤入洗导入模板.xlsx',
    dateField: 'recordDate',
    rowKey: (r) => `${r.recordDate}|${r.shift}`,
    existingKey: (x) => `${x.recordDate}|${x.shift}`,
    columns: [
      { prop: 'recordDate', label: '日期', type: 'date', width: 120, fixed: true },
      {
        prop: 'shift',
        label: '班次',
        type: 'select',
        width: 88,
        fixed: true,
        options: ['0点班', '8点班', '4点班']
      },
      { prop: 'screening', label: '筛选量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'bypass', label: '旁路量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'washing', label: '入洗量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'mixedCoal', label: '混煤量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'cleanCoal', label: '块精煤产量(吨)', type: 'number', width: 112, precision: 2 },
      { prop: 'gangueWash', label: '入洗矸石量(吨)', type: 'number', width: 112, precision: 2 },
      { prop: 'bypassTds', label: '旁路TDS矸石(吨)', type: 'number', width: 120, precision: 2 },
      { prop: 'washTds', label: '入洗TDS矸石(吨)', type: 'number', width: 120, precision: 2 },
      { prop: 'slime', label: '煤泥量(吨)', type: 'number', width: 100, precision: 2 },
      { prop: 'slimeBoard', label: '煤泥板数', type: 'number', width: 88, precision: 0 },
      { prop: 'flocculant', label: '絮凝剂(袋)', type: 'number', width: 108, precision: 2 },
      { prop: 'coagulant', label: '凝聚剂(袋)', type: 'number', width: 108, precision: 2 },
      { prop: 'mediumCost', label: '介耗(t)', type: 'number', width: 96, precision: 2 },
      { prop: 'startTime', label: '开机时间', type: 'text', width: 96 },
      { prop: 'runningTime', label: '带煤(分)', type: 'number', width: 88, precision: 0 }
    ]
  },
  fineCoal: {
    title: '末煤煤质',
    apiBase: '/api/fine-coal',
    templateFilename: '末煤煤质导入模板.xlsx',
    dateField: 'reportDate',
    overwriteHint: '保存时按「日期」覆盖库中已有记录',
    rowKey: (r) => r.reportDate,
    existingKey: (x) => x.reportDate,
    columns: [
      { prop: 'reportDate', label: '日期', type: 'date', width: 120, fixed: true },
      { prop: 'mt', label: '全水分（Mt/%）', type: 'number', width: 120, precision: 2 },
      { prop: 'ad', label: '灰分（Ad/%）', type: 'number', width: 110, precision: 2 },
      { prop: 'qnetAr', label: '低位发热量（Qnet/(kcl/Kg)）', type: 'number', width: 168, precision: 2 }
    ]
  }
}
