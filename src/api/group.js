import http from '@/axios';

export const Add = (data) => {
  return http.post({
    url: `/api/Team/Add`,
    data
  });
};

export const Update = (data) => {
  return http.post({
    url: `/api/Team/Update`,
    data
  });
};

export const Del = (teamID) => {
  return http.post({
    url: `/api/Team/Del?teamID=${teamID}`
  });
};

export const GetTeamDetails = (teamID) => {
  return http.get({
    url: `/api/Team/GetTeamDetails?teamID=${teamID}`
  });
};