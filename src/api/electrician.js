import http from '@/axios'

export const GetAllElectricityEquipment = () => {
    return http.get({
        url: `/api/Electrician/GetAllElectricityEquipment`
      });
};

/** 本人待送电单列表（同一单据提交送电） */
export const GetMyEnergizeEligibleOutageApplies = () => {
    return http.get({
        url: `/api/Electrician/GetMyEnergizeEligibleOutageApplies`,
    });
};

/** 待送电原单提交送电（不新建单据；送电事由、送电申请时间由服务端写入） */
export const SubmitEnergizeApply = (data) => {
    return http.post({
        url: `/api/Electrician/SubmitEnergizeApply`,
        data,
    });
};

/** 保存停送电申请（prod_electricity_apply，仅新建停电阶段） */
export const SaveElectricityApply = (data) => {
    return http.post({
        url: `/api/Electrician/SaveElectricityApply`,
        data,
    });
};

/** 停送电申请历史列表 */
export const GetElectricityApplyHistory = (data) => {
    return http.post({
        url: `/api/Electrician/GetElectricityApplyHistory`,
        data,
    });
};

/** 停送电申请详情 */
export const GetElectricityApplyById = (rowId) => {
    return http.get({
        url: `/api/Electrician/GetElectricityApplyById`,
        params: { rowId },
    });
};

/** 集控审批待办列表（非已完成，含作废/驳回） */
export const GetIntegratedControlApprovalList = (data) => {
    return http.post({
        url: `/api/Electrician/GetIntegratedControlApprovalList`,
        data: data ?? { pageIndex: 1, pageSize: 20 },
    });
};

/** 集控调度审批：通过 pass / 驳回 reject / 作废 void */
export const IntegratedControlDispatchApproval = (data) => {
    return http.post({
        url: `/api/Electrician/IntegratedControlDispatchApproval`,
        data,
    });
};

/** 集控审批页顶部统计 */
export const GetIntegratedControlApprovalStats = () => {
    return http.get({
        url: `/api/Electrician/GetIntegratedControlApprovalStats`,
    });
};

/** 今日消息提醒（prod_safe_message_reminder） */
export const GetTodaySafeMessageReminders = () => {
    return http.get({
        url: `/api/Electrician/GetTodaySafeMessageReminders`,
    });
};

/** 按申请 Id 获取消息提醒（prod_safe_message_reminder） */
export const GetElectricityApplyMessageReminders = (applyId) => {
    return http.get({
        url: `/api/Electrician/GetElectricityApplyMessageReminders`,
        params: { applyId },
    });
};

/** PC 端标记消息已提醒 */
export const MarkSafeMessageReminderReadPc = (id) => {
    return http.get({
        url: `/api/Electrician/MarkSafeMessageReminderReadPc`,
        params: { id },
    });
};

/** 电工审批列表 */
export const GetElectricianApprovalList = (data) => {
    return http.post({
        url: `/api/Electrician/GetElectricianApprovalList`,
        data: data ?? { pageIndex: 1, pageSize: 20 },
    });
};

/**
 * 电工审批操作 ElectricianApprovalOperate
 * Action: void | pass | reject | tag | disconnect | connect | confirmTag | untag | confirmEnergize
 * 送电末段：untag 摘牌（送电摘牌中→确认送电中）；confirmEnergize 确认送电（→已送电）
 */
export const ElectricianApprovalOperate = (data) => {
    return http.post({
        url: `/api/Electrician/ElectricianApprovalOperate`,
        data,
    });
};

