import http from '@/axios';

//--------------------经营指标-------------------------//
export const SaveManageyTarget = (data) => {
    return http.post({
        url: `/api/Manage/SaveManageyTarget`,
        data
    });
};

export const DelManageyTarget = (rowId) => {
    return http.post({
        url: `/api/Manage/DelManageyTarget?rowId=${rowId}`,
    });
};
//--------------------经营指标-------------------------//

//--------------------外购指标-------------------------//
export const SaveManageyOutsource = (data) => {
    return http.post({
        url: `/api/Manage/SaveManageyOutsource`,
        data
    });
};

export const DelManageyOutsource = (rowId) => {
    return http.post({
        url: `/api/Manage/DelManageyOutsource?rowId=${rowId}`,
    });
};
//--------------------外购指标-------------------------//

//--------------------设备维修-------------------------//
export const SaveManageyRepair = (data) => {
    return http.post({
        url: `/api/Manage/SaveManageyRepair`,
        data
    });
};

export const DelManageyRepair = (rowId) => {
    return http.post({
        url: `/api/Manage/DelManageyRepair?rowId=${rowId}`,
    });
};
//--------------------设备维修-------------------------//

// --------------------月计划-------------------------//
export const GetMonthPlanTitle = () => {
    return http.get({
        url: `/api/Manage/GetMonthPlanTitle`,
    });
};

export const SaveMonthPlan = (data) => {
    return http.post({
        url: `/api/Manage/SaveMonthPlan`,
        data
    });
};

export const GetMonthPlan = (search) => {
    return http.get({
        url: `/api/Manage/GetMonthPlan?dateMonth=${search}`
    });
};

// --------------------月计划-------------------------//

// --------------------价格标准-------------------------//
export const GetPriceStandardTitle = () => {
    return http.get({
        url: `/api/Manage/GetPriceStandardTitle`,
    });
};

export const GetPriceStandardPage = (search) => {
    return http.get({
        url: `/api/Manage/GetPriceStandardPage?yearStr=${search}`,
    });
};

export const SavePriceStandard = (data) => {
    return http.post({
        url: `/api/Manage/SavePriceStandard`,
        data
    });
};

export const DelPriceStandard = (rowId) => {
    return http.post({
        url: `/api/Manage/DelPriceStandard?rowId=${rowId}`,
    });
};

// --------------------价格标准-------------------------//

// --------------------成本分析-------------------------//
export const GetCostAnalysisTree = () => {
    return http.get({
        url: `/api/Manage/GetCostAnalysisTree`,
    });
};

export const SaveCostAnalysis = (data) => {
    return http.post({
        url: `/api/Manage/SaveCostAnalysis`,
        data
    });
};

export const DelCostAnalysis = (rowId) => {
    return http.post({
        url: `/api/Manage/DelCostAnalysis?rowId=${rowId}`,
    });
};
// --------------------成本分析-------------------------//


// --------------------经营指标分析-------------------------//

export const GetTargetAnalyse = (search) => {
    return http.get({
        url: `/api/Manage/GetTargetAnalyse?dateMonth=${search}`,
    });
};
export const GetTargetAnalyseCharts = (search) => {
    return http.get({
        url: `/api/Manage/GetTargetAnalyseCharts?dateMonth=${search}`,
    });
};
// --------------------经营指标分析-------------------------//


// --------------------外购指标分析-------------------------//

export const GetOutsourceAnalyse = (search) => {
    return http.get({
        url: `/api/Manage/GetOutsourceAnalyse?dateMonth=${search}`,
    });
};
export const GetOutsourceAnalyseCharts = (search) => {
    return http.get({
        url: `/api/Manage/GetOutsourceAnalyseCharts?dateMonth=${search}`,
    });
};
// --------------------外购指标分析-------------------------//

// --------------------设备维修分析-------------------------//
export const GetRepairAnalyse = (search) => {
    return http.get({
        url: `/api/Manage/GetRepairAnalyse?dateMonth=${search}`,
    });
};
export const GetRepairAnalyseCharts = (search) => {
    return http.get({
        url: `/api/Manage/GetRepairAnalyseCharts?dateMonth=${search}`,
    });
};
// --------------------设备维修分析-------------------------//

// --------------------价格标准分析-------------------------//
export const GetPriceStandard = (search) => {
    return http.get({
        url: `/api/Manage/GetPriceStandard?dateMonth=${search}`,
    });
};
export const GetPriceStandardCharts = (search) => {
    return http.get({
        url: `/api/Manage/GetPriceStandardCharts?dateMonth=${search}`,
    });
};
// --------------------价格标准分析-------------------------//


// --------------------成本分析-------------------------//
export const GetCostAnalyseAndCharts = (search) => {
    return http.get({
        url: `/api/Manage/GetCostAnalyseAndCharts?dateMonth=${search}`,
    });
};

// --------------------成本分析-------------------------//
export const GetManageWord = (search) => {
    return http.post({
        url: `/api/Manage/GetManageWord?dateMonth=${search}`,
    });
};

export const GetProductAnalysisWord = (search) => {
    return http.post({
        url: `/api/Manage/GetProductAnalysisWord?today=${search}`,
    });
};
