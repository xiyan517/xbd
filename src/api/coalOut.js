import http from '@/axios';

export const CoalOutAdd = (data) => {
  return http.post({
    url: `/api/CoalOut/Add`,
    data
  });
};

export const CoalOutUpdate = (data) => {
  return http.post({
    url: `/api/CoalOut/Update`,
    data
  });
};

export const CoalOutDel = (ID) => {
    return http.post({
      url: `/api/CoaloUT/Del?outID=${ID}`
    });
  };