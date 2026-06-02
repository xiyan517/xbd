import { defineStore } from 'pinia'

/** 高压停送电 · 演示状态（与后端解耦，刷新恢复默认种子） */
export const HV_STATUS = ['待提交', '待审批', '已批准', '作业中', '已完成', '已取消'] as const

export type HvStatus = (typeof HV_STATUS)[number]

export type HighVoltageRow = {
  id: string
  applyNo: string
  deviceName: string
  planStart: string
  planEnd: string
  workContent: string
  safetyMeasures: string
  attachmentName: string
  status: HvStatus
  applicant: string
  applyTime: string
  remark: string
}

export type SubstationRow = {
  id: string
  shiftDate: string
  shift: string
  handoverPerson: string
  receivePerson: string
  powerSupplyStatus: string
  equipmentStatus: string
  alarmRecords: string
  operationRecords: string
  toolsStatus: string
  remark: string
}

function seedHighVoltage(): HighVoltageRow[] {
  const d = new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return [
    {
      id: 'hv1',
      applyNo: `HV${ymd}0001`,
      deviceName: '35kV 进线柜',
      planStart: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)} 08:00:00`,
      planEnd: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)} 12:00:00`,
      workContent: '清扫、紧固端子',
      safetyMeasures: '停电、验电、挂牌',
      attachmentName: '安全措施卡.pdf（演示）',
      status: '待审批',
      applicant: '张三',
      applyTime: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)} 07:30:00`,
      remark: ''
    },
    {
      id: 'hv2',
      applyNo: `HV${ymd}0002`,
      deviceName: '浓缩机高压柜',
      planStart: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)} 14:00:00`,
      planEnd: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)} 16:00:00`,
      workContent: '更换综保插件',
      safetyMeasures: '停电挂牌',
      attachmentName: '',
      status: '待提交',
      applicant: '李四',
      applyTime: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)} 09:00:00`,
      remark: '演示数据'
    }
  ]
}

function seedSubstation(): SubstationRow[] {
  return [
    {
      id: 'sub1',
      shiftDate: new Date().toISOString().slice(0, 10),
      shift: '早班',
      handoverPerson: '王五',
      receivePerson: '赵六',
      powerSupplyStatus: '两路电源正常',
      equipmentStatus: '馈线无告警',
      alarmRecords: '无',
      operationRecords: '试操作合闸一次',
      toolsStatus: '绝缘用具齐全',
      remark: '演示'
    }
  ]
}

export const useProductionSupplyMockStore = defineStore('productionSupplyMock', {
  state: () => ({
    highVoltageList: seedHighVoltage() as HighVoltageRow[],
    highVoltageSeq: 3,
    substationList: seedSubstation() as SubstationRow[],
    substationSeq: 2
  }),
  getters: {
    hvStatistics(state) {
      const pending = state.highVoltageList.filter((r) => r.status === '待审批').length
      const today = new Date().toISOString().slice(0, 10)
      const todayNew = state.highVoltageList.filter((r) => r.applyTime.startsWith(today)).length
      return { pendingApproval: pending, todayNew }
    }
  },
  actions: {
    resetHighVoltage() {
      this.highVoltageList = seedHighVoltage()
      this.highVoltageSeq = 3
    },
    resetSubstation() {
      this.substationList = seedSubstation()
      this.substationSeq = 2
    },
    nextApplyNo() {
      const d = new Date()
      const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
      const n = String(this.highVoltageSeq++).padStart(4, '0')
      return `HV${ymd}${n}`
    },
    addHighVoltage(row: Omit<HighVoltageRow, 'id' | 'applyNo'>) {
      const id = `hv_${Date.now()}`
      const applyNo = this.nextApplyNo()
      this.highVoltageList.unshift({ ...row, id, applyNo })
      return id
    },
    updateHighVoltage(id: string, patch: Partial<HighVoltageRow>) {
      const i = this.highVoltageList.findIndex((r) => r.id === id)
      if (i >= 0) this.highVoltageList[i] = { ...this.highVoltageList[i], ...patch }
    },
    deleteHighVoltage(id: string) {
      this.highVoltageList = this.highVoltageList.filter((r) => r.id !== id)
    },
    addSubstation(row: Omit<SubstationRow, 'id'>) {
      const id = `sub_${Date.now()}`
      this.substationList.unshift({ ...row, id })
    },
    updateSubstation(id: string, patch: Partial<SubstationRow>) {
      const i = this.substationList.findIndex((r) => r.id === id)
      if (i >= 0) this.substationList[i] = { ...this.substationList[i], ...patch }
    },
    deleteSubstation(id: string) {
      this.substationList = this.substationList.filter((r) => r.id !== id)
    }
  }
})
