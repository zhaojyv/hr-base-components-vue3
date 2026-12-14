<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-03-16 09:43:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 12:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseFuzzyMatchOperateType/index.vue
 * @Description  : 根据员工类型工号、姓名模糊查询在职员工（Vue3 script setup）
 *
-->
<template>
	<el-select
		v-model="currentData"
		:placeholder="placeholder"
		clearable
		:filterable="true"
		remote
		:reserve-keyword="false"
		:multiple="multiple"
		:disabled="disabled"
		style="width: 100%"
		:loading="loading"
		:remote-method="search"
		@change="searchChange"
		:value-key="valueName"
		v-bind="$attrs"
	>
		<el-option
			v-for="item in displayOptions"
			:key="String(item[valueName])"
			:label="item.name"
			:value="item[valueName]"
			:disabled="item.disabled"
		>
			{{ item.name }}
		</el-option>
	</el-select>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import debounce from '../../utils/debounce'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'

defineOptions({ name: 'BaseFuzzyMatchOperateType', inheritAttrs: false })

interface EmployeeRow {
	name: string
	disabled?: boolean
}

const props = defineProps({
	type: {
		type: Number,
		default: 1 // 1 操作工 2 职能
	},
	placeholder: {
		type: String,
		default: '请选择'
	},
	params: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Number, Array] as PropType<string | number | unknown[]>,
		default: undefined
	},
	disabled: {
		type: Boolean,
		default: false
	},
	/** 是否多选 */
	multiple: {
		type: Boolean,
		default: false
	},
	/** 选项值字段名（默认工号） */
	valueName: {
		type: String,
		default: 'psncode'
	},
	/** 选项文本字段名（默认姓名） */
	labelName: {
		type: String,
		default: 'psnname'
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

const adapters = computed(() => resolveAdapters(props.adapter))

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	change: [value: unknown]
}>()

const loading = ref(false)
const options = ref<Array<EmployeeRow & Record<string, unknown>>>([])
const currentData = ref<string | number | unknown[]>('')
/** 已选行缓存：搜索结果替换 options 后，已选值仍能显示「工号-姓名」而非裸工号 */
const selectedCache = ref<Array<EmployeeRow & Record<string, unknown>>>([])

/** 下拉渲染项：已选但不在当前结果中的行从缓存补回（清空关键字后标签与 change 对象不丢） */
const displayOptions = computed(() => {
	const values: unknown[] = props.multiple
		? Array.isArray(currentData.value)
			? currentData.value
			: []
		: currentData.value === '' || currentData.value === undefined || currentData.value === null
			? []
			: [currentData.value]
	if (!values.length) return options.value
	const extras = selectedCache.value.filter(
		(item) =>
			values.includes(item[props.valueName]) &&
			!options.value.some((option) => option[props.valueName] === item[props.valueName])
	)
	return extras.length ? [...extras, ...options.value] : options.value
})

// 初始化防抖函数，避免每次调用重新创建
const debouncedSearch = debounce((query: string) => handleSearch(query), 300)
/** 搜索请求序号：丢弃过期响应，避免慢请求覆盖最新结果 */
let searchSeq = 0

onBeforeUnmount(() => {
	// 组件卸载时清理未执行的防抖定时器
	debouncedSearch.cancel()
})

// v-model 同步：外部清空时同步清空已选缓存，避免下次搜索把旧选项补回下拉
watch(
	() => props.modelValue,
	(val) => {
		currentData.value = val as string | number | unknown[]
		const isEmpty = props.multiple
			? !Array.isArray(val) || val.length === 0
			: val === '' || val === undefined || val === null
		if (isEmpty) selectedCache.value = []
	},
	{ immediate: true, deep: true }
)

function search(query: string): void {
	debouncedSearch(query)
}

/**
 * 选项文案：工号-姓名，缺值字段跳过，避免出现「undefined-undefined」
 * @param item 接口返回的员工行
 */
function buildOptionName(item: Record<string, unknown>): string {
	return [item[props.valueName], item[props.labelName]]
		.filter((value) => value !== undefined && value !== null && value !== '')
		.join('-')
}

function handleSearch(query: string): void {
	const keyword = query.trim()
	// 关键字清空：复位结果与加载态（递增序号丢弃在途响应），避免下拉残留上次查询
	if (!keyword) {
		searchSeq++
		options.value = []
		loading.value = false
		return
	}
	const seq = ++searchSeq
	loading.value = true
	const params = {
		...props.params,
		keyword,
		operateType: props.type
	}
	const fuzzyMatchOperateType = getAdapter(adapters.value, 'fuzzyMatchOperateType', 'BaseFuzzyMatchOperateType')
	if (!fuzzyMatchOperateType) {
		loading.value = false
		options.value = []
		return
	}
	let request: Promise<unknown>
	try {
		request = fuzzyMatchOperateType(params)
	} catch (error) {
		// 适配器同步抛错（非 Promise 拒绝）：按查询失败分支复位，避免 loading 卡死
		console.error('[BaseFuzzyMatchOperateType] 查询失败', error)
		ElMessage.error((error as { message?: string })?.message || '查询失败')
		options.value = []
		loading.value = false
		return
	}
	request
		.then((response) => {
			if (seq !== searchSeq) return
			const list = ((response as { data?: { employeeWorkListRes?: Array<Record<string, unknown>> } }).data
				?.employeeWorkListRes || []) as Array<Record<string, unknown>>
			options.value = list.map((item) => {
				return {
					...item,
					name: buildOptionName(item)
				} as EmployeeRow & Record<string, unknown>
			})
		})
		.catch((err: { message?: string }) => {
			if (seq !== searchSeq) return
			ElMessage.error(err.message || '查询失败')
			options.value = []
		})
		.finally(() => {
			if (seq === searchSeq) loading.value = false
		})
}

function searchChange(e: string | Array<string | number>): void {
	// 命中范围：本次结果 + 历史已选缓存（换关键字后历史项不在结果里也能回传完整行）
	const known = [...options.value, ...selectedCache.value]
	if (props.multiple) {
		const selected = (e as unknown[])
			.map((value) => known.find((element) => element[props.valueName] === value))
			.filter((item): item is EmployeeRow & Record<string, unknown> => !!item)
		selectedCache.value = selected
		emit('update:modelValue', e)
		emit('change', selected)
	} else {
		const selected = known.find((element) => element[props.valueName] === e)
		selectedCache.value = selected ? [selected] : []
		emit('update:modelValue', e)
		emit('change', selected)
	}
}
</script>
