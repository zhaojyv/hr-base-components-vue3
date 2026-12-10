<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2023-12-01 14:16:31
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:20:00
 * @FilePath     : /work-attendance-web/src/components/BaseTable/index.vue
 * @Description  : 自定义表格（Vue3 script setup 重构版，列渲染抽离为 ColumnRender.ts）
 *
-->
<template>
	<div class="BaseTable">
		<el-table
			ref="tableRef"
			v-loading="loading"
			:data="list"
			:row-key="rowKey"
			stripe
			height="100%"
			:border="true"
			:class="autoHeight ? '' : 'fullHeight'"
			v-bind="$attrs"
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
				v-for="(item, index) in columns"
				:key="index + 'table'"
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
	</div>
</template>

<script setup lang="ts">
import { ref, watch, useSlots, type PropType } from 'vue'
import type { TableInstance } from 'element-plus'
import ColumnRender from './ColumnRender'
import BaseEmpty from '../BaseEmpty/index.vue'
import type { TableColumnConfig } from '../../types/business'

defineOptions({ name: 'BaseTable', inheritAttrs: false })

/** 列表接口：入参为合并后的分页参数，返回接口原始响应 */
type TableApi = (params: Record<string, unknown>) => Promise<unknown>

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
}>()

const slots = useSlots()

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
/** 列表请求序号：快速翻页/重复查询时丢弃过期响应，避免旧结果覆盖最新数据 */
let listSeq = 0

/** 列表变化回写 v-model */
function emitList(): void {
	emit('update:modelValue', list.value)
}

// data 仍是主要数据源：深度监听并立即同步（父组件传入数据与内部 getList 回写均生效）
watch(
	() => props.data,
	(newVal) => {
		list.value = newVal
		emitList()
	},
	{ deep: true, immediate: true }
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
 * 查询列表：按 pageNoKey / pageSizeKey 注入分页参数后取数
 * @param obj 额外透传参数（合并优先级最高）
 */
function getList(obj?: Record<string, unknown>): void {
	const api = props.api
	if (!api) return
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
	list.value = []
	getList(obj)
}

/** 返回内部 el-table 实例，供页面调用 clearSort / clearSelection 等原生方法 */
function getTable(): TableInstance | null {
	return tableRef.value
}

// 对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用）
defineExpose({ refresh, getList, search, reset, getTable })
</script>

<style scoped lang="scss">
.fullHeight {
	flex: 1;
}
.BaseTable {
	display: flex;
	flex-direction: column;
	.pagination-container {
		display: flex;
		justify-content: center;
		margin-top: 10px;
	}
}
</style>
