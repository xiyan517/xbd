import http from '@/axios';

//-------------------物资字典-------------------------------//
export const DelStorageDictionById = (rowId) => {
    return http.post({
        url: `/api/Storage/DelStorageDictionById?rowId=${rowId}`
    });
};

export const SaveStorageDiction = (data) => {
    return http.post({
        url: `/api/Storage/SaveStorageDiction`,
        data
    });
};

//-------------------入库记录-------------------------------//
export const GetWarehouseAddress = () => {
    return http.get({
        url: `/api/Storage/GetWarehouseAddress`
    });
};

export const SaveInRecords = (data) => {
    return http.post({
        url: `/api/Storage/SaveInRecords`,
        data
    });
};


export const DelInRecordsById = (rowId) => {
    return http.post({
        url: `/api/Storage/DelInRecordsById?rowId=${rowId}`
    });
};

export const GetInRecordsDetailById = (rowId) => {
    return http.get({
        url: `/api/Storage/GetInRecordsDetailById?rowId=${rowId}`
    });
};


export const InRecordsInById = (rowId) => {
    return http.post({
        url: `/api/Storage/InRecordsInById?rowId=${rowId}`
    });
};

export const InRecordsBackById = (rowId) => {
    return http.post({
        url: `/api/Storage/InRecordsBackById?rowId=${rowId}`
    });
};

//-------------------仓库管理-------------------------------//
export const GetStorageTotalPage = (data) => {
    return http.post({
        url: `/api/Storage/GetStorageTotalPage`,
        data
    });
};

export const GetStorageLoadPage = (StoDictionId) => {
    return http.post({
        url: `/api/Storage/GetStorageLoadPage?rowId=${StoDictionId}`,
    });
};

export const GetStorageDictionPage = (data) => {
    return http.post({
        url: `/api/Storage/GetStorageDictionPage`,
        data
    });
};

export const GetStorageCheck = (data) => {
    return http.post({
        url: `/api/Storage/GetStorageCheck`,
        data
    });
};

export const TemporaryStorageCheck = (checkType, data) => {
    return http.post({
        url: `/api/Storage/TemporaryStorageCheck?checkType=${checkType}`,
        data
    });
};

export const TemporaryStorageCheckEdit = (temporaryId, data) => {
    return http.post({
        url: `/api/Storage/TemporaryStorageCheckEdit?temporaryId=${temporaryId}`,
        data
    });
};

export const StorageCheckSubmit = (temporaryId) => {
    return http.post({
        url: `/api/Storage/StorageCheckSubmit?temporaryId=${temporaryId}`
    });
};


export const GetCheckExcelData = (data) => {
    return http.post({
        url: `/api/Storage/GetCheckExcelData`,
        data
    });
}

//-------------------盘点记录-------------------------------//
export const GetStorageCheckDetailById = (rowId) => {
    return http.get({
        url: `/api/Storage/GetStorageCheckDetailById?rowId=${rowId}`
    });
}

export const DelStorageCheckById = (rowId) => {
    return http.post({
        url: `/api/Storage/DelStorageCheckById?rowId=${rowId}`
    });
}

//-------------------出库记录-------------------------------//
export const SaveOutRecords = (data) => {
    return http.post({
        url: `/api/Storage/SaveOutRecords`,
        data
    });
}

export const DelOutRecordsById = (rowId) => {
    return http.post({
        url: `/api/Storage/DelOutRecordsById?rowId=${rowId}`,
    });
}

export const GetOutRecordsDetailById = (rowId) => {
    return http.get({
        url: `/api/Storage/GetOutRecordsDetailById?rowId=${rowId}`,
    });
}

export const OutRecordsRevocation = (rowId) => {
    return http.post({
        url: `/api/Storage/OutRecordsRevocation?rowId=${rowId}`,
    });
}

export const OutRecordsReceive = (rowId, receiveId) => {
    return http.post({
        url: `/api/Storage/OutRecordsReceive?rowId=${rowId}&receiveId=${receiveId}`,
    });
}

//-------------------大屏-------------------------------//
export const GetStorageScreenPie = () => {
    return http.get({
        url: `/api/Storage/GetStorageScreenPie`,
    });
}

export const GetStorageYearEncharts = () => {
    return http.get({
        url: `/api/Storage/GetStorageYearEncharts`,
    });
}


