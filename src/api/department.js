import http from '@/axios';

export const getDepartment = (data) => {
  return http.post({ url: '/api/Department/GetDepartments', data });
};

export const addDepartment = (data) => {
  return http.post({ url: '/api/Department/Add', data });
};

export const editDepartment = (data) => {
  return http.post({ url: '/api/Department/Update', data });
};

export const deleteDepartment1 = (data) => {
  return http.post({ url: '/api/Department/Del?deptID=${id}', data });
};
export const deleteDepartment = (data) => {
  return http.post({ url: `/api/Department/Del?deptID=${data}` });
};
