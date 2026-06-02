import http from '@/axios';

/** 分页列表（TablePage） */
export const GetEnergyAlertThresholdPage = (data) => {
  return http.post({ url: '/api/EnergyAlert/GetThresholdPage', data });
};

export const SaveEnergyAlertThreshold = (data) => {
  return http.post({ url: '/api/EnergyAlert/SaveThreshold', data });
};

export const DeleteEnergyAlertThreshold = (id) => {
  return http.post({ url: `/api/EnergyAlert/DeleteThreshold?id=${id}` });
};

export const EvaluateEnergyAlertsNow = () => {
  return http.post({ url: '/api/EnergyAlert/EvaluateNow' });
};

export const GetEnergyAlertLogs = (data) => {
  return http.post({ url: '/api/EnergyAlert/GetAlertLogs', data });
};
