import { PRODUCTION_IMPORT_MODULES } from './productionImportModules'

function fieldsFromColumns(columns, { required = [], lockOnEdit = [] } = {}) {
  return columns.map((c) => ({
    prop: c.prop,
    label: c.label,
    type: c.type || 'text',
    options: c.options,
    precision: c.precision,
    required: required.includes(c.prop),
    lockOnEdit: lockOnEdit.includes(c.prop),
  }))
}

function fromImport(key, opts = {}) {
  const m = PRODUCTION_IMPORT_MODULES[key]
  return {
    title: m.title,
    apiBase: m.apiBase,
    showImport: opts.showImport ?? false,
    fields: fieldsFromColumns(m.columns, {
      required: opts.required ?? [],
      lockOnEdit: opts.lockOnEdit ?? [],
    }),
  }
}

/** 生产分析页「新增/编辑填报」表单配置 */
export const PRODUCTION_ENTRY_MODULES = {
  quality: fromImport('quality', {
    required: ['testDate', 'sampleLocation'],
    lockOnEdit: ['testDate', 'sampleLocation'],
  }),
  washing: fromImport('washing', {
    showImport: true,
    required: ['recordDate', 'shift', 'screening', 'washing', 'cleanCoal', 'gangueWash'],
    lockOnEdit: ['recordDate', 'shift'],
  }),
  sales: fromImport('sales', {
    required: ['saleDate', 'coalType'],
    lockOnEdit: ['saleDate', 'coalType'],
  }),
  consumption: fromImport('consumption', {
    required: ['recordDate'],
    lockOnEdit: ['recordDate'],
  }),
  inventory: fromImport('inventory', {
    required: ['recordDate'],
    lockOnEdit: ['recordDate'],
  }),
  belt: fromImport('belt', {
    required: ['recordDate', 'shift'],
    lockOnEdit: ['recordDate', 'shift'],
  }),
  feeder: fromImport('feeder', {
    required: ['recordDate', 'shift', 'feederType', 'feederNo', 'startTime', 'endTime'],
    lockOnEdit: ['recordDate', 'shift', 'feederType', 'feederNo'],
  }),
  downtime: fromImport('downtime', {
    required: ['recordDate', 'workshop', 'startTime', 'faultReason'],
    lockOnEdit: ['recordDate', 'workshop'],
  }),
  maintenance: fromImport('maintenance', {
    required: ['planDate', 'workshop', 'content'],
    lockOnEdit: ['planDate', 'workshop'],
  }),
  fineCoal: fromImport('fineCoal', {
    required: ['reportDate'],
    lockOnEdit: ['reportDate'],
  }),
}
