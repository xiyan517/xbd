import http from '@/axios';

export const GetAllFolder = () => {
    return http.post({
        url: `/api/File/GetAllFolder`
    });
};

export const AddFolder = (name) => {
    return http.post({
        url: `/api/File/AddFolder?name=${name}`
    });
};

export const DelFolder = (rowId) => {
    return http.post({
        url: `/api/File/DelFolder?rowId=${rowId}`
    });
};
export const GetDocument = (data) => {
    return http.post({
        url: `/api/File/GetDocument`,
        data
    });
};
export const AddDocument = (data) => {
    return http.post({
        url: `/api/File/AddDocument`,
        data
    });
};
export const DelDocument = (rowId) => {
    return http.post({
        url: `/api/File/DelDocument?rowId=${rowId}`,
        
    });
};


export const UploadDocument =  (data) => {
    return http.post({
        url: `/api/File/UploadDocument`,
        data
    });
  };


  
// export const UploadDocument = async (formData) => {
//     try {
//       const response = await axios.post('/api/File/UploadDocument', formData, {
//         headers: {
//           'Content-Type': 'multipart/form-data',
//         },
//       });
//       return response.data; // 返回服务器响应数据
//     } catch (error) {
//       console.error('文件上传失败:', error);
//       throw error;
//     }
//   };