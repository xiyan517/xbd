import http from '@/axios';

export const Create = (data) => {
    return http.post({
        url: `/api/SchedRule/Create`,
        data
    });
};

export const Repeated = (data) => {
    return http.post({
        url: `/api/SchedRule/Repeated`,
        data
    });
};


export const GetSchedPlanFlows = (data) => {
    return http.post({
        url: `/api/SchedRule/GetSchedPlanFlows`,
        data
    });
};
