import http from '@/axios';

export const GetDayPlanDetails = (planID) => {
  return http.post({
    url: `/api/ProductionPlan/GetDayPlanDetails?planID=${planID}`
  });
};

export const DayUpdate = (data) => {
  return http.post({
    url: `/api/ProductionPlan/DayUpdate`,
    data
  });
};