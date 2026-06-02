import http from '@/axios';

export const AnnualAdd = (data) => {
  return http.post({
    url: `/api/ProductionPlan/AnnualAdd`,
    data
  });
};

export const GetAnnualPlanDetails = (planID) => {
  return http.post({
    url: `/api/ProductionPlan/GetAnnualPlanDetails?planID=${planID}`
  });
};

export const AnnualUpdate = (data) => {
  return http.post({
    url: `/api/ProductionPlan/AnnualUpdate`,
    data
  });
};

export const AnnualDelete = (planID) => {
  return http.post({
    url: `/api/ProductionPlan/AnnualDelete?planID=${planID}`
  });
};