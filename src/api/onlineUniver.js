import http from '@/axios';

export const GetAllSheetTypeList = (univerType, modulesName = "all") => {
    return http.get({
        url: `/api/OnlineUniver/GetAllSheetTypeList`,
        params: { univerType, modulesName }
    });
};

export const SaveSheetModules = (data) => {
    return http.post({
        url: `/api/OnlineUniver/SaveSheetModules`,
        data: data
    });
};
