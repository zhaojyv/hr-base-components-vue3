/*
 * @Description  : BaseTable 列表取数与分页状态（请求防乱序、可选防抖、分页参数 / 响应路径支持全局配置）
 */

import { onBeforeUnmount, ref, watch } from 'vue'
import debounce from '../../utils/debounce'
import { resolveTableConfig } from '../../config'

/** 列表接口：入参为合并后的分页参数，返回接口原始响应 */
export type TableApi = (params: Record<string, unknown>) => Promise<unknown>
/** 带取消能力的列表请求（防抖开启时使用） */
type ListRequest = (obj?: Record<string, unknown>) => void
type DebouncedListRequest = ListRequest & { cancel: () => void }

/** useTableData 读取的组件 props 子集 */
export interface TableDataProps {
	api?: TableApi
	params: Record<string, unknown>
	data: unknown[]
	pageSize: number
	debounceWait: number
	dataPath?: string
	totalPath?: string
	pageNoKey?: string
	pageSizeKey?: string
	formatterData?: ((list: unknown[]) => unknown[]) | null
	modelValue?: unknown[]
}

/** 按路径取嵌套值；路径为空返回原对象，取不到返回 [] */
function getNestedValue(obj: unknown, path: string): unknown {
	if (!path) return obj
	const value = path.split('.').reduce<unknown>((current, key) => {
		const target = current as Record<string, unknown> | null | undefined
		return target && target[key] !== undefined ? target[key] : undefined
	}, obj)
	return value !== undefined ? value : []
}

/**
 * 列表取数与分页状态：封装分页参数注入、请求序号防乱序、防抖 loading 与静态 / v-model 数据同步
 * @param props 组件 props（只读读取，保持响应式）
 * @param emitList 列表变化回写（update:modelValue）
 * @param emitTotal 总数变化回写（totalChange）
 */
export function useTableData(
	props: TableDataProps,
	emitList: (list: unknown[]) => void,
	emitTotal: (total: number) => void
) {
	const total = ref(0)
	const list = ref<unknown[]>([])
	const page = ref(1)
	const rows = ref(props.pageSize)
	const loading = ref(false)
	/** 列表请求序号：快速翻页/重复查询时丢弃过期响应，避免旧结果覆盖最新数据 */
	let listSeq = 0
	/** 防抖包装后的取数函数：debounceWait > 0 时惰性创建 */
	let debouncedGetList: DebouncedListRequest | null = null
	/** 防抖窗口内是否有挂起调用：取消时用于复位 loading，避免加载态卡死 */
	let hasPendingDebounce = false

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

	// data 仍是静态数据源：未传 api 时深度监听并立即同步
	// 传了 api 时列表由接口结果维护，父级 data 不得覆盖（否则请求结果会被顶层 data 冲掉）
	watch(
		() => props.data,
		(newVal) => {
			if (props.api) return
			list.value = newVal
			emitList(list.value)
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
		const tableConfig = resolveTableConfig({
			dataPath: props.dataPath,
			totalPath: props.totalPath,
			pageNoKey: props.pageNoKey,
			pageSizeKey: props.pageSizeKey
		})
		try {
			request = api({
				...props.params,
				[tableConfig.pageNoKey]: page.value,
				[tableConfig.pageSizeKey]: rows.value,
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
				const rawList = getNestedValue(result, tableConfig.dataPath)
				const sourceList = Array.isArray(rawList) ? rawList : []
				list.value =
					typeof props.formatterData === 'function' ? props.formatterData(sourceList) || [] : sourceList
				emitList(list.value)
				const totalValue = getNestedValue(result, tableConfig.totalPath)
				total.value = typeof totalValue === 'number' ? totalValue : 0
				// 总条数对外抛出：页面角标、导出入口显隐等无需在取数回调里自行维护
				emitTotal(total.value)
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
		emitList(list.value)
		getList(obj)
	}

	return {
		total,
		list,
		page,
		rows,
		loading,
		getList,
		handleSizeChange,
		handleCurrentChange,
		refresh,
		search,
		reset
	}
}
