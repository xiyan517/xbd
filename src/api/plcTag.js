import http from '@/axios';

export const GetPlcTags = (data) => {
  return http.post({
    url: `/api/PlcTag/GetPlcTags`,
    data,
  });
};

export const AddPlcTags = (data) => {
  return http.post({
    url: `/api/PlcTag/Add`,
    data,
  });
};

export const EditPlcTags = (data) => {
  return http.post({
    url: `/api/PlcTag/Update`,
    data,
  });
};

export const DelPlcTags = (tagID) => {
  return http.post({
    url: `/api/PlcTag/Del?tagID=${tagID}`
  });
};
