import http from '@/axios';

export const Add = (data) => {
  return http.post({
    url: `/api/Shift/Add`,
    data
  });
};

export const Update = (data) => {
  return http.post({
    url: `/api/Shift/Update`,
    data
  });
};

export const GetShiftDetails = (shiftID) => {
  return http.get({
    url: `/api/Shift/GetShiftDetails?shiftID=${shiftID}`
  });
};

export const Del = (shiftID) => {
  return http.post({
    url: `/api/Shift/Del?shiftID=${shiftID}`
  });
};