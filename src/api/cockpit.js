import http from '@/axios'

const configBase = '/api/cockpit/config'

export const cockpitSiloThresholdList = () =>
  http.get({ url: `${configBase}/silo-threshold` })

export const cockpitSiloThresholdSave = (data) =>
  http.put({ url: `${configBase}/silo-threshold`, data })

export const cockpitSiloThresholdSyncTypes = () =>
  http.post({ url: `${configBase}/silo-threshold/sync-types`, data: {} })

export const cockpitOilStatistics = (data) =>
  http.post({ url: '/api/cockpit/energy/oil/statistics', data })

export const cockpitBoardHome = () => http.get({ url: '/api/cockpit/board/home' })

/** searchType: 1班 2日 3月 4年 */
export const cockpitBoardEnergy = (params) =>
  http.get({ url: '/api/cockpit/board/energy', params })

export const cockpitBoardAlarm = () => http.get({ url: '/api/cockpit/board/alarm' })
export const cockpitBoardYield = () => http.get({ url: '/api/cockpit/board/yield' })
export const cockpitBoardFineCoal = () => http.get({ url: '/api/cockpit/board/fine-coal' })
export const cockpitBoardEquipment = () => http.get({ url: '/api/cockpit/board/equipment' })
export const cockpitBoardEnergyAnalysis = () =>
  http.get({ url: '/api/cockpit/board/energy-analysis' })
