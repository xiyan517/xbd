<template>
    <div class="em-equipment-edit">
        <el-descriptions class="em-equipment-edit__desc" title="基本信息" :column="3" border>
            <template #extra>
                <el-button type="primary" class="em-equipment-edit__save-btn" @click="SaveData">保存</el-button>
            </template>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-code" class="mr-1" />
                        编号
                    </div>
                </template>
                <el-input v-model="baseData.Code" class="em-equipment-edit__control em-equipment-edit__control--md" placeholder="请输入设备编号" clearable />
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-name" class="mr-1" />
                        名称
                    </div>
                </template>
                <el-input v-model="baseData.Name" class="em-equipment-edit__control em-equipment-edit__control--md" placeholder="请输入设备名称" />
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-address" class="mr-1" />
                        设备位置
                    </div>
                </template>
                <el-select
                    v-model="baseData.LocalAddress"
                    class="em-equipment-edit__control em-equipment-edit__control--md"
                    placeholder="请输入设备位置"
                    size="default"
                    filterable
                    allow-create
                >
                    <el-option v-for="item in optionsLoca" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-state" class="mr-1" />
                        状态
                    </div>
                </template>
                <el-radio-group v-model="baseData.State" class="em-equipment-edit__radio-group">
                    <el-radio value="正常" border>正常</el-radio>
                    <el-radio value="停用" border>停用</el-radio>
                    <el-radio value="维修" border>维修</el-radio>
                    <el-radio value="报废" border>报废</el-radio>
                </el-radio-group>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        设备负责人
                    </div>
                </template>
                <el-select
                    v-model="baseData.PrincipalUserId"
                    class="em-equipment-edit__control em-equipment-edit__control--md"
                    placeholder="请选择负责人"
                    size="default"
                    filterable
                >
                    <el-option v-for="item in optionsUser" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        是否停送电
                    </div>
                </template>
                <el-radio-group v-model="baseData.IsElectricity" class="em-equipment-edit__radio-group">
                    <el-radio :value="false" border>否</el-radio>
                    <el-radio :value="true" border>是</el-radio>
                </el-radio-group>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-sbuuser" class="mr-1" />
                        配电室
                    </div>
                </template>
                <el-select
                    v-model="baseData.ElectricityRoom"
                    class="em-equipment-edit__control em-equipment-edit__control--md"
                    placeholder="请选择配电室"
                    size="default"
                    allow-create
                    filterable
                >
                    <el-option v-for="item in optionsRoom" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-descriptions-item>
            <el-descriptions-item>
                <template #label>
                    <div class="cell-item">
                        <Icon icon="svg-icon:descriptions-detail" class="mr-1" />
                        详情信息
                    </div>
                </template>
                <el-input v-model="baseData.JsonStr" class="em-equipment-edit__control" placeholder="请输入详情信息" />
            </el-descriptions-item>
        </el-descriptions>
        <el-tabs type="border-card" class="em-equipment-edit__tabs">
            <el-tab-pane label="组成设备">
                <table class="myTable em-equipment-edit__compose-table" v-for="(item, index) in SubsidiaryList" :key="index">
                    <thead>
                        <tr>
                            <th>设备名称</th>
                            <th colspan="6" @click="item.ConstiuteNameInShow = true">
                                <span v-text="item.ConstiuteName" v-if="!item.ConstiuteNameInShow"></span>
                                <el-input
v-else v-model="item.ConstiuteName" placeholder="请输入设备名称"
                                    @blur="item.ConstiuteNameInShow = false" />
                            </th>
                            <th>
                                <span class="clickText em-equipment-edit__compose-action" @click="AddSubsidiary">添加设备</span>
                                <span class="clickText" @click="item.ArrDic = item.ArrDic + 1">添加行</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="(el, index_dic) in item.ArrDic" :key="index_dic">
                            <td class="tabLable" @click="item['labInShow_' + (1 + (4 * index_dic))] = true">
                                <span
v-text="item['valKey_' + (1 + (4 * index_dic))]"
                                    v-if="!item['labInShow_' + (1 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valKey_' + (1 + (4 * index_dic))]"
                                    placeholder="请输入设备属性名称"
                                    @blur="item['labInShow_' + (1 + (4 * index_dic))] = false" />
                            </td>
                            <td class="tabValue" @click="item['valInShow_' + (1 + (4 * index_dic))] = true">
                                <span
v-text="item['valValue_' + (1 + (4 * index_dic))]"
                                    v-if="!item['valInShow_' + (1 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valValue_' + (1 + (4 * index_dic))]"
                                    placeholder="请输入设备属性" @blur="item['valInShow_' + (1 + (4 * index_dic))] = false" />
                            </td>

                            <td class="tabLable" @click="item['labInShow_' + (2 + (4 * index_dic))] = true">
                                <span
v-text="item['valKey_' + (2 + (4 * index_dic))]"
                                    v-if="!item['labInShow_' + (2 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valKey_' + (2 + (4 * index_dic))]"
                                    placeholder="请输入设备属性名称"
                                    @blur="item['labInShow_' + (2 + (4 * index_dic))] = false" />
                            </td>
                            <td class="tabValue" @click="item['valInShow_' + (2 + (4 * index_dic))] = true">
                                <span
v-text="item['valValue_' + (2 + (4 * index_dic))]"
                                    v-if="!item['valInShow_' + (2 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valValue_' + (2 + (4 * index_dic))]"
                                    placeholder="请输入设备属性" @blur="item['valInShow_' + (2 + (4 * index_dic))] = false" />
                            </td>

                            <td class="tabLable" @click="item['labInShow_' + (3 + (4 * index_dic))] = true">
                                <span
v-text="item['valKey_' + (3 + (4 * index_dic))]"
                                    v-if="!item['labInShow_' + (3 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valKey_' + (3 + (4 * index_dic))]"
                                    placeholder="请输入设备属性名称"
                                    @blur="item['labInShow_' + (3 + (4 * index_dic))] = false" />
                            </td>
                            <td class="tabValue" @click="item['valInShow_' + (3 + (4 * index_dic))] = true">
                                <span
v-text="item['valValue_' + (3 + (4 * index_dic))]"
                                    v-if="!item['valInShow_' + (3 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valValue_' + (3 + (4 * index_dic))]"
                                    placeholder="请输入设备属性" @blur="item['valInShow_' + (3 + (4 * index_dic))] = false" />
                            </td>

                            <td class="tabLable" @click="item['labInShow_' + (4 + (4 * index_dic))] = true">
                                <span
v-text="item['valKey_' + (4 + (4 * index_dic))]"
                                    v-if="!item['labInShow_' + (4 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valKey_' + (4 + (4 * index_dic))]"
                                    placeholder="请输入设备属性名称"
                                    @blur="item['labInShow_' + (4 + (4 * index_dic))] = false" />
                            </td>
                            <td class="tabValue" @click="item['valInShow_' + (4 + (4 * index_dic))] = true">
                                <span
v-text="item['valValue_' + (4 + (4 * index_dic))]"
                                    v-if="!item['valInShow_' + (4 + (4 * index_dic))]"></span>
                                <el-input
v-else v-model="item['valValue_' + (4 + (4 * index_dic))]"
                                    placeholder="请输入设备属性" @blur="item['valInShow_' + (4 + (4 * index_dic))] = false" />
                            </td>
                        </tr>
                    </tbody>
                    <tfoot>
                        <tr>
                            <td class="tabLable">备注</td>
                            <td class="tabValue" colspan="7" @click="item.RemarkInShow = true">
                                <span v-text="item.Remark" v-if="!item.RemarkInShow"></span>
                                <el-input
v-else v-model="item.Remark" placeholder="请输入设备备注"
                                    @blur="item.RemarkInShow = false" />
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </el-tab-pane>
            <el-tab-pane label="设备配件">
                <InputTable
:tableDataList="dataStandbyList" ref="devSparePartsRef"
                    :tableColumns="dataStandbyColumns" />
            </el-tab-pane>
            <el-tab-pane label="设备维保">
                <InputTable
:tableDataList="dataLubricaList" ref="devLubricatedsRef"
                    :tableColumns="dataLubricaColumns" />
            </el-tab-pane>
            <el-tab-pane label="厂家信息">
                <InputTable
:tableDataList="dataFactoryList" ref="devManufacturesRef"
                    :tableColumns="dataFactoryColumns" />
            </el-tab-pane>
            <el-tab-pane label="设备标签">
                <el-table
                    class="em-equipment-edit__table"
                    :data="dataTagList"
                    border
                    :stretch="true"
                >
                    <el-table-column label="序号" align="center" fixed width="80" type="index" />
                    <el-table-column prop="PlcTagId" label="PLC" :align="'center'">
                        <template #default="scope">
                            <div class="em-equipment-edit__table-cell">
                                <el-select
                                    v-model="scope.row.PlcTagId"
                                    class="em-equipment-edit__control"
                                    placeholder="请选择PLC标签"
                                    @change="clickPlcTag(scope.row, scope.$index)"
                                >
                                    <el-option
v-for="item in optionsPlcTag" :key="item.value" :label="item.label"
                                        :value="item.value" />
                                </el-select>
                            </div>
                        </template>
                    </el-table-column>
                    <el-table-column prop="Address" label="地址" :align="'center'" />
                    <el-table-column prop="Explain" label="说明" :align="'center'" />
                    <el-table-column prop="Remark" label="备注" :align="'center'">
                        <template #default="scope">
                            <div class="em-equipment-edit__table-cell">
                                <el-input v-model="scope.row.Remark" class="em-equipment-edit__control" placeholder="请输入备注" />
                            </div>
                        </template>
                    </el-table-column>
                    <el-table-column :fixed="'right'" label="操作" align="center" width="120">
                        <template #header>
                            <el-button type="primary" :icon="Plus" circle size="small" @click="handleAdd()" />
                        </template>
                        <template #default="scope">
                            <el-button
type="danger" :icon="Delete" circle plain size="small"
                                @click="handleDel(scope.$index)" />
                        </template>
                    </el-table-column>
                </el-table>
            </el-tab-pane>
            <el-tab-pane label="附件与二维码">
                <div class="em-equipment-edit__attach-panel">
                    <div class="em-equipment-edit__attach-toolbar">
                        <el-upload
                            :action="uploadAction"
                            name="file"
                            :headers="uploadHeaders"
                            :show-file-list="false"
                            :on-success="onAttachmentUploadSuccess"
                            :on-error="onAttachmentUploadError"
                        >
                            <el-button type="primary" class="em-equipment-edit__attach-upload-btn">上传附件</el-button>
                        </el-upload>
                    </div>
                <el-table
                    :data="attachmentList"
                    border
                    class="em-equipment-edit__table em-equipment-edit__attach-table"
                >
                    <el-table-column type="index" label="#" width="calc(56 * 100vw / var(--design-w))" align="center" />
                    <el-table-column label="文件名" min-width="calc(240 * 100vw / var(--design-w))">
                        <template #default="scope">
                            <span class="em-equipment-edit__attach-filename">
                                {{ scope.row.FileName || scope.row.fileName }}
                            </span>
                        </template>
                    </el-table-column>
                    <el-table-column label="大小(KB)" width="calc(110 * 100vw / var(--design-w))" align="center">
                        <template #default="scope">
                            {{
                                scope.row.FileSizeKb != null || scope.row.fileSizeKb != null
                                    ? Number(scope.row.FileSizeKb ?? scope.row.fileSizeKb).toFixed(1)
                                    : '-'
                            }}
                        </template>
                    </el-table-column>
                    <el-table-column label="操作" width="calc(140 * 100vw / var(--design-w))" align="center">
                        <template #default="scope">
                            <div class="em-equipment-edit__attach-actions">
                                <a
                                    class="em-equipment-edit__link-open"
                                    :href="fileFullUrl(scope.row.FileUrl || scope.row.fileUrl)"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >打开</a>
                                <el-button
                                    type="danger"
                                    link
                                    class="em-equipment-edit__attach-remove-btn"
                                    @click="removeAttachment(scope.$index)"
                                >移除</el-button>
                            </div>
                        </template>
                    </el-table-column>
                </el-table>
                <p v-if="!attachmentList.length" class="em-equipment-edit__attach-empty">暂无附件，请点击上方按钮上传</p>

                <div class="em-equipment-edit__qr-section">
                    <div class="em-equipment-edit__section-title">设备二维码</div>
                    <div v-if="baseData.Id" class="em-equipment-edit__qr-block">
                        <div class="em-equipment-edit__qr-actions">
                            <el-button type="primary" plain class="em-equipment-edit__qr-btn" @click="loadQr">刷新二维码</el-button>
                            <el-button v-if="qrLink" class="em-equipment-edit__qr-btn" @click="copyQrLink">复制链接</el-button>
                        </div>
                        <p v-if="qrLink" class="em-equipment-edit__qr-link">{{ qrLink }}</p>
                        <div v-if="qrBase64" class="em-equipment-edit__qr-img-wrap">
                            <img
                                class="em-equipment-edit__qr-img"
                                :src="'data:image/png;base64,' + qrBase64"
                                alt="设备二维码"
                            />
                        </div>
                        <p v-else class="em-equipment-edit__hint">点击「刷新二维码」生成（编码为 DeepLinkBase + 设备 Id，供 App 解析后拉取详情）</p>
                    </div>
                    <p v-else class="em-equipment-edit__hint em-equipment-edit__hint--spaced">请先保存设备档案，再生成二维码。</p>
                </div>
                </div>
            </el-tab-pane>
        </el-tabs>
    </div>
</template>

<script setup>
import { Plus, Delete } from '@element-plus/icons-vue'
import { GetUserList, GetEquipmentAddress, SaveEquipment, GetEquipmentDetail, GetEquipmentRoom, GetPlcTagList, GetEquipmentQrCode } from '@/api/equipment'
import { useUserStore } from '@/store/modules/user'
import InputTable from './InputTable.vue';
import { ElDescriptions, ElDescriptionsItem, ElRadioGroup, ElRadio, ElMessage } from 'element-plus';

const emit = defineEmits(['closeDialog'])

const userStore = useUserStore()
const baseUrl = import.meta.env.VITE_API_BASE_PATH
const uploadAction = `${baseUrl}/api/Upload/Upload`
const uploadHeaders = computed(() => ({
    [userStore.getTokenKey ?? 'Authorization']: `Bearer ${userStore.getToken || ''}`
}))

const attachmentList = ref([])
const qrBase64 = ref('')
const qrLink = ref('')

function fileFullUrl(path) {
    if (!path) return '#'
    if (String(path).startsWith('http')) return path
    const p = String(path).startsWith('/') ? path : '/' + path
    return `${baseUrl}${p}`
}

function onAttachmentUploadSuccess(res) {
    let raw = res
    if (typeof raw === 'string') {
        try {
            raw = JSON.parse(raw)
        } catch {
            ElMessage.error('上传响应解析失败')
            return
        }
    }
    const d = raw.data ?? raw
    const url = d?.fileUrl ?? d?.FileUrl
    if (!url) {
        ElMessage.error(raw?.message || '上传失败')
        return
    }
    attachmentList.value.push({
        FileName: d.fileName ?? d.FileName ?? '',
        FileUrl: url,
        ContentType: d.contentType ?? d.ContentType ?? '',
        FileSizeKb: d.size ?? d.FileSizeKb ?? null
    })
    ElMessage.success('已加入附件列表，请保存设备档案')
}

function onAttachmentUploadError() {
    ElMessage.error('上传失败，请检查网络或登录是否过期')
}

function removeAttachment(index) {
    attachmentList.value.splice(index, 1)
}

function loadQr() {
    const id = baseData.value.Id
    if (!id) return
    GetEquipmentQrCode(id).then((res) => {
        if (res.code !== 200) {
            ElMessage.error(res.msg || '获取二维码失败')
            return
        }
        let payload = res.data
        if (typeof payload === 'string') {
            try {
                payload = JSON.parse(payload)
            } catch {
                return
            }
        }
        qrLink.value = payload.qrLink ?? ''
        qrBase64.value = payload.qrImageBase64 ?? ''
    })
}

function copyQrLink() {
    if (!qrLink.value) return
    navigator.clipboard.writeText(qrLink.value).then(() => ElMessage.success('链接已复制')).catch(() => ElMessage.warning('复制失败'))
}

const baseData = ref({ Code: "", Name: "", IsElectricity: false, ElectricityRoom: "", State: "正常", LocalAddress: "", JsonStr: "", Remark: "", PrincipalUserId: null });
const optionsUser = ref([]);
const optionsLoca = ref([]);
const optionsRoom = ref([]);
const optionsPlcTag = ref([]);
// 技术特征数据 SubsidiaryList
const SubsidiaryList = ref([{ ConstiuteName: "", Remark: "", ArrDic: 1 }])

/** 增加设备子部件 */
function AddSubsidiary() {
    SubsidiaryList.value.push({ ConstiuteName: "", Remark: "", ArrDic: 1 })
}

// 常用配件及
const dataStandbyList = ref([{}, {}, {}, {}, {}, {}])
const dataStandbyColumns = ref([
    { name: '名称(必填)', key: 'PartName', InType: 'input', width: '', required: true },
    { name: '类型', key: 'PartType', InType: 'input', width: '' },
    { name: '件号', key: 'Model', InType: 'input', width: '' },
    { name: '单位', key: 'Unit', InType: 'input', width: '' },
    { name: '数量', key: 'Count', InType: 'inputNum', width: '' },
    { name: '备注', key: 'Remark', InType: 'input', width: '' },
])

// 设备维护与保养
const dataLubricaList = ref([{}, {}, {}, {}, {}, {}])
const dataLubricaColumns = ref([
    { name: '润滑部位(必填)', key: 'PartName', InType: 'input', width: '', required: true },
    { name: '润滑剂牌号', key: 'BrandName', InType: 'input', width: '' },
    { name: '润滑期限', key: 'PeriodDate', InType: 'input', width: '' },
    { name: '备注', key: 'Remark', InType: 'input', width: '' },
])

// 厂家联系方式

const dataFactoryList = ref([{}])
const dataFactoryColumns = ref([
    { name: '厂家名称(必填)', key: 'FacturerName', InType: 'input', width: '', required: true },
    { name: '联系人', key: 'Contact', InType: 'input', width: '' },
    { name: '电话', key: 'Phone', InType: 'input', width: '' },
    { name: '传真', key: 'Fax', InType: 'input', width: '' },
    { name: '备注', key: 'Remark', InType: 'input', width: '' },
])

// 设备标签
const dataTagList = ref([{ PlcTagId: null, Address: "", Explain: "", Remark: "" }])

const clickPlcTag = (row, index) => {
    let i = optionsPlcTag.value.findIndex(x => x.value == row.PlcTagId)
    if (i > -1) {
        row.Explain = optionsPlcTag.value[i].Explain
        row.Address = optionsPlcTag.value[i].Address
        row.Remark = optionsPlcTag.value[i].Remark
    } else {
        row.Address = ""
        row.Explain = ""
        row.Remark = ""
    }
}

/** 刪除行 */
function handleDel(index) {
    dataTagList.value.splice(index, 1)
}

function handleAdd() {
    dataTagList.value.push({ PlcTagId: null, Address: "", Explain: "", Remark: "" })
}


const devSparePartsRef = ref(null)
const devLubricatedsRef = ref(null)
const devManufacturesRef = ref(null)
/** 保存数据 */
function SaveData() {
    if (!baseData.value.Code?.trim()) {
        return ElMessage.warning("请输入设备编号")
    }
    if (!baseData.value.Name) {
        return ElMessage.warning("请输入设备名称")
    }
    if (!baseData.value.LocalAddress) {
        return ElMessage.warning("请选择设备位置")
    }
    if (!baseData.value.PrincipalUserId) {
        return ElMessage.warning("请选择负责人")
    }

    let devSubsidiarys = [] // 组件表  技术特征数据

    for (let el of SubsidiaryList.value) {
        // console.log("wertyuio", el);
        if (el.ConstiuteName) {
            let Detail = []
            // console.log("el.ArrDic", el.ArrDic);
            for (let i = 0; i < el.ArrDic; i++) {
                if (el['valKey_' + (1 + (4 * i))])
                    Detail.push([el['valKey_' + (1 + (4 * i))], el['valValue_' + (1 + (4 * i)) || ""]])
                if (el['valKey_' + (2 + (4 * i))])
                    Detail.push([el['valKey_' + (2 + (4 * i))], el['valValue_' + (2 + (4 * i)) || ""]])
                if (el['valKey_' + (3 + (4 * i))])
                    Detail.push([el['valKey_' + (3 + (4 * i))], el['valValue_' + (3 + (4 * i)) || ""]])
                if (el['valKey_' + (4 + (4 * i))])
                    Detail.push([el['valKey_' + (4 + (4 * i))], el['valValue_' + (4 + (4 * i)) || ""]])
            }
            devSubsidiarys.push({ ConstiuteName: el.ConstiuteName, Remark: el.Remark, Detail: JSON.stringify(Detail) })
        }
    }
    // console.log("devSubsidiarys", devSparePartsRef.value.GetDataList());
    let devSparePartsArr = devSparePartsRef.value.GetDataList() // 备件和易损件
    let devLubricatedsArr = devLubricatedsRef.value.GetDataList() // 设备维护与保养
    let devManufacturesArr = devManufacturesRef.value.GetDataList() // 联系厂家
    let devPlcTags = dataTagList.value.filter(item => item.PlcTagId !== null); // plc

    console.log("----备件和易损件------", devSparePartsArr);
    console.log("-------设备维护与保养----------", devLubricatedsArr);
    console.log("-------联系厂家----------", devManufacturesArr);

    let data = {
        devEquipment: {
            ...baseData.value,
            Code: baseData.value.Code.trim(),
        },
        devSubsidiarys: devSubsidiarys,
        devSpareParts: devSparePartsArr,
        devLubricateds: devLubricatedsArr,
        devManufactures: devManufacturesArr,
        devPlcTags,
        devAttachments: attachmentList.value.map((r) => ({
            fileName: r.FileName || r.fileName,
            fileUrl: r.FileUrl || r.fileUrl,
            contentType: r.ContentType || r.contentType,
            fileSizeKb: r.FileSizeKb ?? r.fileSizeKb,
            remark: r.Remark || r.remark || ''
        }))
    }

    SaveEquipment(data).then((res) => {
        console.log("SaveEquipment", res);
        if (res.code == 200) {
            const d = res.data
            let msg = '保存成功'
            if (typeof d === 'string') msg = d
            else if (d && typeof d === 'object') {
                msg = d.message ?? msg
                if (d.id) baseData.value.Id = d.id
            }
            ElMessage.success(msg)
            if (baseData.value.Id) loadQr()
            emit("closeDialog")
        } else {
            ElMessage.error(res.msg || '保存失败')
        }
    })
}

const initEdit = (row) => {
    attachmentList.value = []
    qrBase64.value = ''
    qrLink.value = ''
    baseData.value = {
        Code: "",
        Name: "",
        IsElectricity: false,
        ElectricityRoom: "",
        State: "正常",
        LocalAddress: "",
        JsonStr: "",
        Remark: "",
        PrincipalUserId: null,
        ...row
    }

    if (!row || !row.Id) {
        SubsidiaryList.value = [{ ConstiuteName: "", Remark: "", ArrDic: 1 }]
        dataStandbyList.value = [{}, {}, {}, {}, {}, {}]
        dataLubricaList.value = [{}, {}, {}, {}, {}, {}]
        dataFactoryList.value = [{}]
        dataTagList.value = [{ PlcTagId: null, Address: "", Explain: "", Remark: "" }]
        nextTick(() => {
            devSparePartsRef.value?.reload()
            devLubricatedsRef.value?.reload()
            devManufacturesRef.value?.reload()
        })
        return
    }

    GetEquipmentDetail(row.Id).then(res => {
        console.log("GetEquipmentDetail", res)
        if (res.code == 200) {
            let data = JSON.parse(res.data)
            SubsidiaryList.value = []
            for (let i = 0; i < data.devSubsidiarys.length; i++) {
                let el = data.devSubsidiarys[i]

                let item = { ConstiuteName: el.ConstiuteName, Remark: el.Remark, ArrDic: 1 }

                if (el.Detail) {
                    let detail = JSON.parse(el.Detail)
                    item.ArrDic = Math.ceil(detail.length / 4)

                    for (let j = 1; j <= detail.length; j++) {
                        item['valKey_' + j] = detail[j - 1][0]
                        item['valValue_' + j] = detail[j - 1][1]
                    }
                }

                SubsidiaryList.value.push(item)
            }

            dataStandbyList.value = [...data.devSpareParts] // 备件
            nextTick(() => {
                devSparePartsRef.value.reload()
            })

            dataLubricaList.value = [...data.devLubricateds] // 润滑
            nextTick(() => {
                devLubricatedsRef.value.reload()
            })
            dataFactoryList.value = [...data.devManufactures] // 厂家
            nextTick(() => {
                devManufacturesRef.value.reload()
            })
            dataTagList.value = [...data.devPlcTags] // plctag

            const rawAtt = data.devAttachments || []
            attachmentList.value = rawAtt.map((a) => ({
                FileName: a.fileName ?? a.FileName,
                FileUrl: a.fileUrl ?? a.FileUrl,
                ContentType: a.contentType ?? a.ContentType,
                FileSizeKb: a.fileSizeKb ?? a.FileSizeKb
            }))
            loadQr()
        } else {
            ElMessage.error(res.msg)
        }
    })
}
defineExpose({
    initEdit
})

onMounted(() => {
    GetUserList().then(res => {
        console.log("GetUserList", res)
        optionsUser.value = JSON.parse(res.data)
    })

    GetEquipmentAddress().then(res => {
        console.log("GetEquipmentAddress", res)
        optionsLoca.value = JSON.parse(res.data)
    })

    GetEquipmentRoom().then(res => {
        console.log("GetEquipmentRoom", res)
        optionsRoom.value = JSON.parse(res.data)
    })

    GetPlcTagList().then(res => {
        console.log("GetPlcTagList", res)
        optionsPlcTag.value = JSON.parse(res.data)
    })
}) 
</script>

<style scoped lang="less">
.em-equipment-edit {
  box-sizing: border-box;
  padding: calc(12 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
  min-height: 100%;

  /* 控件尺寸：随视口动态缩放 */
  --em-equipment-edit-control-width-md: calc(220 * 100vw / var(--design-w));
  --em-equipment-edit-control-height: max(
    var(--app-control-input-min-height-px),
    var(--app-control-input-height)
  );
  --em-equipment-edit-control-font-size: var(--app-control-input-font-size);
  --em-equipment-edit-control-padding-x: var(--app-control-input-padding-x);
  --em-equipment-edit-control-padding-y: var(--app-control-input-padding-y);
  --em-equipment-edit-control-radius: var(--app-filter-bar-radius);
  --em-equipment-edit-control-icon-size: var(--app-control-input-icon-size);
  --em-equipment-edit-radio-dot-size: max(12px, calc(14 * 100vw / var(--design-w)));

  &__desc {
    :deep(.el-descriptions__header) {
      margin-bottom: calc(12 * 100vh / var(--design-h));
    }

    :deep(.el-descriptions__title) {
      font-size: var(--app-section-title-font-size, max(14px, calc(15 * 100vw / var(--design-w))));
      font-weight: var(--app-section-title-font-weight, 600);
      color: var(--app-section-title-color, #303133);
    }

    :deep(.el-descriptions__label) {
      font-size: var(--app-filter-control-font-size);
      color: var(--app-section-title-color, #606266);
      background-color: var(--app-list-table-header-bg, #f5f8fc) !important;
    }

    :deep(.el-descriptions__content) {
      font-size: var(--app-filter-control-font-size);
    }
  }

  &__save-btn {
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x);
    font-size: var(--app-control-btn-font-size);
  }

  &__control {
    width: 100%;
    height: var(--em-equipment-edit-control-height);
    --el-input-height: var(--em-equipment-edit-control-height);
    font-size: var(--em-equipment-edit-control-font-size);

    &--md {
      width: var(--em-equipment-edit-control-width-md);
      max-width: 100%;
    }

    :deep(.el-input__wrapper),
    :deep(.el-select__wrapper) {
      width: 100% !important;
      min-height: var(--em-equipment-edit-control-height) !important;
      height: var(--em-equipment-edit-control-height) !important;
      padding: var(--em-equipment-edit-control-padding-y) var(--em-equipment-edit-control-padding-x) !important;
      font-size: var(--em-equipment-edit-control-font-size);
      border-radius: var(--em-equipment-edit-control-radius);
      box-sizing: border-box;
      line-height: 1.4;
      align-items: center;
    }

    :deep(.el-input__inner),
    :deep(.el-select__selected-item),
    :deep(.el-select__placeholder) {
      font-size: var(--em-equipment-edit-control-font-size);
      line-height: 1.4;
    }

    :deep(.el-select__caret),
    :deep(.el-input__icon) {
      font-size: var(--em-equipment-edit-control-icon-size);
    }
  }

  &__radio-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: calc(8 * 100vw / var(--design-w));

    :deep(.el-radio) {
      --el-radio-font-size: var(--em-equipment-edit-control-font-size);
      --el-radio-input-height: var(--em-equipment-edit-radio-dot-size);
      --el-radio-input-width: var(--em-equipment-edit-radio-dot-size);
      height: var(--em-equipment-edit-control-height) !important;
      min-height: var(--em-equipment-edit-control-height);
      margin-right: 0;
      font-size: var(--em-equipment-edit-control-font-size);
      line-height: 1.4;
    }

    :deep(.el-radio.is-bordered) {
      padding: 0 calc(12 * 100vw / var(--design-w)) 0 calc(8 * 100vw / var(--design-w));
      border-radius: var(--em-equipment-edit-control-radius);
      box-sizing: border-box;
    }

    :deep(.el-radio__label) {
      font-size: var(--em-equipment-edit-control-font-size);
      padding-left: calc(6 * 100vw / var(--design-w));
      line-height: 1.4;
    }

    :deep(.el-radio__inner) {
      width: var(--em-equipment-edit-radio-dot-size);
      height: var(--em-equipment-edit-radio-dot-size);
    }

    :deep(.el-radio__inner::after) {
      width: calc(var(--em-equipment-edit-radio-dot-size) * 0.36);
      height: calc(var(--em-equipment-edit-radio-dot-size) * 0.36);
    }
  }

  &__tabs {
    margin-top: calc(16 * 100vh / var(--design-h));
    border-radius: calc(8 * 100vw / var(--design-w));
    overflow: hidden;
    box-shadow: none;

    :deep(.el-tabs__header) {
      background-color: var(--app-list-table-header-bg, #f5f8fc);
    }

    :deep(.el-tabs__item) {
      font-size: var(--app-filter-control-font-size);
      color: var(--app-section-title-color, #606266);

      &.is-active {
        color: var(--el-color-primary);
        font-weight: var(--app-section-title-font-weight, 600);
      }
    }

    :deep(.el-tabs__content) {
      padding: calc(16 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    }

    /* Tabs 内 InputTable 等子组件输入框同步视口尺寸 */
    :deep(.em-input-table) {
      .el-input,
      .el-select,
      .el-date-editor,
      .el-input-number {
        --el-input-height: var(--em-equipment-edit-control-height);
        font-size: var(--em-equipment-edit-control-font-size);
      }

      .el-input__wrapper,
      .el-select__wrapper {
        min-height: var(--em-equipment-edit-control-height) !important;
        height: var(--em-equipment-edit-control-height) !important;
        padding: var(--em-equipment-edit-control-padding-y) var(--em-equipment-edit-control-padding-x) !important;
        font-size: var(--em-equipment-edit-control-font-size);
        border-radius: var(--em-equipment-edit-control-radius);
      }

      .el-input__inner,
      .el-select__selected-item {
        font-size: var(--em-equipment-edit-control-font-size);
      }

      .el-input-number .el-input-number__decrease,
      .el-input-number .el-input-number__increase {
        width: var(--em-equipment-edit-control-icon-size);
        font-size: var(--em-equipment-edit-control-icon-size);
      }
    }
  }

  &__compose-table {
    &:not(:first-of-type) {
      margin-top: calc(16 * 100vh / var(--design-h));
    }
  }

  &__compose-action {
    margin-right: calc(20 * 100vw / var(--design-w));
  }

  &__table {
    width: 100%;

    :deep(.el-table) {
      --el-table-border-color: var(--el-border-color-lighter);
      --el-table-header-bg-color: var(--app-list-table-header-bg, #f5f8fc);
      --el-table-row-hover-bg-color: var(--app-list-table-row-hover-bg, #f5f9ff);
    }

    :deep(.el-table__header-wrapper .el-table__cell) {
      background-color: var(--app-list-table-header-bg, #f5f8fc) !important;
      color: var(--app-section-title-color, #303133) !important;
      font-weight: var(--app-section-title-font-weight, 600);
      font-size: var(--app-filter-control-font-size);
      padding: var(--app-list-table-cell-padding-y, calc(10 * 100vh / var(--design-h)))
        var(--app-list-table-cell-padding-x, calc(12 * 100vw / var(--design-w)));
    }

    :deep(.el-table__body .el-table__cell) {
      padding: calc(6 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
      font-size: var(--app-filter-control-font-size);
    }
  }

  &__table-cell {
    padding: calc(6 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
  }

  &__attach-panel {
    display: flex;
    flex-direction: column;
    gap: calc(12 * 100vh / var(--design-h));
  }

  &__section-title {
    position: relative;
    margin: 0 0 calc(12 * 100vh / var(--design-h));
    padding-left: var(--app-section-title-padding-left, calc(10 * 100vw / var(--design-w)));
    font-size: var(--app-section-title-font-size, max(14px, calc(15 * 100vw / var(--design-w))));
    font-weight: var(--app-section-title-font-weight, 600);
    color: var(--app-section-title-color, #303133);
    line-height: 1.4;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: var(--app-section-title-accent-width, calc(3 * 100vw / var(--design-w)));
      height: calc(14 * 100vh / var(--design-h));
      border-radius: calc(2 * 100vw / var(--design-w));
      background: var(--el-color-primary);
    }
  }

  &__attach-upload-btn {
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x);
    font-size: var(--app-control-btn-font-size);
    border-radius: var(--app-filter-bar-radius);
  }

  &__attach-toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: calc(12 * 100vw / var(--design-w));
    margin-bottom: 0;
  }

  &__attach-tip {
    font-size: var(--app-filter-control-font-size);
    color: var(--el-text-color-secondary);
    max-width: calc(720 * 100vw / var(--design-w));
    line-height: 1.5;
  }

  &__attach-table {
    width: 100%;
    max-width: calc(960 * 100vw / var(--design-w));
    border-radius: calc(8 * 100vw / var(--design-w));
    overflow: hidden;

    :deep(.el-table__body .el-table__cell) {
      padding: calc(10 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    }
  }

  &__attach-filename {
    display: inline-block;
    max-width: 100%;
    color: var(--app-section-title-color, #303133);
    word-break: break-all;
    line-height: 1.5;
  }

  &__attach-actions {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: calc(12 * 100vw / var(--design-w));
  }

  &__attach-remove-btn {
    font-size: var(--app-filter-control-font-size);
    padding: 0;
  }

  &__attach-empty {
    margin: 0;
    padding: calc(20 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    text-align: center;
    font-size: var(--app-filter-control-font-size);
    color: var(--el-text-color-secondary);
    background: #f8fafc;
    border: 1px dashed var(--el-border-color-lighter);
    border-radius: calc(8 * 100vw / var(--design-w));
  }

  &__link-open {
    font-size: var(--app-filter-control-font-size);
    color: var(--el-color-primary);
    text-decoration: none;
    line-height: 1.4;

    &:hover {
      text-decoration: underline;
      color: var(--el-color-primary-light-3);
    }
  }

  &__qr-section {
    margin-top: calc(8 * 100vh / var(--design-h));
    padding-top: calc(16 * 100vh / var(--design-h));
    border-top: 1px solid var(--el-border-color-lighter);
  }

  &__qr-block {
    padding: calc(16 * 100vh / var(--design-h)) calc(16 * 100vw / var(--design-w));
    border: 1px solid #d0e3f5;
    border-radius: calc(8 * 100vw / var(--design-w));
    background: #f8fbff;
    max-width: calc(480 * 100vw / var(--design-w));
  }

  &__qr-actions {
    display: flex;
    flex-wrap: wrap;
    gap: calc(8 * 100vw / var(--design-w));
    margin-bottom: calc(12 * 100vh / var(--design-h));
  }

  &__qr-btn {
    min-height: max(var(--app-control-btn-min-height-px), var(--app-control-btn-height));
    padding: var(--app-control-btn-padding-y) var(--app-control-btn-padding-x);
    font-size: var(--app-control-btn-font-size);
    border-radius: var(--app-filter-bar-radius);
  }

  &__qr-link {
    margin: 0 0 calc(12 * 100vh / var(--design-h));
    padding: calc(8 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
    font-size: calc(12 * 100vw / var(--design-w));
    word-break: break-all;
    color: var(--el-text-color-regular);
    background: #fff;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: calc(6 * 100vw / var(--design-w));
    line-height: 1.5;
  }

  &__qr-img-wrap {
    display: inline-flex;
    padding: calc(10 * 100vw / var(--design-w));
    background: #fff;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: calc(8 * 100vw / var(--design-w));
    box-shadow: 0 calc(2 * 100vh / var(--design-h)) calc(8 * 100vh / var(--design-h)) rgba(0, 0, 0, 0.06);
  }

  &__qr-img {
    width: calc(180 * 100vw / var(--design-w));
    height: calc(180 * 100vw / var(--design-w));
    max-width: 180px;
    max-height: 180px;
    display: block;
    border-radius: calc(4 * 100vw / var(--design-w));
  }

  &__hint {
    color: var(--el-text-color-secondary);
    font-size: var(--app-filter-control-font-size);

    &--spaced {
      margin-top: calc(8 * 100vh / var(--design-h));
    }
  }

  .myTable {
    /* 数据行 / 备注行统一高度（以备注行为基准） */
    --em-equipment-edit-compose-row-height: max(
      calc(var(--em-equipment-edit-control-height) + 8 * 100vh / var(--design-h)),
      calc(44 * 100vh / var(--design-h))
    );
    --em-equipment-edit-compose-header-bg: #eef4fb;
    --em-equipment-edit-compose-label-bg: #e8f2fc;
    --em-equipment-edit-compose-label-bg-hover: #dcecff;
    --em-equipment-edit-compose-label-color: #409eff;
    --em-equipment-edit-compose-value-bg: #ffffff;
    --em-equipment-edit-compose-value-bg-alt: #f8fafc;
    --em-equipment-edit-compose-value-bg-hover: #f0f6ff;
    --em-equipment-edit-compose-border-color: #d0e3f5;
    --em-equipment-edit-compose-placeholder-color: #4a4a4a;

    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    border-radius: calc(8 * 100vw / var(--design-w));
    overflow: hidden;
    border: 1px solid var(--em-equipment-edit-compose-border-color);
    font-size: var(--app-filter-control-font-size);

    th,
    td {
      min-width: calc(100 * 100vw / var(--design-w));
      height: var(--em-equipment-edit-control-height);
      min-height: var(--em-equipment-edit-control-height);
      padding: calc(6 * 100vh / var(--design-h)) calc(10 * 100vw / var(--design-w));
      border: 1px solid var(--em-equipment-edit-compose-border-color);
      vertical-align: middle;
      text-align: center;
    }

    th {
      background-color: var(--em-equipment-edit-compose-header-bg);
      color: #303133;
      font-weight: var(--app-section-title-font-weight, 600);
    }

    tbody td,
    tfoot td {
      height: var(--em-equipment-edit-compose-row-height);
      min-height: var(--em-equipment-edit-compose-row-height);
      padding: calc(8 * 100vh / var(--design-h)) calc(12 * 100vw / var(--design-w));
    }

    tbody tr:nth-child(even) .tabValue {
      background-color: var(--em-equipment-edit-compose-value-bg-alt);
    }

    .tabLable {
      font-weight: 600;
      background-color: var(--em-equipment-edit-compose-label-bg);
      color: var(--em-equipment-edit-compose-label-color);
      cursor: pointer;
      transition: background-color 0.2s;

      &:hover {
        background-color: var(--em-equipment-edit-compose-label-bg-hover);
      }
    }

    .tabValue {
      background-color: var(--em-equipment-edit-compose-value-bg);
      color: var(--app-section-title-color, #303133);
      cursor: pointer;
      transition: background-color 0.2s;

      &:hover {
        background-color: var(--em-equipment-edit-compose-value-bg-hover);
      }
    }

    tfoot .tabLable {
      background-color: var(--em-equipment-edit-compose-header-bg);
      color: #303133;
    }

    tfoot .tabValue {
      text-align: left;
      background-color: var(--em-equipment-edit-compose-value-bg);
    }

    .clickText {
      text-decoration: none;
      color: var(--el-color-primary);
      cursor: pointer;
      font-weight: 500;

      &:hover {
        color: var(--el-color-primary-light-3);
        text-decoration: underline;
      }
    }

    :deep(.el-input) {
      width: 100%;
      height: var(--em-equipment-edit-control-height);
      --el-input-height: var(--em-equipment-edit-control-height);
      --el-input-placeholder-color: var(--em-equipment-edit-compose-placeholder-color);
      font-size: var(--em-equipment-edit-control-font-size);
    }

    :deep(.el-input__wrapper) {
      width: 100% !important;
      min-height: var(--el-input-height) !important;
      height: var(--el-input-height) !important;
      padding: var(--em-equipment-edit-control-padding-y) calc(8 * 100vw / var(--design-w)) !important;
      font-size: var(--em-equipment-edit-control-font-size);
      border-radius: var(--em-equipment-edit-control-radius);
      box-shadow: none;
      background: transparent;
      box-sizing: border-box;
      line-height: 1.4;
      align-items: center;
    }

    tbody .tabValue :deep(.el-input__wrapper) {
      background: rgba(255, 255, 255, 0.72);
    }

    :deep(.el-input__inner),
    :deep(input.el-input__inner) {
      font-size: var(--em-equipment-edit-control-font-size);
      line-height: 1.4;

      &::placeholder {
        color: var(--em-equipment-edit-compose-placeholder-color);
        opacity: 1;
      }
    }

    :deep(input::placeholder) {
      color: var(--em-equipment-edit-compose-placeholder-color);
      opacity: 1;
    }
  }
}

.cell-item {
  display: flex;
  align-items: center;
  gap: calc(4 * 100vw / var(--design-w));
}
</style>
