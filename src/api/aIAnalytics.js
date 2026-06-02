import http from '@/axios';

export const predictAnalytics = (data) => {
  return http.post({
    url: `api/predict`,
    data,
  });
};
export const AlarmAnalysisDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/AlarmAnalysisDelete?ID=${ID}`
  });
};
export const AlarmConfigDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/AlarmConfigDelete?ID=${ID}`
  });
};
export const SaveAlarmConfig = (data) => {
  return http.post({
    url: `/api/Analysis/SaveAlarmConfig`,
    data
  });
};

export const FlatConfigDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/FlatConfigDelete?ID=${ID}`
  });
};
export const SaveFlatConfig = (data) => {
  return http.post({
    url: `/api/Analysis/SaveFlatConfig`,
    data
  });
};
export const FlatConfigReasonDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/FlatConfigReasonDelete?ID=${ID}`
  });
};
export const SaveFlatReasonConfig = (data) => {
  return http.post({
    url: `/api/Analysis/SaveFlatReasonConfig`,
    data
  });
};

export const TechPrecyieldDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/TechPrecyieldDelete?ID=${ID}`
  });
};

export const TechPrecyieldConfigDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/TechPrecyieldConfigDelete?ID=${ID}`
  });
};
export const SaveTechPrecyieldConfig = (data) => {
  return http.post({
    url: `/api/Analysis/SaveTechPrecyieldConfig`,
    data
  });
};

export const AlarmMediumDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/AlarmMediumDelete?ID=${ID}`
  });
};

export const MediumDelete = (ID) => {
  return http.post({
    url: `/api/Analysis/MediumDelete?ID=${ID}`
  });
};
export const SaveMediumConfig = (data) => {
  return http.post({
    url: `/api/Analysis/SaveMediumConfig`,
    data
  });
};