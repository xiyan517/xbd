import http from '@/axios';

export const Add = (data) => {
  return http.post({
    url: `/api/ElectricConfig/Add`,
    data
  });
};

export const GetPowers = (configID) => {
  return http.get({
      url: `/api/ElectricConfig/GetPowers?configID=${configID}`
    });
};

export const GetParams = (configID) => {
  return http.get({
      url: `/api/ElectricConfig/GetParams?configID=${configID}`
    });
};