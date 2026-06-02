import http from '@/axios';

export const ProductionAdd = (data) => {
  return http.post({
    url: `/api/Production/Add`,
    data
  });
};

export const GetWashDetails = (planID) => {
  return http.get({
    url: `/api/Production/GetWashDetails?productID=${planID}`
  });
};

export const ProductionUpdate = (data) => {
  return http.post({
    url: `/api/Production/Update`,
    data
  });
};

export const ProductionDel = (planID) => {
  return http.post({
    url: `/api/Production/Del?productID=${planID}`
  });
};