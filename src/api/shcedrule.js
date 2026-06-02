import http from '@/axios';

export const AddSchedRule = (data) => {
  return http.post({
    url: `/api/SchedRule/Add`,
    data
  });
};

export const GetCycleRules = (subID) => {
  return http.get({
    url: `/api/SchedRule/GetCycleRules?subID=${subID}`
  });
};

export const UpdateSchedRule = (data) => {
  return http.post({
    url: `/api/SchedRule/Update`,
    data
  });
};

export const DelSchedRule = (subID) => {
  return http.post({
    url: `/api/SchedRule/Del?subID=${subID}`
  });
};