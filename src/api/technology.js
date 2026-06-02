import http from '@/axios';

//#region 专家知识库
// 保存
export const SaveRepositoryData = (data) => {
    return http.post({
        url: `/api/Technology/SaveRepositoryData`,
        data
    });
};

// 删除
export const DelRepositoryById = (rowId) => {
    return http.post({
        url: `/api/Technology/DelRepositoryById?rowId=${rowId}`,
    });
};

export const GetRepositoryByKey = (search, typeRepository) => {
    return http.get({
        url: `/api/Technology/GetRepositoryByKey?search=${search}&typeRepository=${typeRepository}`,
    });
};

export const RepositoryStartById = (rowId) => {
    return http.get({
        url: `/api/Technology/RepositoryStartById?rowId=${rowId}`,
    });
};


//#endregion 专家知识库