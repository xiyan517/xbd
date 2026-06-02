import http from '@/axios';


//#region 动火作业
export const GetHotworkApplyById = (rowId) => {
    return http.get({
        url: `/api/Safety/GetHotworkApplyById?rowId=${rowId}`,
    });
};

export const SaveHotworkApply = (data) => {
    return http.post({
        url: `/api/Safety/SaveHotworkApply`,
        data
    });
};


export const DelHotworkApply = (rowId) => {
    return http.post({
        url: `/api/Safety/DelHotworkApply?rowId=${rowId}`
    });
};

export const AbandonHotworkApply = (rowId) => {
    return http.post({
        url: `/api/Safety/AbandonHotworkApply?rowId=${rowId}`
    });
};
//#endregion 动火作业

//#region 隐患排查
export const GetDangerEquipmentList = () => {
    return http.get({
        url: `/api/Safety/GetDangerEquipmentList`
    });
};

export const GetDangerAddressList = () => {
    return http.get({
        url: `/api/Safety/GetDangerAddressList`
    });
};


export const SaveHiddenDangerApply = (data) => {
    return http.post({
        url: `/api/Safety/SaveHiddenDangerApply`,
        data
    });
};

export const DelHiddenDangerApply = (rowId) => {
    return http.post({
        url: `/api/Safety/DelHiddenDangerApply?rowId=${rowId}`,
    });
};

export const AbandonHiddenDangerApply = (rowId) => {
    return http.post({
        url: `/api/Safety/AbandonHiddenDangerApply?rowId=${rowId}`,
    });
};

export const GetHiddenDangerApplyById = (rowId) => {
    return http.get({
        url: `/api/Safety/GetHiddenDangerApplyById?rowId=${rowId}`,
    });
};


//#endregion 隐患排查


//#region 封闭作业
export const GetCloseWorkApplyById = (rowId) => {
    return http.get({
        url: `/api/Safety/GetCloseWorkApplyById?rowId=${rowId}`,
    });
};
export const SaveClosedworkApply = (data) => {
    return http.post({
        url: `/api/Safety/SaveClosedworkApply`,
        data
    });
};


export const DelCloseworkApply = (rowId) => {
    return http.post({
        url: `/api/Safety/DelCloseworkApply?rowId=${rowId}`
    });
};

export const AbandonCloseworkApply = (rowId) => {
    return http.post({
        url: `/api/Safety/AbandonCloseworkApply?rowId=${rowId}`
    });
};

//#endregion 封闭作业


//#region 三违管理
export const SaveSafetyDisobey = (data) => {
    return http.post({
        url: `/api/Safety/SaveSafetyDisobey`,
        data
    });
};

export const GetSafetyDisobeyById = (rowId) => {
    return http.get({
        url: `/api/Safety/GetSafetyDisobeyById?rowId=${rowId}`,
    });
};

export const AbandonSafetyDisobey = (rowId) => {
    return http.post({
        url: `/api/Safety/AbandonSafetyDisobey?rowId=${rowId}`,
    });
};

//#endregion 三违管理

//#region 报警信息
export const GetSafetyAlarmWorkplace = (beginDate, endDate) => {
    return http.get({
        url: `/api/Safety/GetSafetyAlarmWorkplace?beginDate=${beginDate}&endDate=${endDate}`,
    });
};

//#endregion 报警信息

//#region  人员健康
// 健康
export const SaveSafetyHealth = (data) => {
    return http.post({
        url: `/api/Safety/SaveSafetyHealth`,
        data
    });
};
// 健康
export const GetSafetyUserHealthCard = () => {
    return http.get({
        url: `/api/Safety/GetSafetyUserHealthCard`
    });
};

//#endregion