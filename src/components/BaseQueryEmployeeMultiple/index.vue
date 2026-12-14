<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-03-16 09:43:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 11:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseQueryEmployeeMultiple/index.vue
 * @Description  : 根据员工类型工号、姓名模糊查询在职员工（Vue3 script setup）
 *
-->
<template>
	<el-select
		v-model="currentData"
		:placeholder="placeholder"
		:filterable="true"
		remote
		:reserve-keyword="false"
		:disabled="disabled"
		style="width: 100%"
		:loading="loading"
		:remote-method="search"
		@change="searchChange"
		value-key="value"
		v-bind="$attrs"
		:multiple="true"
	>
		<el-option
			v-for="item in displayOptions"
			:key="item.value"
			:label="item.label"
			:value="item.value"
			:disabled="item.disabled"
		>
			{{ item.label }}
		</el-option>
	</el-select>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import debounce from '../../utils/debounce'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'

defineOptions({ name: 'BaseQueryEmployeeMultiple', inheritAttrs: false })

interface EmployeeOption {
	staffName: string
	staffCode: string
	label: string
	value: string
	disabled?: boolean
}

const props = defineProps({
	placeholder: {
		type: String,
		default: '请选择'
	},
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Array] as PropType<string | EmployeeOption[] | Array<{ staffCode: string; staffName: string }>>,
		default: undefined
	},
	disabled: {
		type: Boolean,
		default: false
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

const adapters = computed(() => resolveAdapters(props.adapter))

const emit = defineEmits<{
	change: [selected: Array<{ staffCode: string; staffName: string }>]
	'update:modelValue': [selected: Array<{ staffCode: string; staffName: string }>]
}>()

const loading = ref(false)
const options = ref<EmployeeOption[]>([])
const currentData = ref<string[]>([])
/**
 * 选项缓存：展示值（姓名-工号）→ 员工信息
 * 选中回传与 v-model 回显都从这里反查，不拆分展示值，员工姓名含 "-" 也不会错位
 */
const selectedMap = new Map<string, { staffCode: string; staffName: string }>()

/** 展示值 / 选项值统一为「姓名-工号」 */
function toOptionValue(item: { staffCode: string; staffName: string }): string {
	return `${item.staffName}-${item.staffCode}`
}

/**
 * 下拉渲染项：已选但不在当前搜索结果中的员工从选中缓存补回，
 * 保证清空关键字或换关键字后已选标签仍显示「姓名-工号」而不是裸展示值
 */
const displayOptions = computed<EmployeeOption[]>(() => {
	const selectedValues = currentData.value
	if (!selectedValues.length) return options.value
	const extras = selectedValues
		.filter((value) => !options.value.some((option) => option.value === value))
		.map((value) => {
			const staff = selectedMap.get(value)
			return staff ? { ...staff, label: value, value } : null
		})
		.filter((item): item is EmployeeOption => !!item)
	return extras.length ? [...extras, ...options.value] : options.value
})

// 初始化防抖函数，避免每次调用重新创建
const debouncedSearch = debounce((query: string) => handleSearch(query), 300)
/** 搜索请求序号：丢弃过期响应，避免慢请求覆盖最新结果 */
let searchSeq = 0

onBeforeUnmount(() => {
	// 组件卸载时清理未执行的防抖定时器，避免卸载后回调继续修改组件状态
	debouncedSearch.cancel()
})

// v-model 同步：回显同样走缓存反查，缓存未命中（父级传入历史数据）时按展示值补齐并写入缓存
watch(
	() => props.modelValue,
	(val) => {
		const list = Array.isArray(val) ? (val as Array<{ staffCode: string; staffName: string }>) : []
		if (list.length) {
			nextTick(() => {
				currentData.value = list.map((item) => {
					const staff = { staffCode: String(item.staffCode), staffName: String(item.staffName) }
					const text = toOptionValue(staff)
					if (!selectedMap.has(text)) selectedMap.set(text, staff)
					return text
				})
			})
		} else {
			currentData.value = []
			options.value = []
			selectedMap.clear()
		}
	},
	{ immediate: true, deep: true }
)

function search(query: string): void {
	debouncedSearch(query)
}

function handleSearch(query: string): void {
	if (!query.trim()) {
		// 清空关键字：作废在途请求并清空结果，避免慢响应回来时回填已清空的下拉
		searchSeq++
		loading.value = false
		options.value = []
		return
	}
	const seq = ++searchSeq
	loading.value = true
	const params = {
		keyword: query.trim()
	}
	const queryUser = getAdapter(adapters.value, 'queryUser', 'BaseQueryEmployeeMultiple')
	if (!queryUser) {
		loading.value = false
		options.value = []
		return
	}
	let request: Promise<unknown>
	try {
		request = queryUser(params)
	} catch (error) {
		// 适配器同步抛错（非 Promise 拒绝）：按查询失败分支复位，避免 loading 卡死
		console.error('[BaseQueryEmployeeMultiple] 查询失败', error)
		ElMessage.error((error as { message?: string })?.message || '查询失败')
		options.value = []
		loading.value = false
		return
	}
	request
		.then((response) => {
			if (seq !== searchSeq) return
			const list = ((response as { data?: EmployeeOption[] }).data || []) as EmployeeOption[]
			options.value = list.map((item) => {
				const text = toOptionValue(item)
				// 搜索结果写入缓存：后续选中回传直接反查员工信息
				selectedMap.set(text, { staffCode: item.staffCode, staffName: item.staffName })
				return {
					...item,
					label: text,
					value: text
				}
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

function searchChange(e: string[]): void {
	const selected = (e || [])
		.map((value) => selectedMap.get(value))
		.filter((item): item is { staffCode: string; staffName: string } => !!item)
	emit('change', selected)
	emit('update:modelValue', selected)
}
</script>
