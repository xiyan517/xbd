import http from '@/axios'

export const GetPeriodicConfigList = (data) =>
  http.post({ url: '/api/Maintenance/GetPeriodicConfigList', data })
export const SavePeriodicConfig = (data) =>
  http.post({ url: '/api/Maintenance/SavePeriodicConfig', data })
export const DelPeriodicConfig = (data) =>
  http.post({ url: '/api/Maintenance/DelPeriodicConfig', data })

export const GetPeriodicAlarmList = (data) =>
  http.post({ url: '/api/Maintenance/GetPeriodicAlarmList', data })
export const SaveAlarmDispatch = (data) =>
  http.post({ url: '/api/Maintenance/SaveAlarmDispatch', data })
export const ConfirmMaintenanceAlarm = (data) =>
  http.post({ url: '/api/Maintenance/ConfirmMaintenanceAlarm', data })

export const GetRoutineList = (data) => http.post({ url: '/api/Maintenance/GetRoutineList', data })
export const SaveRoutine = (data) => http.post({ url: '/api/Maintenance/SaveRoutine', data })
export const DelRoutine = (data) => http.post({ url: '/api/Maintenance/DelRoutine', data })

export const GetOverhaulList = (data) => http.post({ url: '/api/Maintenance/GetOverhaulList', data })
export const SaveOverhaul = (data) => http.post({ url: '/api/Maintenance/SaveOverhaul', data })
export const DelOverhaul = (data) => http.post({ url: '/api/Maintenance/DelOverhaul', data })

export const GetAccidentList = (data) => http.post({ url: '/api/Maintenance/GetAccidentList', data })
export const SaveAccident = (data) => http.post({ url: '/api/Maintenance/SaveAccident', data })
export const DelAccident = (data) => http.post({ url: '/api/Maintenance/DelAccident', data })

export const GetMaintenanceQueryList = (data) =>
  http.post({ url: '/api/Maintenance/GetMaintenanceQueryList', data })
export const ExportMaintenanceQuery = (data) =>
  http.post({ url: '/api/Maintenance/ExportMaintenanceQuery', data })
