import http from '@/axios';

export const GetTypes = (data) => {
  return http.post({
    url: `/api/Types/GetTypes`,
    data,
  });
};

export const AddTypes = (data) => {
  return http.post({
    url: `/api/Types/Add`,
    data,
  });
};

export const EditTypes = (data) => {
  return http.post({
    url: `/api/Types/Update`,
    data,
  });
};

export const DelTypes = (typeID) => {
  return http.post({
    url: `/api/Types/Del?typeID=${typeID}`
  });
};

export const SaveTypesData = (data) => {
  return http.post({
    url: `/api/Types/SaveTypesData`,
    data,
  });
}

export const GetAllTypesList = () => {
  return http.get({
    url: `/api/Types/GetAllTypesList`,
  });
}
