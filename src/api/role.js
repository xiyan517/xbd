import http from '@/axios';

export const GetRoles = (data) => {
  return http.post({
    url: `/api/Role/GetRoles`,
    data,
  });
};

export const AddRole = (data) => {
  return http.post({
    url: `/api/Role/Add`,
    data,
  });
};

export const EditRole = (data) => {
  return http.post({
    url: `/api/Role/Update`,
    data,
  });
};

export const DelRole = (roleID) => {
  return http.post({
    url: `/api/Role/Del?roleID=${roleID}`,
  });
};

export const GetAllMenuList = (menuType = 'WEB') => {
  return http.get({
    url: `/api/System/GetAllMenuList?menuType=${menuType}`,
  });
};

export const GetRoleMenuList = (roleId, menuType = 'WEB') => {
  return http.get({
    url: `/api/System/GetRoleMenuList?roleId=${roleId}&menuType=${menuType}`,
  });
};

export const GetMenuAndJurList = (menuType = 'WEB') => {
  return http.get({
    url: `/api/System/GetMenuAndJurList?menuType=${menuType}`,
  });
};

export const SubmitRoleMenu = (data) => {
  return http.post({
    url: `/api/System/SubmitRoleMenu`,
    data: data,
  });
};
