import http from '@/axios';

export const GetEnergyPowers = (data) => {
  return http.post({
    url: `/api/Energy/GetEnergyPowers`,
    data
  });
};

export const GetEnergyInfos = (data) => {
  return http.post({
    url: `/api/Energy/GetEnergyInfos`,
    data
  });
};