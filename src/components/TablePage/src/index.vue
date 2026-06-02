<template>
    <div ref="tablePageRoot" :class="prefixCls" v-loading="tableLoading">
        <el-table
            :class="`${prefixCls}__table`"
            style="width: 100%"
            :data="tableData"
            @header-dragend="refshLayout"
            :height="tablePageHeight + 'px'"
            ref="mytablepage"
            @row-dblclick="dbSelected"
            @row-click="handleRowClick"
            :highlight-current-row="singleSelect"
            :row-class-name="SetTableRowClassName"
            :span-method="spanMethod"
            @current-change="handleChange"
            @selection-change="handleSelectionChange"
        >
            <el-table-column type="selection" width="55" align="center" v-if="!singleSelect" />
            <el-table-column
label="序号" align="center" fixed width="100" v-if="rowNumber" type="index"
                :index="indexMethod" />
            <el-table-column
v-for="(th, key) in columns" :key="key" :prop="th.key" :label="th.name" :fixed="th.fixed"
                :width="th.width" :align="th.align || 'center'" :header-align="th.headerAlign || th.align || 'center'"
                :show-overflow-tooltip="isColumnOverflowTooltip(th)"
                :label-class-name="th.labelClassName" :class-name="th.className">
                <template #default="scope" v-if="!th.childrens">
                    <el-tag
                        v-if="th.tagtype"
                        :closable="false"
                        :type="th.tagtype"
                        :class="`${prefixCls}__cell-tag`"
                    >
                        <span v-html="th.formatter ? th.formatter(scope.row, scope.$index) : scope.row[th.key]"></span>
                    </el-tag>
                    <el-slider
                        v-else-if="th.slider"
                        v-model="scope.row[th.key]"
                        :show-stops="th.sliderShowStops !== false"
                        :class="`${prefixCls}__cell-slider`"
                        @change="handleSliderChange(scope.row, th)"
                    />
                    <el-switch
                        v-else-if="th.switch"
                        :model-value="getSwitchModelValue(scope.row, th)"
                        :active-value="true"
                        :inactive-value="false"
                        :class="[
                            `${prefixCls}__cell-switch`,
                            th.switchInlinePrompt ? `${prefixCls}__cell-switch--inline` : '',
                        ]"
                        :active-text="th.switchActiveText"
                        :inactive-text="th.switchInactiveText"
                        :inline-prompt="!!th.switchInlinePrompt"
                        @update:model-value="(val) => setSwitchModelValue(scope.row, th, val)"
                        @change="handleSwitchChange(scope.row, th)"
                    />
                    <el-image
v-else-if="th.image" :src="baseUrl + scope.row[th.key]"
                        :preview-src-list="[baseUrl + scope.row[th.key]]" style="height: 35px;"
                        :preview-teleported="true" />
                    <span
v-else
                        v-html="th.formatter ? th.formatter(scope.row, scope.$index) : scope.row[th.key]"></span>
                </template>

                <template #default="scope1" v-else>
                    {{ scope1 }} <!-- 无意义 -->

                    <el-table-column
v-for="(th_c, key_c) in th.childrens" :key="key_c" :prop="th_c.key"
                        :label="th_c.name" :fixed="th_c.fixed" :width="th_c.width" :align="th_c.align || 'center'"
                        :header-align="th_c.headerAlign || th_c.align || 'center'"
                        :show-overflow-tooltip="isColumnOverflowTooltip(th_c)">
                        <template #default="scope">
                            <el-tag
                                v-if="th_c.tagtype"
                                :closable="false"
                                :type="th_c.tagtype"
                                :class="`${prefixCls}__cell-tag`"
                            >
                                <span
                                    v-html="th_c.formatter ? th_c.formatter(scope.row, scope.$index) : scope.row[th_c.key]"
                                ></span>
                            </el-tag>
                            <el-slider
                                v-else-if="th_c.slider"
                                v-model="scope.row[th_c.key]"
                                :show-stops="th_c.sliderShowStops !== false"
                                :class="`${prefixCls}__cell-slider`"
                                @change="handleSliderChange(scope.row, th_c)"
                            />
                            <el-switch
                                v-else-if="th_c.switch"
                                :model-value="getSwitchModelValue(scope.row, th_c)"
                                :active-value="true"
                                :inactive-value="false"
                                :class="[
                                    `${prefixCls}__cell-switch`,
                                    th_c.switchInlinePrompt ? `${prefixCls}__cell-switch--inline` : '',
                                ]"
                                :active-text="th_c.switchActiveText"
                                :inactive-text="th_c.switchInactiveText"
                                :inline-prompt="!!th_c.switchInlinePrompt"
                                @update:model-value="(val) => setSwitchModelValue(scope.row, th_c, val)"
                                @change="handleSwitchChange(scope.row, th_c)"
                            />
                            <span
v-else
                                v-html="th_c.formatter ? th_c.formatter(scope.row, scope.$index) : scope.row[th_c.key]"></span>
                        </template>
                    </el-table-column>

                </template>
            </el-table-column>
            <el-table-column
                v-if="toolbar.length"
                fixed="right"
                align="center"
                label="操作"
                :width="toolbarWidth"
                :class-name="`${prefixCls}__tool-col`"
            >
                <template #default="scope">
                    <div :class="`${prefixCls}__tool-cell`">
                        <template
                            v-for="btn in splitToolbarForRow(scope.row).primary"
                            :key="btn._toolbarIndex"
                        >
                            <el-button
                                text
                                :type="btn.type || 'primary'"
                                :class="`${prefixCls}__tool-btn ${prefixCls}__tool-btn--${btn.type || 'primary'}`"
                                @click="buttonHandle(scope.row, btn.methods, btn.type, btn.name, btn._toolbarIndex)"
                            >
                                <Icon v-if="btn.iconame" :icon="btn.iconame" />
                                <span v-if="btn.name">{{ btn.name }}</span>
                            </el-button>
                        </template>
                        <el-dropdown
                            v-if="splitToolbarForRow(scope.row).more.length"
                            trigger="click"
                            :class="`${prefixCls}__tool-more`"
                            :popper-class="toolDropdownPopperClass"
                            @command="(cmd) => handleToolbarMoreCommand(scope.row, cmd)"
                        >
                            <el-button
                                text
                                type="primary"
                                :class="`${prefixCls}__tool-btn ${prefixCls}__tool-btn--primary ${prefixCls}__tool-more-trigger`"
                            >
                                {{ toolbarMoreLabel }}
                            </el-button>
                            <template #dropdown>
                                <el-dropdown-menu :class="`${prefixCls}__tool-dropdown-menu`">
                                    <el-dropdown-item
                                        v-for="btn in splitToolbarForRow(scope.row).more"
                                        :key="btn._toolbarIndex"
                                        :command="btn"
                                        :class="`${prefixCls}__tool-dropdown-item ${prefixCls}__tool-dropdown-item--${btn.type || 'primary'}`"
                                    >
                                        <span :class="`${prefixCls}__tool-dropdown-item-inner`">
                                            <Icon v-if="btn.iconame" :icon="btn.iconame" />
                                            <span>{{ btn.name }}</span>
                                        </span>
                                    </el-dropdown-item>
                                </el-dropdown-menu>
                            </template>
                        </el-dropdown>
                    </div>
                </template>
            </el-table-column>
        </el-table>
        <div v-if="!hidePagination" :class="`${prefixCls}__pagination`">
            <el-pagination
@size-change="handleSizeChange" @current-change="handleCurrentChange"
                :current-page="pageIndex" :page-sizes="pageList" :page-size="pageSize"
                layout="total, sizes, prev, pager, next, jumper" :total="total" />
        </div>
    </div>
</template>
<script setup>
import { ref, watch, onMounted, onUnmounted, computed, nextTick } from 'vue';
import {
    ElMessage,
    ElMessageBox,
    ElTable,
    ElTableColumn,
    ElTag,
    ElSwitch,
    ElSlider,
    ElPagination,
    ElImage,
    ElDropdown,
    ElDropdownMenu,
    ElDropdownItem,
} from 'element-plus';
import http from '@/axios'
import { useDesign } from '@/hooks/web/useDesign'
const baseUrl = import.meta.env.VITE_API_BASE_PATH
const { getPrefixCls } = useDesign()
const prefixCls = getPrefixCls('tablepage');
const toolDropdownPopperClass = `${prefixCls}-tool-dropdown-popper`;
// :header-cell-style="{ background: 'var(--header-bg, #eef1f6)', color: 'var(--header-color, #606266)', }"
const props = defineProps({
    tableHeight: {
        type: Number,
        default: 0,
    },
    rowNumber: {
        type: Boolean,
        default: true,
    },
    tableParams: {
        type: Object,
        default: function () {
            return {};
        },
    },
});
const indexMethod = (index) => {
    return (index + 1) + ((pageIndex.value - 1) * pageSize.value)
}
//#region 组件消息传递
const emits = defineEmits(['buttonHandle', 'dbSelected', 'switchChange', 'sliderChange', 'selectChange']);

const tablePageRoot = ref(null);
const tableBodyHeight = ref(400);
const viewportWidth = ref(typeof window === 'undefined' ? 1920 : window.innerWidth);
let tableResizeObserver = null;

const tablePageHeight = computed(() => {
    if (props.tableHeight > 0) return props.tableHeight;
    return tableBodyHeight.value;
});

const updateTableBodyHeight = () => {
    if (props.tableHeight > 0) return;
    const root = tablePageRoot.value;
    if (!root?.clientHeight) return;
    const paginationEl = hidePagination.value
        ? null
        : root.querySelector(`.${prefixCls}__pagination`);
    const pagH = paginationEl?.offsetHeight ?? (hidePagination.value ? 0 : 52);
    const gap = 12;
    tableBodyHeight.value = Math.max(120, root.clientHeight - pagH - gap);
    nextTick(() => mytablepage.value?.doLayout?.());
};

const columns = computed(() => props.tableParams.columns || []);

const isColumnOverflowTooltip = (column) => {
    if (column?.showOverflowTooltip === false) return false;
    if (column?.switch || column?.slider) return false;
    return column?.showOverflowTooltip !== false;
};

const spanMethod = computed(() => props.tableParams.spanMethod || undefined);

const toolbar = computed(() => props.tableParams.toolbar || []);

/** 操作列宽度（px，按实际可见按钮与折叠布局估算） */
const TOOLBAR_WIDTH_ART = {
    cellPad: 24,
    btnGap: 8,
    btnPadX: 8,
    btnMinShort: 36,
    btnMin: 44,
    font: 13,
    icon: 18,
    iconTextGap: 2,
    min: 96,
    buffer: 8,
}

const listQuery = computed(() => {
    // console.log('listQuery', props.tableParams.listQuery);
    return props.tableParams.listQuery;
});

const url = computed(() => props.tableParams.url);

const isStaticTable = computed(() => !url.value);

const hidePagination = computed(
    () => props.tableParams.hidePagination === true || isStaticTable.value,
);

const requestMethod = computed(() =>
    String(props.tableParams.requestMethod || 'post').toLowerCase()
);

const pageParamKey = computed(() => props.tableParams.pageParam || 'pageIndex');

const pageSizeParamKey = computed(() => props.tableParams.pageSizeParam || 'pageSize');

function buildListRequestParams(pageNo) {
    return {
        ...listQuery.value,
        [pageParamKey.value]: pageNo,
        [pageSizeParamKey.value]: pageSize.value
    };
}

function fetchList(pageNo) {
    if (isStaticTable.value) {
        applyStaticRows();
        return Promise.resolve();
    }
    tableLoading.value = true;
    const requestUrl = url.value;
    const params = buildListRequestParams(pageNo);
    const req =
        requestMethod.value === 'get'
            ? http.get({ url: requestUrl, params })
            : http.post({ url: requestUrl, data: params });
    return req
        .then((res) => {
            if (res.code != 200) {
                ElMessage.error(res.msg);
                tableData.value = [];
                total.value = 0;
                return;
            }
            applyListPayload(res.data);
        })
        .catch(() => {
            tableData.value = [];
            total.value = 0;
        })
        .finally(() => {
            tableLoading.value = false;
        });
}
const singleSelect = computed(() => {
    return !props.tableParams.singleSelect;
}); // 选择是否单选
const handelClick = () => { };

function isToolbarBtnVisible(btn, row) {
    if (typeof btn?.visible === 'function') return btn.visible(row);
    return true;
}

/** 可见按钮达到该数量时折叠：前 N 个外露，其余进「更多」；toolbarFold: false 关闭折叠 */
const toolbarFoldThreshold = computed(() => {
    const n = props.tableParams.toolbarFoldThreshold
    return Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n) : 5
})

/** 折叠时外露的真实按钮个数（默认 4，与常见「详情+通过+驳回+作废」一致） */
const toolbarInlineBeforeMore = computed(() => {
    const n = props.tableParams.toolbarInlineBeforeMore ?? props.tableParams.toolbarInlineMax
    return Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n) : 4
})

const toolbarMoreLabel = computed(() => props.tableParams.toolbarMoreLabel || '更多')

function isToolbarFoldEnabled() {
    return props.tableParams.toolbarFold !== false
}

function getVisibleToolbarButtons(row) {
    return toolbar.value
        .map((btn, index) => ({ ...btn, _toolbarIndex: index }))
        .filter((btn) => isToolbarBtnVisible(btn, row))
}

function splitToolbarForRow(row) {
    const visible = getVisibleToolbarButtons(row)
    if (!isToolbarFoldEnabled()) {
        return { primary: visible, more: [] }
    }
    const threshold = toolbarFoldThreshold.value
    const inlineCount = toolbarInlineBeforeMore.value
    if (visible.length < threshold) {
        return { primary: visible, more: [] }
    }
    return {
        primary: visible.slice(0, inlineCount),
        more: visible.slice(inlineCount),
    }
}

function handleToolbarMoreCommand(row, btn) {
    if (!btn) return
    buttonHandle(row, btn.methods, btn.type, btn.name, btn._toolbarIndex)
}

function getDesignWidth() {
    if (typeof window === 'undefined') return 1920
    const val = getComputedStyle(document.documentElement).getPropertyValue('--design-w')
    const n = Number.parseFloat(val)
    return Number.isFinite(n) && n > 0 ? n : 1920
}

function designToViewportPx(value) {
    return value * viewportWidth.value / getDesignWidth()
}

function measureToolbarTextWidthPx(text) {
    const value = String(text || '')
    if (!value) return 0
    const fontSize = designToViewportPx(TOOLBAR_WIDTH_ART.font)

    if (typeof document !== 'undefined') {
        const canvas = measureToolbarTextWidthPx._canvas || document.createElement('canvas')
        measureToolbarTextWidthPx._canvas = canvas
        const context = canvas.getContext('2d')
        if (context) {
            context.font = `${fontSize}px sans-serif`
            return context.measureText(value).width
        }
    }

    return [...value].reduce((sum, char) => {
        const code = char.codePointAt(0) || 0
        const isWide = code > 0x2e80
        return sum + fontSize * (isWide ? 1 : 0.58)
    }, 0)
}

function estimateToolbarRowLayoutWidthPx(visibleItems) {
    if (!visibleItems?.length) return TOOLBAR_WIDTH_ART.min
    if (!isToolbarFoldEnabled() || visibleItems.length < toolbarFoldThreshold.value) {
        return estimateToolbarItemsWidthPx(visibleItems)
    }
    const primary = visibleItems.slice(0, toolbarInlineBeforeMore.value)
    return estimateToolbarItemsWidthPx([...primary, { name: toolbarMoreLabel.value }])
}

function estimateToolbarButtonWidthPx(el) {
    const name = String(el?.name || '')
    const textLen = [...name].length
    let btnW = designToViewportPx(TOOLBAR_WIDTH_ART.btnPadX * 2)
    if (el?.iconame) {
        btnW += designToViewportPx(TOOLBAR_WIDTH_ART.icon)
        if (name) btnW += designToViewportPx(TOOLBAR_WIDTH_ART.iconTextGap)
    }
    btnW += measureToolbarTextWidthPx(name)
    const minW = designToViewportPx(textLen <= 2 ? TOOLBAR_WIDTH_ART.btnMinShort : TOOLBAR_WIDTH_ART.btnMin)
    return Math.max(minW, btnW)
}

function estimateToolbarItemsWidthPx(items) {
    if (!items?.length) return TOOLBAR_WIDTH_ART.min

    let width = designToViewportPx(TOOLBAR_WIDTH_ART.cellPad)
    items.forEach((el, i) => {
        if (i > 0) width += designToViewportPx(TOOLBAR_WIDTH_ART.btnGap)
        width += estimateToolbarButtonWidthPx(el)
    })
    return Math.max(
        designToViewportPx(TOOLBAR_WIDTH_ART.min),
        Math.ceil(width + designToViewportPx(TOOLBAR_WIDTH_ART.buffer))
    )
}

/** 条件显示按钮：按「每行实际可见」取最大宽度，而非 toolbar 配置项总数 */
function resolveToolbarWidthSampleRows() {
    const sample = props.tableParams.toolbarWidthSampleRows
    if (Array.isArray(sample) && sample.length) return sample

    const rows = tableData.value
    if (Array.isArray(rows) && rows.length) return rows

    return Array.from({ length: 12 }, (_, i) => ({ status: i }))
}

const toolbarWidth = computed(() => {
    const override = props.tableParams.toolbarWidth
    if (override != null && override !== '') {
        return typeof override === 'number' ? `${override}` : String(override)
    }

    const items = toolbar.value
    if (!items.length) return String(Math.ceil(designToViewportPx(TOOLBAR_WIDTH_ART.min)))

    const hasConditionalVisible = items.some((el) => typeof el.visible === 'function')
    if (!hasConditionalVisible) {
        return String(estimateToolbarRowLayoutWidthPx(items))
    }

    let maxPx = designToViewportPx(TOOLBAR_WIDTH_ART.min)
    for (const row of resolveToolbarWidthSampleRows()) {
        const visible = getVisibleToolbarButtons(row)
        maxPx = Math.max(maxPx, estimateToolbarRowLayoutWidthPx(visible))
    }
    return String(maxPx)
})

const buttonHandle = (row, methods, type, name, index) => {
    console.log('btnHandle', row, methods, type, name, index);
    if (type == 'danger') {
        ElMessageBox.confirm(`确定要执行${name}吗？`, '是否继续?', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
        })
            .then(async () => {
                emits('buttonHandle', row, methods);
            })
            .catch(() => {
                ElMessage({
                    type: 'info',
                    message: '取消操作！',
                });
            });
    } else {
        emits('buttonHandle', row, methods);
    }
};

const handleSliderChange = (row, th) => {
    emits('sliderChange', row, th?.key);
};

const isSwitchFieldOn = (row, th) => {
    const v = row[th.key];
    const activeVal = th.switchActiveValue ?? true;
    if (v === activeVal) return true;
    if (activeVal === true && !!v && v !== '0' && Number(v) !== 0) return true;
    if (activeVal === false && (v === 0 || v === '0' || v === false)) return true;
    return false;
};

/** 开关展示值（支持 switchInvert：ON=启用类语义，与字段 true 可相反） */
const getSwitchModelValue = (row, th) => {
    const rawOn = isSwitchFieldOn(row, th);
    return th.switchInvert ? !rawOn : rawOn;
};

const setSwitchModelValue = (row, th, checked) => {
    const activeVal = th.switchActiveValue ?? true;
    const inactiveVal = th.switchInactiveValue ?? false;
    const dataOn = th.switchInvert ? !checked : checked;
    row[th.key] = dataOn ? activeVal : inactiveVal;
};

const handleSwitchChange = (row, th) => {
    const key = th?.key ?? th;
    const column = typeof th === 'object' ? th : null;
    if (column?.switchNoConfirm) {
        emits('switchChange', row, key);
        return;
    }

    const oldValue = !row[key]; // 获取 switch 之前的状态
    console.log('switchChange', row, key)

    if (row[key] === true) {
        ElMessageBox.confirm(`确定要启用吗？`, `是否继续？`, {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
        })
            .then(async () => {
                emits('switchChange', row);
            })
            .catch(() => {
                row[key] = oldValue; // 将 switch 的值重置为之前的状态
                ElMessage({
                    type: 'info',
                    message: '取消操作！',
                });
            });
    } else {
        ElMessageBox.confirm(`确定要停用吗？`, `是否继续？`, {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning',
        })
            .then(async () => {
                emits('switchChange', row);
            })
            .catch(() => {
                row[key] = oldValue; // 将 switch 的值重置为之前的状态
                ElMessage({
                    type: 'info',
                    message: '取消操作！',
                });
            });
    }
}
//#endregion 组件消息传递

//#region  基本数据
const tableLoading = ref(false);
const tableData = ref([]);

const SelectRow = ref(null);
const SelectRows = ref([]);

const total = ref(0);
const pageSize = ref(15);
const pageList = ref([8, 15, 30, 50, 100]);
const pageIndex = ref(1);
const mytablepage = ref();
//#endregion 基本数据
//#region 表格相关事假
const refshLayout = () => {
    mytablepage.value.doLayout();
};
const dbSelected = (row) => {
    emits('dbSelected', row);
};

const handleRowClick = (row, column, event) => {
    if (!singleSelect.value) {
        // 单选时不执行
        mytablepage.value.toggleRowSelection(row);
    }
};

const handleChange = (val) => {
    SelectRow.value = val;
    emits('selectChange', val);
};

const handleSelectionChange = (val) => {
    SelectRow.value = val;
    SelectRows.value = val;
    emits('selectChange', Array.isArray(val) ? (val.length ? val[val.length - 1] : null) : val);
};

const handleSizeChange = (val) => {
    pageSize.value = val;
    pageIndex.value = 1;
    getTableData();
};

const handleCurrentChange = (val) => {
    console.log('val', val);
    pageIndex.value = val;
    getTableData();
};

function applyStaticRows() {
    const rows = props.tableParams.rows;
    tableData.value = Array.isArray(rows) ? [...rows] : [];
    total.value = tableData.value.length;
}

function applyListPayload(resData) {
    if (resData == null || resData === '') {
        tableData.value = [];
        total.value = 0;
        return;
    }
    if (typeof resData === 'string') {
        try {
            const listData = JSON.parse(resData);
            if (listData == null) {
                tableData.value = [];
                total.value = 0;
                return;
            }
            tableData.value = listData.Data ?? listData.data ?? listData.records ?? listData.list ?? [];
            total.value = listData.Total ?? listData.total ?? 0;
        } catch {
            tableData.value = [];
            total.value = 0;
        }
        return;
    }
    const d = resData;
    tableData.value = d?.Data ?? d?.data ?? d?.records ?? d?.list ?? [];
    total.value = d?.Total ?? d?.total ?? 0;
}

// 获取数据
const getTableData = () => {
    if (isStaticTable.value) {
        applyStaticRows();
        return Promise.resolve();
    }
    return fetchList(pageIndex.value);
};

// 刷新数据（重置到第一页）
const reloadTable = () => {
    if (isStaticTable.value) {
        applyStaticRows();
        return Promise.resolve();
    }
    pageIndex.value = 1;
    return fetchList(1);
};

const SetTableRowClassName = (row, index) => {
    if (row.bgClass) {
        return row.bgClass;
    }
    return '';
};
//#endregion 表格相关事假

watch(
    () => props.tableHeight,
    (h) => {
        if (h > 0) {
            tableBodyHeight.value = h;
            nextTick(() => mytablepage.value?.doLayout?.());
        } else {
            updateTableBodyHeight();
        }
    },
);

watch(
    () => props.tableParams.rows,
    () => {
        if (isStaticTable.value) applyStaticRows();
    },
    { deep: true },
);

const updateViewportWidth = () => {
    if (typeof window === 'undefined') return
    viewportWidth.value = window.innerWidth
    nextTick(() => mytablepage.value?.doLayout?.())
}

onMounted(() => {
    updateViewportWidth()
    window.addEventListener('resize', updateViewportWidth)
    const tp = props.tableParams;
    if (tp.pageList?.length) pageList.value = tp.pageList;
    if (tp.initialPageSize > 0) pageSize.value = tp.initialPageSize;
    const startPage = tp.initialPageIndex > 0 ? tp.initialPageIndex : 1;
    pageIndex.value = startPage;
    if (isStaticTable.value) {
        applyStaticRows();
    } else {
        fetchList(startPage);
    }
    if (props.tableHeight > 0) {
        tableBodyHeight.value = props.tableHeight;
        return;
    }
    nextTick(() => {
        updateTableBodyHeight();
        tableResizeObserver = new ResizeObserver(() => updateTableBodyHeight());
        if (tablePageRoot.value) {
            tableResizeObserver.observe(tablePageRoot.value);
        }
    });
});

onUnmounted(() => {
    window.removeEventListener('resize', updateViewportWidth)
    tableResizeObserver?.disconnect();
    tableResizeObserver = null;
});

// 供导出等场景获取当前表格数据（历史页面约定的方法名）
const getTableDataByFa = () => {
    return tableData.value || [];
};

defineExpose({
    reloadTable,
    getTableData,
    SelectRow,
    getTableDataByFa,
    pageIndex,
    pageSize,
    total,
});
</script>

<style lang="less" scoped>
@import url('../../../styles/element.less');

@prefix-cls: ~'@{namespace}-tablepage';

/* 与 HandoverRun .hrb-inner-table 一致，使用全局 --app-list-table-* 变量 */
.@{prefix-cls} {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;
  color: var(--app-list-table-text-color, #333333);
  --tablepage-font-size: calc(13 * 100vw / var(--design-w));
  --tablepage-tool-btn-font-size: var(--tablepage-font-size);
  --tablepage-tool-btn-pad-x: calc(8 * 100vw / var(--design-w));
  --tablepage-tool-btn-gap: calc(8 * 100vw / var(--design-w));
  --tablepage-switch-core-h: max(20px, calc(22 * 100vh / var(--design-h)));
  --tablepage-switch-core-w: max(36px, calc(40 * 100vw / var(--design-w)));
  --tablepage-switch-core-w-inline: max(56px, calc(68 * 100vw / var(--design-w)));
  --tablepage-switch-action: max(16px, calc(18 * 100vh / var(--design-h)));
  --tablepage-switch-font: max(12px, calc(12 * 100vw / var(--design-w)));

  &__table {
    .app-list-table();

    :deep(.el-table__header-wrapper .el-table__cell),
    :deep(.el-table__body .el-table__cell) {
      font-size: var(--tablepage-font-size);
    }

    :deep(.el-table__body .el-table__cell > .cell.el-tooltip) {
      width: 100% !important;
      max-width: 100%;
      box-sizing: border-box;
    }

    :deep(.el-table__body .el-table__cell.is-left > .cell) {
      text-align: left;
    }

    :deep(.el-table__body .el-table__cell.is-center > .cell) {
      text-align: center;
    }

    :deep(.el-table__body .el-table__cell.is-right > .cell) {
      text-align: right;
    }

    :deep(.@{prefix-cls}__cell-switch.el-switch) {
      height: var(--tablepage-switch-core-h);
      line-height: var(--tablepage-switch-core-h);
      vertical-align: middle;
    }

    :deep(.@{prefix-cls}__cell-switch .el-switch__core) {
      min-width: var(--tablepage-switch-core-w);
      width: var(--tablepage-switch-core-w);
      height: var(--tablepage-switch-core-h);
      border-radius: calc(var(--tablepage-switch-core-h) / 2);
    }

    :deep(.@{prefix-cls}__cell-switch--inline .el-switch__core) {
      min-width: var(--tablepage-switch-core-w-inline);
      width: auto;
    }

    :deep(.@{prefix-cls}__cell-switch .el-switch__action) {
      width: var(--tablepage-switch-action);
      height: var(--tablepage-switch-action);
    }

    :deep(.@{prefix-cls}__cell-switch.is-checked .el-switch__action) {
      left: calc(100% - var(--tablepage-switch-action) - 2px);
    }

    :deep(.@{prefix-cls}__cell-switch .el-switch__inner) {
      height: var(--tablepage-switch-action);
      overflow: visible;
      font-size: var(--tablepage-switch-font);
    }

    :deep(.@{prefix-cls}__cell-switch--inline .el-switch__inner) {
      width: 100%;
      min-width: calc(var(--tablepage-switch-core-w-inline) - var(--tablepage-switch-action) - 4px);
    }

    :deep(.@{prefix-cls}__cell-switch .el-switch__inner .is-text) {
      overflow: visible;
      text-overflow: clip;
      white-space: nowrap;
      font-size: var(--tablepage-switch-font);
      line-height: 1.2;
    }

    :deep(.@{prefix-cls}__cell-switch--inline .el-switch__inner .is-text) {
      padding: 0 calc(2 * 100vw / var(--design-w));
    }

    :deep(.@{prefix-cls}__cell-switch.is-checked .el-switch__inner) {
      padding: 0 calc(var(--tablepage-switch-action) + 4px) 0 calc(4 * 100vw / var(--design-w));
    }

    :deep(.@{prefix-cls}__cell-switch:not(.is-checked) .el-switch__inner) {
      padding: 0 calc(4 * 100vw / var(--design-w)) 0 calc(var(--tablepage-switch-action) + 4px);
    }
  }

  &__tool-col .cell {
    white-space: nowrap;
  }

  &__tool-cell {
    .el-table-tool-cell(var(--tablepage-tool-btn-gap));
  }

  &__tool-btn.el-button.is-text {
    .el-table-tool-button(
      var(--tablepage-tool-btn-font-size);
      calc(4 * 100vh / var(--design-h));
      var(--tablepage-tool-btn-pad-x)
    );
  }

  &__tool-btn--primary.el-button.is-text {
    .el-button-text-state(var(--el-color-primary));
  }

  &__tool-btn--success.el-button.is-text {
    .el-button-text-state(var(--el-color-success));
  }

  &__tool-btn--warning.el-button.is-text {
    .el-button-text-state(var(--el-color-warning));
  }

  &__tool-btn--info.el-button.is-text {
    .el-button-text-state(var(--el-color-info));
  }

  &__tool-btn--danger.el-button.is-text {
    .el-button-text-state(var(--el-color-danger));
  }

  &__tool-more {
    display: inline-flex;
    vertical-align: middle;
  }

  &__tool-more-trigger.el-button.is-text {
    .el-icon {
      margin-left: calc(2 * 100vw / var(--design-w));
      font-size: 0.85em;
    }
  }

  &__cell-tag.el-tag {
    .table-cell-tag-common();
  }

  &__cell-tag.el-tag--primary {
    color: var(--el-color-primary);
    background-color: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary-light-5);
  }

  &__cell-tag.el-tag--success {
    color: var(--el-color-success);
    background-color: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-5);
  }

  &__cell-tag.el-tag--warning {
    color: var(--el-color-warning);
    background-color: var(--el-color-warning-light-9);
    border-color: var(--el-color-warning-light-5);
  }

  &__cell-tag.el-tag--danger {
    color: var(--el-color-danger);
    background-color: var(--el-color-danger-light-9);
    border-color: var(--el-color-danger-light-5);
  }

  &__cell-tag.el-tag--info {
    color: var(--el-color-info);
    background-color: var(--el-color-info-light-9);
    border-color: var(--el-color-info-light-5);
  }

  &__pagination {
    flex-shrink: 0;
    display: flex;
    justify-content: flex-end;
    margin-top: calc(12 * 100vh / var(--design-h));
    padding-top: calc(8 * 100vh / var(--design-h));

    :deep(.el-pagination) {
      font-size: var(--tablepage-font-size);
    }

    :deep(.el-pagination__total),
    :deep(.el-pagination__jump),
    :deep(.el-select__selected-item) {
      font-size: var(--tablepage-font-size);
      color: var(--app-list-table-text-color, #333333);
    }
  }
}
</style>

<style lang="less">
/* 下拉挂到 body，需全局 popper 类名 */
.v-tablepage-tool-dropdown-popper {
  .el-dropdown-menu {
    --el-dropdown-menuItem-padding: calc(3 * 100vh / var(--design-h)) calc(8 * 100vw / var(--design-w));
    padding: 2px 0;
    min-width: max(72px, calc(80 * 100vw / var(--design-w)));
  }

  .el-dropdown-menu__item {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-height: unset;
    height: auto;
    padding: var(--el-dropdown-menuItem-padding);
    font-size: calc(13 * 100vw / var(--design-w));
    line-height: 1.3;
    color: var(--app-list-table-text-color, #333333);

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      background-color: var(--el-fill-color-light);
      color: var(--app-list-table-text-color, #333333);
    }
  }

  .v-tablepage__tool-dropdown-item-inner {
    display: inline-flex;
    align-items: center;
    gap: calc(4 * 100vw / var(--design-w));
    font-size: inherit;
    line-height: inherit;
  }

  .el-dropdown-menu__item.v-tablepage__tool-dropdown-item--primary {
    color: var(--el-color-primary);

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      color: var(--el-color-primary);
      background-color: var(--el-color-primary-light-9);
    }
  }

  .el-dropdown-menu__item.v-tablepage__tool-dropdown-item--success {
    color: var(--el-color-success);

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      color: var(--el-color-success);
      background-color: var(--el-color-success-light-9);
    }
  }

  .el-dropdown-menu__item.v-tablepage__tool-dropdown-item--warning {
    color: var(--el-color-warning);

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      color: var(--el-color-warning);
      background-color: var(--el-color-warning-light-9);
    }
  }

  .el-dropdown-menu__item.v-tablepage__tool-dropdown-item--info {
    color: var(--el-color-info);

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      color: var(--el-color-info);
      background-color: var(--el-color-info-light-9);
    }
  }

  .el-dropdown-menu__item.v-tablepage__tool-dropdown-item--danger {
    color: var(--el-color-danger);

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      color: var(--el-color-danger);
      background-color: var(--el-color-danger-light-9);
    }
  }
}
</style>
