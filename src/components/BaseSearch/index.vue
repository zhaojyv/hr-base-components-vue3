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
		:disabled="isDisabled"
		style="width: 100%"
		:loading="loading"
		:remote-method="search"
		@change="searchChange"
		v-bind="$attrs"
	>
		<el-option
			v-for="item in options"
			:key="optionKey(item)"
			:label="optionLabel(item)"
			:value="optionValue(item)"
			:disabled="item.disabled"
		/>
	</el-select>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, type PropType } from 'vue'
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
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	change: [value: unknown]
}>()

const attrs = useAttrs()
const loading = ref(false)
const options = ref<SearchOption[]>([])

// 选项值/文本字段允许父组件通过 valueName/labelName 覆盖
const valueName = computed(() => String(attrs.valueName || 'value'))
const labelName = computed(() => String(attrs.labelName || 'label'))
// disabled 由透传属性控制，收敛为布尔值避免模板直接索引 unknown
const isDisabled = computed(() => Boolean(attrs.disabled))
// v-model 取值
const currentValue = computed<SelectValue>(() => (props.modelValue ?? '') as SelectValue)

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

/** 远程搜索结果字段收敛为 el-option 可接受的类型（字段名可由父组件透传覆盖） */
function optionKey(item: SearchOption): string {
	return String(item[valueName.value])
}
function optionLabel(item: SearchOption): string {
	return String(item[labelName.value])
}
function optionValue(item: SearchOption): string | number | boolean | Record<string, unknown> {
	return item[valueName.value] as string | number | boolean | Record<string, unknown>
}

async function handleSearch(query: string): Promise<void> {
	if (!props.api) {
		throw new Error('请传入api方法')
	}
	if (!query.trim()) return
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
		options.value = response.contents || response.data || []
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
function searchChange(e: string | Array<string | number>): void {
	if (attrs.multiple) {
		const selected = options.value.filter((element) => {
			return (e as unknown[]).indexOf(element[valueName.value]) > -1
		})
		emit('update:modelValue', selected)
		emit('change', selected)
	} else {
		const selected = options.value.find((element) => {
			return element[valueName.value] === e
		})
		emit('update:modelValue', selected ? selected[valueName.value] : '')
		emit('change', selected)
	}
}
</script>
