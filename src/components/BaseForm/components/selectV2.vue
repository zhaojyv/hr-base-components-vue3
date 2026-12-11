<!--
 * @Description  : BaseForm 字段：el-select-v2 包装（大列表虚拟滚动，选项按 labelName/valueName 映射）
-->
<template>
	<ElSelectV2
		:model-value="currentData"
		:options="optionList"
		:multiple="multiple"
		:placeholder="placeholder"
		:disabled="disabled"
		clearable
		collapse-tags
		collapse-tags-tooltip
		filterable
		style="width: 100%"
		loading-text="加载中..."
		no-data-text="暂无数据"
		no-match-text="无匹配数据"
		v-bind="$attrs"
		@update:model-value="handleUpdate"
		@change="handleChange"
	/>
</template>

<script setup lang="ts">
import { computed, ref, watch, type PropType } from 'vue'
import { ElSelectV2 } from 'element-plus'

defineOptions({ name: 'BaseFormSelectV2', inheritAttrs: false })

const props = defineProps({
	/** v-model 绑定值，多选时为数组 */
	modelValue: {
		type: [String, Number, Boolean, Array] as PropType<unknown>,
		default: undefined
	},
	/** 选项数据源 */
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
	multiple: {
		type: Boolean,
		default: false
	},
	disabled: {
		type: Boolean,
		default: false
	},
	placeholder: {
		type: String,
		default: '请选择'
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	/** 选中后抛出，携带选中项对象（多选为数组） */
	change: [value: unknown, selected: unknown]
}>()

/** 当前选中值：组件内部持有，向上通过 v-model 事件回写 */
const currentData = ref<unknown>('')

// v-model 同步
watch(
	() => props.modelValue,
	(val) => {
		currentData.value = val
	},
	{ immediate: true, deep: true }
)

/** 选项渲染数据：label 收窄为字符串，value 原样透传 */
const optionList = computed(() =>
	props.options.map((item) => ({
		value: item[props.valueName],
		label: String(item[props.labelName] ?? ''),
		disabled: Boolean(item.disabled)
	}))
)

function handleUpdate(val: unknown): void {
	currentData.value = val
	emit('update:modelValue', val)
}

/**
 * 选中后额外抛出 change，携带选中项对象
 * @param val el-select-v2 change 事件抛出的新值
 */
function handleChange(val: unknown): void {
	const selected = props.multiple
		? props.options.filter((item) => (val as unknown[]).includes(item[props.valueName]))
		: props.options.find((item) => item[props.valueName] === val)
	emit('change', val, selected)
}
</script>
