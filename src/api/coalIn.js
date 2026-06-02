import http from '@/axios';

export const CoalInAdd = (data) => {
  return http.post({
    url: `/api/CoalIn/Add`,
    data
  });
};

export const CoalInUpdate = (data) => {
  return http.post({
    url: `/api/CoalIn/Update`,
    data
  });
};

export const CoalInDel = (ID) => {
  return http.post({
    url: `/api/CoalIn/Del?ID=${ID}`
  });
};