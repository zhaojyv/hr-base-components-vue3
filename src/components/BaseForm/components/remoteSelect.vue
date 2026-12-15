<!--
 * @Description  : BaseForm 字段：远程搜索下拉（v-model 存选项 value，内置防抖与 trim）
-->
<template>
	<el-select
		:model-value="modelValue"
		:placeholder="placeholder"
		:disabled="disabled"
		:multiple="multiple"
		clearable
		filterable
		remote
		reserve-keyword
		style="width: 100%"
		:loading="loading"
		:remote-method="search"
		loading-text="加载中..."
		no-data-text="暂无数据"
		no-match-text="无匹配数据"
		v-bind="$attrs"
		@update:model-value="handleUpdate"
		@change="handleChange"
	>
		<el-option
			v-for="item in optionList"
			:key="String(item.value)"
			:label="item.label"
			:value="item.value"
			:disabled="item.disabled"
			:style="item.style"
		/>
	</el-select>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import debounce from '../../../utils/debounce'

defineOptions({ name: 'BaseFormRemoteSelect', inheritAttrs: false })

const props = defineProps({
	/** v-model 绑定值：存选项 value（不是 label），多选时为数组 */
	modelValue: {
		type: [String, Number, Boolean, Array] as PropType<unknown>,
		default: undefined
	},
	/** 远程查询方法，入参为合并后的查询条件，返回 { data: [] } / { contents: [] } / { data: { contents: [] } } */
	api: {
		type: Function as PropType<(params: Record<string, unknown>) => Promise<unknown>>,
		required: true
	},
	/** 关键字写入查询条件的字段名，为空串时不写入（由 params 自行决定） */
	searchKey: {
		type: String,
		default: 'keyword'
	},
	/** 固定查询条件（page / rows 等分页参数由调用方在此传入） */
	params: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 初始 / 回显选项：编辑态已有值需要展示 label 时传入，搜索后会被结果替换 */
	options: {
		type: Array as PropType<Array<Record<string, unknown>>>,
		default: () => []
	},
	/** 选项文本字段名 */
	labelName: {
		type: String,
		default: 'label'
	},
	/** 选项值字段名 */
	valueName: {
		type: String,
		default: 'value'
	},
	placeholder: {
		type: String,
		default: '请选择'
	},
	disabled: {
		type: Boolean,
		default: false
	},
	multiple: {
		type: Boolean,
		default: false
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	/** 选中后抛出，携带选中项对象（多选为数组） */
	change: [value: unknown, selected: unknown]
}>()

const loading = ref(false)
const innerOptions = ref<Array<Record<string, unknown>>>([])
/**
 * 已选选项缓存：远程结果替换内部选项后，仍处于选中状态但不在新结果中的选项从这里补回，
 * 保证多选标签与 change 回传对象不丢 label（搜索其他关键字后旧选项只剩值）
 */
const selectedCache = ref<Array<Record<string, unknown>>>([])

// 选项渲染数据：label / disabled 收窄为控件可用类型，value / style 原样透传（style 用于外部自定义样式，如已作废置灰）
const optionList = computed(() => {
	const list = [...innerOptions.value]
	if (props.multiple && selectedCache.value.length) {
		const extras = selectedCache.value.filter(
			(cached) => !list.some((item) => item[props.valueName] === cached[props.valueName])
		)
		if (extras.length) list.unshift(...extras)
	}
	return list.map((item) => ({
		value: item[props.valueName],
		label: String(item[props.labelName] ?? ''),
		disabled: Boolean(item.disabled),
		style: item.style as Record<string, string> | string | undefined
	}))
})

/** 搜索请求序号：丢弃过期响应，避免先发后到覆盖最新结果 */
let searchSeq = 0

// 防抖函数只创建一次，组件卸载时取消未执行的定时器
const debouncedSearch = debounce((query: string) => handleSearch(query), 500)

onBeforeUnmount(() => {
	debouncedSearch.cancel()
})

// 回显选项同步（父级异步下发时同样生效）
watch(
	() => props.options,
	(val) => {
		innerOptions.value = [...(val || [])]
	},
	{ immediate: true, deep: true }
)

// 外部清空 v-model 时同步清空已选缓存，避免下次搜索把旧选项补回下拉
watch(
	() => props.modelValue,
	(val) => {
		const isEmpty = props.multiple
			? !Array.isArray(val) || val.length === 0
			: val === '' || val === null || val === undefined
		if (isEmpty) selectedCache.value = []
	}
)

/**
 * 从接口返回值中取选项列表，兼容常见结构
 * @param res 接口响应
 */
function extractOptions(res: unknown): Array<Record<string, unknown>> {
	if (!res || typeof res !== 'object') return []
	const body = res as Record<string, unknown>
	if (Array.isArray(body.data)) return body.data as Array<Record<string, unknown>>
	if (Array.isArray(body.contents)) return body.contents as Array<Record<string, unknown>>
	const data = body.data
	if (data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).contents)) {
		return (data as Record<string, unknown>).contents as Array<Record<string, unknown>>
	}
	return []
}

function search(query: string): void {
	debouncedSearch(query)
}

function handleSearch(query: string): void {
	const keyword = query.trim()
	// 关键字清空：复位加载态并丢弃在途响应；选项恢复为初始回显（不清空，避免编辑态文案丢失）
	if (!keyword) {
		searchSeq++
		innerOptions.value = [...(props.options || [])]
		loading.value = false
		return
	}
	const seq = ++searchSeq
	loading.value = true
	const params: Record<string, unknown> = { ...props.params }
	if (props.searchKey) params[props.searchKey] = keyword
	let request: Promise<unknown>
	try {
		request = Promise.resolve(props.api(params))
	} catch (error) {
		// 接口同步抛错（非 Promise 拒绝）：按查询失败分支复位，避免 loading 卡死
		console.error('[BaseForm RemoteSelect] 查询失败', error)
		ElMessage.error((error as { message?: string })?.message || '查询失败')
		innerOptions.value = []
		loading.value = false
		return
	}
	request
		.then((response) => {
			if (seq !== searchSeq) return
			innerOptions.value = extractOptions(response)
		})
		.catch((error: { message?: string }) => {
			if (seq !== searchSeq) return
			console.error('[BaseForm RemoteSelect] 查询失败', error)
			ElMessage.error(error?.message || '查询失败')
			innerOptions.value = []
		})
		.finally(() => {
			if (seq === searchSeq) loading.value = false
		})
}

function handleUpdate(val: unknown): void {
	emit('update:modelValue', val)
}

/**
 * 选中后额外抛出 change，携带选中项对象；同时维护已选缓存，值仍在、选项已换时标签不丢
 * @param val el-select change 事件抛出的新值
 */
function handleChange(val: unknown): void {
	// 命中范围：本次结果 + 历史已选缓存（多选时历史项不在当前结果里也能回传完整对象）
	const known = [...innerOptions.value, ...selectedCache.value]
	if (props.multiple) {
		const selected = (Array.isArray(val) ? val : []).map((value) =>
			known.find((item) => item[props.valueName] === value)
		) as Array<Record<string, unknown> | undefined>
		// 清空或取消勾选后同步收缩缓存，避免缓存无限累积
		selectedCache.value = selected.filter((item): item is Record<string, unknown> => !!item)
		emit('change', val, selectedCache.value)
		return
	}
	const selected = known.find((item) => item[props.valueName] === val)
	selectedCache.value = selected ? [selected] : []
	emit('change', val, selected)
}
</script>
