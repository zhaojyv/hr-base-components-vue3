<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2023-08-18 12:57:17
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 12:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseSearch/index.vue
 * @Description  : 远程搜索下拉组件（Vue3 script setup）
 *
-->
<template>
	<el-select
		:model-value="currentValue"
		:placeholder="placeholder"
		clearable
		:filterable="true"
		remote
		reserve-keyword
		:multiple="multiple"
		:value-key="valueName"
		:disabled="disabled"
		style="width: 100%"
		:loading="loading"
		:remote-method="search"
		@change="searchChange"
		v-bind="$attrs"
	>
		<el-option
			v-for="item in displayOptions"
			:key="optionKey(item)"
			:label="optionLabel(item)"
			:value="multiple ? item : optionValue(item)"
			:disabled="item.disabled"
		/>
	</el-select>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import debounce from '../../utils/debounce'

defineOptions({ name: 'BaseSearch', inheritAttrs: false })

type SearchOption = Record<string, unknown> & { disabled?: boolean }
type SelectValue = string | number | Array<Record<string, unknown>> | null | undefined

const props = defineProps({
	searchKey: {
		type: String,
		default: ''
	},
	keyName: {
		type: String,
		default: ''
	},
	placeholder: {
		type: String,
		default: '请选择'
	},
	params: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	api: {
		type: Function as PropType<(params: Record<string, unknown>) => Promise<unknown>>,
		required: true
	},
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Number, Array, null, undefined] as PropType<SelectValue>,
		default: undefined
	},
	/** 选项值字段名 */
	valueName: {
		type: String,
		default: 'value'
	},
	/** 选项文本字段名 */
	labelName: {
		type: String,
		default: 'label'
	},
	/** 是否多选 */
	multiple: {
		type: Boolean,
		default: false
	},
	/** 是否禁用 */
	disabled: {
		type: Boolean,
		default: false
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	change: [value: unknown]
}>()

const loading = ref(false)
const options = ref<SearchOption[]>([])
/**
 * 多选已选项缓存：远程结果替换 options 后，
 * 仍处于选中状态但不在新结果中的选项从这里补回，保证标签回显与回传对象不丢失
 */
const selectedOptions = ref<SearchOption[]>([])

// v-model 取值
const currentValue = computed<SelectValue>(() => (props.modelValue ?? '') as SelectValue)

// 多选时同步已选缓存：父级直接赋值 / 清空 v-model 后，下一次搜索不会把旧选项补回
watch(
	() => props.modelValue,
	(val) => {
		if (!props.multiple) return
		selectedOptions.value = Array.isArray(val) ? (val as SearchOption[]) : []
	}
)

// 初始化防抖函数，避免每次调用重新创建
const debouncedSearch = debounce((query: string) => handleSearch(query), 500)
/** 搜索请求序号：丢弃过期响应，避免慢请求覆盖最新结果 */
let searchSeq = 0

onBeforeUnmount(() => {
	// 组件卸载时清理未执行的防抖定时器
	debouncedSearch.cancel()
})

function search(query: string): void {
	debouncedSearch(query)
}

/** 远程搜索结果字段收敛为 el-option 可接受的类型（字段名可由 valueName/labelName 属性覆盖） */
function optionKey(item: SearchOption): string {
	return String(item[props.valueName])
}
function optionLabel(item: SearchOption): string {
	return String(item[props.labelName])
}
function optionValue(item: SearchOption): string | number | boolean | Record<string, unknown> {
	return item[props.valueName] as string | number | boolean | Record<string, unknown>
}

/** 按值查选项：优先本次远程结果，其次多选已选缓存（用于回显兜底） */
function findOption(value: unknown): SearchOption | undefined {
	return (
		options.value.find((item) => item[props.valueName] === value) ||
		selectedOptions.value.find((item) => item[props.valueName] === value)
	)
}

/** 合并已选但不在新结果中的选项：多选时保证旧选中项仍可回显、回传 */
function mergeSelectedOptions(list: SearchOption[]): SearchOption[] {
	if (!props.multiple || !selectedOptions.value.length) return list
	const kept = selectedOptions.value.filter(
		(selected) => !list.some((item) => item[props.valueName] === selected[props.valueName])
	)
	return kept.length ? [...kept, ...list] : list
}

/**
 * 下拉渲染项：多选时把已选但不在当前结果中的选项补回列表。
 * 多选 el-option 的 value 必须是选项对象（配合 value-key），否则 EP 按原始值比较导致勾选态失效。
 */
const displayOptions = computed(() => (props.multiple ? mergeSelectedOptions(options.value) : options.value))

async function handleSearch(query: string): Promise<void> {
	// api 为必填 prop：运行时缺失时提示并保持 loading 复位，不抛未捕获异常
	if (!props.api) {
		loading.value = false
		ElMessage.error('请传入 api 方法')
		return
	}
	if (!query.trim()) {
		// 清空关键字：作废在途请求并复位结果，避免慢响应回来时回填已清空的下拉
		searchSeq++
		loading.value = false
		options.value = []
		return
	}
	const seq = ++searchSeq
	loading.value = true
	const params: Record<string, unknown> = {
		...props.params,
		page: 1,
		rows: 10000
	}
	// searchKey 未声明时不写入空字符串键，避免接口收到无意义的空字段
	if (props.searchKey) {
		params[props.searchKey] = query
	}

	try {
		const response = (await props.api(params)) as {
			contents?: SearchOption[]
			data?: SearchOption[]
		}
		if (seq !== searchSeq) return
		options.value = mergeSelectedOptions(response.contents || response.data || [])
	} catch (error) {
		if (seq === searchSeq) {
			console.error('搜索接口调用失败:', error)
			ElMessage.error((error as { message?: string })?.message || '查询失败')
			options.value = []
		}
	} finally {
		if (seq === searchSeq) loading.value = false
	}
}

/**
 * 选中回写：单选回传选项 value（与 el-option 的 value 及 v-model 语义一致），
 * 多选回传选中项对象数组，change 事件同步携带选中项
 * @param e el-select 抛出的新值
 */
function searchChange(e: string | Array<string | number | SearchOption>): void {
	if (props.multiple) {
		// 多选 el-option 的 value 为选项对象；兼容测试/外部直接传值的调用
		const selected = (Array.isArray(e) ? e : [])
			.map((entry) => {
				if (entry && typeof entry === 'object') return entry as SearchOption
				return findOption(entry)
			})
			.filter((item): item is SearchOption => !!item)
		// 记录本次选中项：下一次远程搜索替换 options 后仍需保留这些对象用于回显
		selectedOptions.value = selected
		emit('update:modelValue', selected)
		emit('change', selected)
	} else {
		const selected = options.value.find((element) => {
			return element[props.valueName] === e
		})
		emit('update:modelValue', selected ? selected[props.valueName] : '')
		emit('change', selected)
	}
}
</script>
