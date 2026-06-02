import http from '@/axios';

/** 设备档案分页列表（登记/维护等下拉） */
export const GetEquipmentList = (data) => {
  return http.post({
    url: `/api/Equipment/GetEquipmentList`,
    data: data ?? { pageIndex: 1, pageSize: 500, name: '', principalUser: '' }
  });
};

export const GetEquipmentAddress = () => {
    return http.get({
        url: `/api/Equipment/GetEquipmentAddress`
    });
};

export const GetUserList = () => {
    return http.get({
        url: `/api/Equipment/GetUserList`
    });
};

export const SaveEquipment = (data) => {
    return http.post({
        url: `/api/Equipment/SaveEquipment`,
        data
    });
};


export const DelEquipment = (rowId) => {
    return http.post({
        url: `/api/Equipment/DelEquipment?rowId=${rowId}`
    });
};

export const GetEquipmentDetail = (rowId) => {
    return http.get({
        url: `/api/Equipment/GetEquipmentDetail?rowId=${rowId}`
    });
};

export const GetEquipmentRoom = () => {
    return http.get({
        url: `/api/Equipment/GetEquipmentRoom`
    });
};

export const GetPlcTagList = () => {
    return http.get({
        url: `/api/Equipment/GetPlcTagList`
    });
};

/** 设备二维码（DeepLink + Base64 图片，需在后台 appsettings DeviceQr:DeepLinkBase 配置实际 App 链接前缀） */
export const GetEquipmentQrCode = (rowId) => {
    return http.get({
        url: `/api/Equipment/GetEquipmentQrCode?rowId=${rowId}`
    });
};

