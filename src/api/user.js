import http from '@/axios';

/**
 * 登录
 * @param {String} username 用户名
 * @param {String} password 密码
 * @returns
 */
export const login = (username, password) => {
  return http.post({ url: '/api/Login/Login', data: { password, username } });
};

export const getUser = (data) => {
  return http.post({
    url: '/api/User/GetUsers',
    data: data,
  });
};

export const getUserState = (uId, type) => {
  return http.post({
    url: `/api/users/${uId}/state/${type}`,
  });
};

export const addUser = (data) => {
  return http.post({
    url: '/api/User/Add',
    data,
  });
};

export const editUser = (data) => {
  return http.post({
    url: `/api/User/Update`,
    data,
  });
};

export const deleteUser = (id) => {
  return http.post({
    url: `/api/User/Del?userID=${id}`,
  });
};

export const GetMenuAndJurList = () => {
  return http.get({
    url: `/api/System/GetMenuAndJurList`,
  });
};

export const DelUser=(userID)=>{
  return http.post({
    url:`/api/User/Del?userID=${userID}`
  })
}
