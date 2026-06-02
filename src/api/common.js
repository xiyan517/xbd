import http from '@/axios';

export const GetDeptLists = () => {
  return http.get({
    url: `/api/Common/GetDeptLists`
  });
};

export const GetRoleList = () => {
  return http.get({
    url: `/api/Common/GetRoleList`
  });
};

export const GetTypeLists = (type) => {
  return http.get({
    url: `/api/Common/GetTypeLists?type=${encodeURIComponent(String(type ?? ''))}`
  });
};

export const GetUserLists = (deptId) => {
  return http.get({
    url: `/api/Common/GetUserLists?depID=${deptId}`
  });
};

export const GetUserByID = (data) => {
  return http.post({
    url: `/api/Common/GetUserByID`,
    data
  });
};

export const GetShiftLists = () => {
  return http.get({
    url: `/api/Common/GetShiftLists`
  });
};

export const GetTeamLists = (depID) => {
  return http.get({
    url: `/api/Common/GetTeamLists?depID=${depID}`
  });
};

export const GetPostsByDept = (depID) => {
  return http.get({
    url: `/api/Common/GetPostsByDept?depID=${depID}`
  });
};

//根据类型和Id获取附件列表
export const GetFileList = (source, rowId) => {
  return http.get({
    url: `/api/System/GetFileList?source=${source}&rowId=${rowId}`
  });
};

// 热门搜索
export const GetHotSearchList = (searchType) => {
  return http.get({
    url: `/api/System/GetHotSearchList?searchType=${searchType}`
  });
};