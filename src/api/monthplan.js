import http from '@/axios';

export const MonthAdd = (data) => {
  return http.post({
    url: `/api/ProductionPlan/MonthAdd`,
    data
  });
};

export const GetMonthPlanDetails = (planID) => {
  return http.post({
    url: `/api/ProductionPlan/GetMonthPlanDetails?planID=${planID}`
  });
};

export const MonthUpdate = (data) => {
  return http.post({
    url: `/api/ProductionPlan/MonthUpdate`,
    data
  });
};

export const MonthDelete = (planID) => {
  return http.post({
    url: `/api/ProductionPlan/MonthDelete?planID=${planID}`
  });
};

export const CreateDay = (planID) => {
  return http.post({
    url: `/api/ProductionPlan/CreateDay?planID=${planID}`
  });
};

export const DayGet = (planID) => {
  return http.get({
    url: `/api/ProductionPlan/DayGet?planID=${planID}`
  });
};