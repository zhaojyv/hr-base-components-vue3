<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2023-12-01 14:16:31
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 10:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseTable/index.vue
 * @Description  : 自定义表格（Vue3 script setup 重构版，列渲染抽离为 ColumnRender.ts，
 *                 列显隐设置见 columnsSetting.ts 与 src/tableSetting.vue）
 *
-->
<template>
	<div class="BaseTable">
		<!-- 工具栏：自定义操作区 + 列设置入口；两者都没有时不渲染，保持原有布局 -->
		<div
			v-if="$slots.toolbar || showSettingEntry"
			class="toolbar"
		>
			<slot name="toolbar"></slot>
			<el-button
				v-if="showSettingEntry"
				type="primary"
				plain
				class="settingButton"
				@click="handleShowSetting"
			>
				设置显示列
			</el-button>
		</div>
		<el-table
			ref="tableRef"
			v-loading="loading"
			:data="list"
			:row-key="rowKey"
			:stripe="stripe"
			height="100%"
			:border="true"
			:class="tableClass"
			:highlight-current-row="highlightCurrent"
			v-bind="$attrs"
			@select="handleSelect"
			@select-all="handleSelectAll"
		>
			<!-- 多选列：通过 prop 控制显隐，模板直出保证 el-table 正确初始化选择机制 -->
			<el-table-column
				v-if="showSelection"
				type="selection"
				width="55"
				align="center"
				fixed="left"
			/>
			<!-- 列渲染统一交给 ColumnRender（多级表头 / 索引列 / render / formatter / 父组件具名插槽） -->
			<ColumnRender
				v-for="(item, index) in columnList"
				:key="item.prop || 'column-' + index"
				:column="item"
				:parent-slots="slots"
				:empty-text="emptyText"
				:show-overflow-tooltip="showOverflowTooltip"
				:page="page"
				:rows="rows"
			/>
			<template #empty>
				<BaseEmpty />
			</template>
		</el-table>
		<div
			class="pagination-container"
			v-if="api"
		>
			<el-pagination
				v-model:current-page="page"
				v-model:page-size="rows"
				:background="background"
				:layout="layout"
				:page-sizes="pageSizes"
				:total="total"
				@current-change="handleCurrentChange"
				@size-change="handleSizeChange"
			/>
		</div>
		<TableSetting
			ref="settingRef"
			:storage-key="columnStorageKey"
			:setting="settingGroups"
			@confirm="handleSettingConfirm"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useSlots, watch, type PropType } from 'vue'
import type { TableInstance } from 'element-plus'
import { useRoute } from 'vue-router'
import ColumnRender from './ColumnRender'
import TableSetting from './src/tableSetting.vue'
import BaseEmpty from '../BaseEmpty/index.vue'
import debounce from '../../utils/debounce'
import { deepClone } from '../../utils'
import { buildColumnStorageKey, buildSettingGroups, resolveColumns, type TableSettingPreset } from './columnsSetting'
import type { TableColumnConfig } from '../../types/business'

defineOptions({ name: 'BaseTable', inheritAttrs: false })

/** 列表接口：入参为合并后的分页参数，返回接口原始响应 */
type TableApi = (params: Record<string, unknown>) => Promise<unknown>
/** 带取消能力的列表请求（防抖开启时使用） */
type ListRequest = (obj?: Record<string, unknown>) => void
type DebouncedListRequest = ListRequest & { cancel: () => void }

/** 列设置抽屉对外方法（通过 ref 调用） */
interface TableSettingInstance {
	open: (columns: TableColumnConfig[]) => void
}

const props = defineProps({
	showOverflowTooltip: {
		type: Boolean,
		default: true
	},
	columns: {
		type: Array as PropType<TableColumnConfig[]>,
		default: () => []
	},
	data: {
		type: Array as PropType<unknown[]>,
		default: () => []
	},
	params: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 列表接口（仅支持函数；未传入时只展示 data，不出现分页） */
	api: {
		type: Function as PropType<TableApi>,
		default: undefined
	},
	/** 请求防抖毫秒数：0 表示关闭（调用即请求，保持原行为） */
	debounceWait: {
		type: Number,
		default: 0
	},
	autoHeight: {
		type: Boolean,
		default: false
	},
	emptyText: {
		type: String,
		default: '-'
	},
	pageNoKey: {
		type: String,
		default: 'pageNum'
	},
	pageSizeKey: {
		type: String,
		default: 'pageSize'
	},
	dataPath: {
		type: String,
		default: 'resultData'
	},
	totalPath: {
		type: String,
		default: 'total'
	},
	/** 初始每页条数，重置/刷新时回归此值 */
	pageSize: {
		type: Number,
		default: 20
	},
	/** 每页条数可选项 */
	pageSizes: {
		type: Array as PropType<number[]>,
		default: () => [10, 20, 30, 50, 100]
	},
	/** 是否展示多选列 */
	showSelection: {
		type: Boolean,
		default: false
	},
	/** 选择模式：single 时只保留最后一次勾选的行，并隐藏表头全选框 */
	selectionMode: {
		type: String as PropType<'multiple' | 'single'>,
		default: 'multiple'
	},
	/** 斑马纹（保持原有默认行为） */
	stripe: {
		type: Boolean,
		default: true
	},
	/** 行悬停高亮：关闭后覆盖 el-table 默认 hover 背景 */
	rowHover: {
		type: Boolean,
		default: true
	},
	/** 点击行高亮（el-table highlight-current-row）；默认关闭以保持库内既有视觉 */
	highlightCurrent: {
		type: Boolean,
		default: false
	},
	/** 是否展示列设置入口（需同时提供 setting 预设，否则无预设可切换） */
	showColumnsSetting: {
		type: Boolean,
		default: false
	},
	/** 列显隐预设：simple 最简（同时锁定为不可取消），default 默认显示 */
	setting: {
		type: Object as PropType<TableSettingPreset>,
		default: () => ({})
	},
	/** 列设置缓存键（兼容外部传入）：传值时直接作为 localStorage 键；未传时按原宿主规则生成 userCode_routePath[_setting.id] */
	storageKey: {
		type: String,
		default: ''
	},
	/** 行数据主键字段：接口行无 id 时可传空串关闭 row-key（按对象引用识别行） */
	rowKey: {
		type: String,
		default: 'id'
	},
	/** v-model 绑定值（列表变化时通过 update:modelValue 回写；data 仍是主要数据源） */
	modelValue: {
		type: Array as PropType<unknown[]>,
		default: undefined
	}
})

const emit = defineEmits<{
	'update:modelValue': [list: unknown[]]
	totalChange: [total: number]
	select: [selection: unknown[], row: Record<string, unknown>]
	'select-all': [selection: unknown[]]
}>()

const slots = useSlots()
const route = useRoute()

/** 分页布局（与原组件保持一致） */
const layout = 'total, sizes, prev, pager, next, jumper'
/** 分页背景色（与原组件保持一致） */
const background = false

const total = ref(0)
const list = ref<unknown[]>([])
const page = ref(1)
const rows = ref(props.pageSize)
const loading = ref(false)
const tableRef = ref<TableInstance | null>(null)
const settingRef = ref<TableSettingInstance | null>(null)
/** 实际参与渲染的列配置（列设置开启时为带 hidden / disabled 标记的副本） */
const columnList = ref<TableColumnConfig[]>([])
/** 列表请求序号：快速翻页/重复查询时丢弃过期响应，避免旧结果覆盖最新数据 */
let listSeq = 0
/** 防抖包装后的取数函数：debounceWait > 0 时惰性创建 */
let debouncedGetList: DebouncedListRequest | null = null
/** 防抖窗口内是否有挂起调用：取消时用于复位 loading，避免加载态卡死 */
let hasPendingDebounce = false

/** 列设置缓存键：外部传入 storageKey 直接使用；未传时沿用原宿主规则 userCode_routePath[_setting.id] */
const columnStorageKey = computed(() => {
	if (props.storageKey) return props.storageKey
	const settingId = props.setting?.id ? String(props.setting.id) : ''
	return buildColumnStorageKey(route?.path || '', settingId)
})

/** 列设置入口显隐：无预设时按钮没有可选项，直接隐藏 */
const showSettingEntry = computed(
	() => props.showColumnsSetting && !!(props.setting?.simple?.length || props.setting?.default?.length)
)

/** 设置抽屉的预设分组（simple / default / all） */
const settingGroups = computed(() => buildSettingGroups(props.columns, props.setting))

/** el-table 根类名：撑满高度 / 单选隐藏表头全选 / 关闭行 hover */
const tableClass = computed(() => [
	props.autoHeight ? '' : 'fullHeight',
	props.selectionMode === 'single' ? 'is-single-selection' : '',
	props.rowHover ? '' : 'no-row-hover'
])

// 列配置 / 预设 / 缓存键变化时重算渲染列，保证外部更新 columns 后表格随之刷新
watch(
	() => [props.columns, props.setting, props.showColumnsSetting, columnStorageKey.value],
	() => {
		columnList.value = resolveColumns(
			props.columns,
			props.setting,
			props.showColumnsSetting,
			columnStorageKey.value
		)
	},
	{ deep: true, immediate: true }
)

// 防抖时长变化后重建包装函数，避免沿用旧延时
watch(
	() => props.debounceWait,
	() => {
		debouncedGetList?.cancel()
		debouncedGetList = null
		// 被取消的防抖调用不会再进入取数流程，这里复位加载态
		if (hasPendingDebounce) {
			hasPendingDebounce = false
			loading.value = false
		}
	}
)

// 卸载时取消未触发的防抖请求，并使在途请求失效（避免回调继续修改已销毁组件的状态与 emit）
onBeforeUnmount(() => {
	debouncedGetList?.cancel()
	debouncedGetList = null
	hasPendingDebounce = false
	listSeq++
})

/** 列表变化回写 v-model */
function emitList(): void {
	emit('update:modelValue', list.value)
}

// data 仍是静态数据源：未传 api 时深度监听并立即同步
// 传了 api 时列表由接口结果维护，父级 data 不得覆盖（否则请求结果会被顶层 data 冲掉）
watch(
	() => props.data,
	(newVal) => {
		if (props.api) return
		list.value = newVal
		emitList()
	},
	{ deep: true, immediate: true }
)

// 初始每页条数变化时同步运行时条数：刷新/重置仍会回归最新的 pageSize
watch(
	() => props.pageSize,
	(val) => {
		rows.value = val
	}
)

// v-model 绑定页面的初始/外部列表同步（不回写，避免循环）
watch(
	() => props.modelValue,
	(newVal) => {
		if (Array.isArray(newVal)) list.value = newVal
	},
	{ deep: true, immediate: true }
)

/** 按路径取嵌套值；路径为空返回原对象，取不到返回 []（与原实现一致） */
function getNestedValue(obj: unknown, path: string): unknown {
	if (!path) return obj
	const value = path.split('.').reduce<unknown>((current, key) => {
		const target = current as Record<string, unknown> | null | undefined
		return target && target[key] !== undefined ? target[key] : undefined
	}, obj)
	return value !== undefined ? value : []
}

/**
 * 实际取数：按 pageNoKey / pageSizeKey 注入分页参数后请求
 * @param obj 额外透传参数（合并优先级最高）
 */
function fetchList(obj?: Record<string, unknown>): void {
	const api = props.api
	if (!api) {
		// 防抖窗口内 api 被移除：必须复位等待态，避免 loading 永久常驻
		hasPendingDebounce = false
		loading.value = false
		return
	}
	hasPendingDebounce = false
	const seq = ++listSeq
	loading.value = true
	let request: Promise<unknown>
	try {
		request = api({
			...props.params,
			[props.pageNoKey]: page.value,
			[props.pageSizeKey]: rows.value,
			...obj
		})
	} catch (error) {
		// 接口同步抛错（如参数校验不通过）：复位加载态，不进入 Promise 链
		console.error('[BaseTable] 列表查询失败', error)
		if (seq === listSeq) loading.value = false
		return
	}
	request
		.then((result) => {
			// 序号不一致说明已有更新的查询发出，丢弃本次过期结果
			if (seq !== listSeq) return
			const dataList = getNestedValue(result, props.dataPath)
			list.value = Array.isArray(dataList) ? dataList : []
			emitList()
			const totalValue = getNestedValue(result, props.totalPath)
			total.value = typeof totalValue === 'number' ? totalValue : 0
			// 总条数对外抛出：页面角标、导出入口显隐等无需在取数回调里自行维护
			emit('totalChange', total.value)
		})
		.catch((error) => {
			// 页面可能主动 reject（校验拦截/业务失败并已自行提示），这里兜底消费，避免 unhandled rejection
			console.error('[BaseTable] 列表查询失败', error)
		})
		.finally(() => {
			if (seq === listSeq) loading.value = false
		})
}

/**
 * 查询列表：debounceWait > 0 时经防抖包装，连续翻页 / 重复查询只发最后一次
 * @param obj 额外透传参数（合并优先级最高）
 */
function getList(obj?: Record<string, unknown>): void {
	if (!props.api) return
	if (props.debounceWait > 0) {
		if (!debouncedGetList) debouncedGetList = debounce(fetchList, props.debounceWait)
		// 防抖窗口内先给出加载反馈，实际请求仍由防抖收敛为最后一次调用
		hasPendingDebounce = true
		loading.value = true
		debouncedGetList(obj)
		return
	}
	fetchList(obj)
}

/** 每页条数变化：回到第一页重新取数 */
function handleSizeChange(val: number): void {
	page.value = 1
	rows.value = val
	getList()
}

/** 当前页变化：按新页码重新取数 */
function handleCurrentChange(val: number): void {
	page.value = val
	getList()
}

/** 刷新：重置页码与每页条数（回归 pageSize 初始值）后取数 */
function refresh(): void {
	page.value = 1
	rows.value = props.pageSize
	getList()
}

/** 查询：回到第一页取数 */
function search(): void {
	page.value = 1
	getList()
}

/**
 * 重置：清空列表并回到第一页取数
 * @param obj 额外透传参数（合并优先级最高）
 */
function reset(obj?: Record<string, unknown>): void {
	page.value = 1
	rows.value = props.pageSize
	// 静态表格（无 api）恢复 props.data，避免清空后没有回填来源
	list.value = props.api ? [] : props.data
	// 清空/恢复后立即回写 v-model：父级列表与内部展示保持一致
	emitList()
	getList(obj)
}

/** 返回内部 el-table 实例，供页面调用 clearSort / clearSelection 等原生方法 */
function getTable(): TableInstance | null {
	return tableRef.value
}

/** 表格滚回顶部：兼容 Element Plus 内部滚动容器结构 */
function scrollToTop(): void {
	const root = tableRef.value?.$el as HTMLElement | undefined
	const wrap =
		root?.querySelector<HTMLElement>('.el-scrollbar__wrap') ||
		root?.querySelector<HTMLElement>('.el-table__body-wrapper')
	if (wrap) wrap.scrollTop = 0
}

/**
 * 勾选行：单选模式下只取消其它行，仅保留当前行
 * 不用 clearSelection()（会先清空全部，父级收到一次空 selection 的中间态）；
 * toggleRowSelection 默认不派发 select 事件，不会递归触发本方法
 */
function handleSelect(selection: unknown[], row: Record<string, unknown>): void {
	if (props.selectionMode === 'single' && selection.length > 0) {
		selection.filter((item) => item !== row).forEach((item) => tableRef.value?.toggleRowSelection(item, false))
		emit('select', [row], row)
		return
	}
	emit('select', selection, row)
}

/** 全选：原样转发 el-table 事件（单选模式下表头全选框不可见，不会触发） */
function handleSelectAll(selection: unknown[]): void {
	emit('select-all', selection)
}

/** 打开列设置抽屉：传入副本，避免抽屉内勾选直接改动当前列配置 */
function handleShowSetting(): void {
	settingRef.value?.open(deepClone(columnList.value))
}

/** 列设置确认：沿用抽屉返回的新列配置 */
function handleSettingConfirm(columns: TableColumnConfig[]): void {
	columnList.value = columns
}

// 对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用）
defineExpose({ refresh, getList, search, reset, getTable, scrollToTop })
</script>

<style scoped lang="scss">
.fullHeight {
	flex: 1;
}
.BaseTable {
	display: flex;
	flex-direction: column;
	.toolbar {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
		.settingButton {
			margin-left: auto;
		}
	}
	.pagination-container {
		display: flex;
		justify-content: center;
		margin-top: 10px;
	}
	/* 关闭行 hover：同时覆盖 CSS :hover 与 el-table 的 hover-row 类，斑马纹行保持原底色 */
	:deep(.el-table.no-row-hover .el-table__body tr:hover > td.el-table__cell),
	:deep(.el-table.no-row-hover .el-table__body tr.hover-row > td.el-table__cell) {
		background-color: var(--el-bg-color) !important;
	}
	:deep(.el-table.no-row-hover .el-table__body tr.el-table__row--striped:hover > td.el-table__cell),
	:deep(.el-table.no-row-hover .el-table__body tr.hover-row.el-table__row--striped > td.el-table__cell) {
		background-color: var(--el-fill-color-lighter) !important;
	}
	/* 单选模式隐藏表头全选框：保留单元格占位，避免表头错位 */
	:deep(.el-table.is-single-selection .el-table__header-wrapper .el-table-column--selection .cell) {
		visibility: hidden;
	}
	/* 必填列表头红色星号（由 ColumnRender 渲染，需穿透 scoped） */
	:deep(.base-table-required) {
		display: inline-flex;
		align-items: center;
		.base-table-required__star {
			margin-right: 2px;
			color: var(--el-color-danger);
		}
	}
}
</style>
