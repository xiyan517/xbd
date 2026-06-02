import http from '@/axios';

// 保存生产煤检测
export const SaveQualityRawCoal = (data) => {
    return http.post({
        url: `/api/Quality/SaveQualityRawCoal`,
        data,
    });
};

// 删除生产煤检测
export const DelQualityRawCoal = (rowId) => {
    return http.post({
        url: `/api/Quality/DelQualityRawCoal?rowId=${rowId}`,
    });
};


// 根据Id生产煤检测
export const GetQualityRawCoalById = (rowId) => {
    return http.get({
        url: `/api/Quality/GetQualityRawCoalById?rowId=${rowId}`,
    });
};

// 根据Id生产煤检测文件
export const GetQualityRawCoalFileById = (rowId) => {
    return http.get({
        url: `/api/Quality/GetQualityRawCoalFileById?rowId=${rowId}`,
    });
};

// ----------------------------商品煤----------------------------------- //

// 保存商品煤检测
export const SaveQualityAmsCoal = (data) => {
    return http.post({
        url: `/api/Quality/SaveQualityAmsCoal`,
        data,
    });
};

// 删除商品煤检测
export const DelQualityAmsCoal = (rowId) => {
    return http.post({
        url: `/api/Quality/DelQualityAmsCoal?rowId=${rowId}`,
    });
};

// 根据Id商品煤检测
export const GetQualityAmsCoalById = (rowId) => {
    return http.get({
        url: `/api/Quality/GetQualityAmsCoalById?rowId=${rowId}`,
    });
};

// 根据Id商品煤检测文件
export const GetQualityAmsCoalFileById = (rowId) => {
    return http.get({
        url: `/api/Quality/GetQualityAmsCoalFileById?rowId=${rowId}`,
    });
};


// ----------------------------生产过程----------------------------------- //

// 保存生产过程
export const SaveQualityProcessCoal = (data) => {
    return http.post({
        url: `/api/Quality/SaveQualityProcessCoal`,
        data,
    });
};

// 删除生产过程
export const DelQualityProcessCoal = (rowId) => {
    return http.post({
        url: `/api/Quality/DelQualityProcessCoal?rowId=${rowId}`,
    });
};

// 根据Id获取生产过程
export const GeQualityProcessCoalById = (rowId) => {
    return http.get({
        url: `/api/Quality/GeQualityProcessCoalById?rowId=${rowId}`,
    });
};

/** 生产过程检测分页列表 */
export const GetQualityProcessCoalPage = (data) =>
    http.post({ url: '/api/Quality/GetQualityProcessCoalPage', data })

/** 批量导入确认（预览后提交） */
export const ImportQualityProcessCoalCommit = (records) =>
    http.post({ url: '/api/Quality/ImportQualityProcessCoalCommit', data: records })

/** 解析分页接口 data（后端可能返回 JSON 字符串） */
export function parseQualityProcessCoalPage(res) {
    let page = res?.data
    if (typeof page === 'string') {
        try {
            page = JSON.parse(page)
        } catch {
            page = null
        }
    }
    return {
        rows: page?.data ?? page?.Data ?? [],
        total: page?.total ?? page?.Total ?? 0,
    }
}

/** 解析单条详情（后端可能返回 JSON 字符串） */
export function parseQualityProcessCoalEntity(res) {
    let data = res?.data
    if (typeof data === 'string') {
        try {
            data = JSON.parse(data)
        } catch {
            data = null
        }
    }
    return data
}

// 获取生产过程的图表信息
export const GeQualityProcessCoalEcharts = (rowId) => {
    return http.get({
        url: `/api/Quality/GeQualityProcessCoalEcharts?rowId=${rowId}`,
    });
};
//-----------------------生产大屏--------------------------
export const GetQualityAmsCoalPage_Screen = (data) => {
    return http.post({
        url: `/api/Quality/GetQualityAmsCoalPage`,
        data,
    });
};
