<!--
 * @Description  : BaseForm 字段：金额输入（只允许数字与一个小数点，失焦补齐小数位）
-->
<template>
	<el-input
		:model-value="currentData"
		type="text"
		inputmode="decimal"
		:placeholder="placeholder"
		style="width: 100%"
		clearable
		v-bind="$attrs"
		@update:model-value="handleInput"
		@blur="handleBlur"
	/>
</template>

<script setup lang="ts">
import { ref, watch, type PropType } from 'vue'

defineOptions({ name: 'BaseFormMoney', inheritAttrs: false })

const props = defineProps({
	/** v-model 绑定值：统一以字符串形式回写，便于保留小数位 */
	modelValue: {
		type: [String, Number] as PropType<string | number>,
		default: undefined
	},
	/** 小数位数 */
	precision: {
		type: Number,
		default: 2
	},
	placeholder: {
		type: String,
		default: '请输入'
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: string]
}>()

const currentData = ref<string>('')

// v-model 同步：数字统一转字符串，避免 el-input 按数字格式化丢小数位
watch(
	() => props.modelValue,
	(val) => {
		currentData.value = val === null || val === undefined ? '' : String(val)
	},
	{ immediate: true, deep: true }
)

/**
 * 金额格式化：过滤非法字符、只保留一个小数点、首位不能是 0x 或小数点，并按 precision 截断
 * @param input 控件抛出的原始值
 */
function formatInput(input: string | number | null | undefined): string {
	let value = input === null || input === undefined ? '' : String(input)
	value = value
		.replace(/[^\d.]/g, '')
		.replace(/^0+(?!\.)/g, '0')
		.replace(/\.{2,}/g, '.')
		.replace('.', '$#$')
		.replace(/\./g, '')
		.replace('$#$', '.')
		.replace(/^\./g, '0.')
		.replace(/^0+(?=\d)/g, '')
	const parts = value.split('.')
	if (parts.length > 1) {
		value = props.precision > 0 ? `${parts[0]}.${parts[1].slice(0, props.precision)}` : parts[0]
	}
	return value
}

function handleInput(val: string): void {
	const value = formatInput(val)
	currentData.value = value
	emit('update:modelValue', value)
}

/** 失焦补齐小数位（空值不补，precision 为 0 时保持整数） */
function handleBlur(): void {
	const value = currentData.value
	if (!value || props.precision <= 0) return
	const parts = value.split('.')
	const next =
		parts.length === 1
			? `${parts[0]}.${'0'.repeat(props.precision)}`
			: `${parts[0]}.${parts[1].padEnd(props.precision, '0')}`
	if (next === value) return
	currentData.value = next
	emit('update:modelValue', next)
}
</script>
