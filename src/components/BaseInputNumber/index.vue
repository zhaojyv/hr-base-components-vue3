<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2024-11-25 15:27:34
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 11:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseInputNumber/index.vue
 * @Description  : 数字输入组件（Vue3 script setup）
 *
-->
<template>
	<el-input
		type="text"
		v-model="currentData"
		inputmode="numeric"
		:placeholder="placeholder"
		style="width: 100%"
		clearable
		v-bind="$attrs"
		@input="handleInput"
		@blur="handleBlur"
	/>
</template>

<script setup lang="ts">
import { ref, watch, type PropType } from 'vue'
import { ElInput } from 'element-plus'

defineOptions({ name: 'BaseInputNumber', inheritAttrs: false })

const props = defineProps({
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Number] as PropType<string | number>,
		default: undefined
	},
	precision: {
		type: Number,
		default: 2
	},
	min: {
		type: Number,
		default: 0
	},
	/** 上限默认取安全整数：1e19 这类超安全整数的边界值会产生精度丢失 */
	max: {
		type: Number,
		default: Number.MAX_SAFE_INTEGER
	},
	placeholder: {
		type: String,
		default: '请输入'
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: string]
}>()

const currentData = ref<string | number>('')

// v-model 同步（标量值，无需 deep）
watch(
	() => props.modelValue,
	(newVal) => {
		currentData.value = newVal
	},
	{ immediate: true }
)

/**
 * 数字格式化：过滤非法字符、限制小数位。
 * 输入过程不做 min/max 钳制——否则 min>0 时无法清空、min<0 时无法完成负号输入
 */
function formatInput(event: string | number | null | undefined): string {
	let inputVal: string | number = event
	if (inputVal === null || inputVal === undefined) {
		inputVal = ''
	} else {
		inputVal = String(inputVal)
	}

	// min < 0 时保留前导负号：负号只认首位，其余字符按原规则过滤
	const allowNegative = props.min < 0
	const negative = allowNegative && inputVal.trim().startsWith('-')

	let num = String(inputVal).replace(/[^\d.]/g, '')
	num = num.replace(/^0+(?!\.)/g, '0')
	num = num.replace(/\.{2,}/g, '.')
	num = num.replace('.', '$#$')
	num = num.replace(/\./g, '')
	num = num.replace('$#$', '.')
	num = num.replace(/^\./g, '0.')
	num = num.replace(/^0+(?=\d)/g, '')

	const list = num.split('.')
	if (list.length > 0) {
		const precision = Math.max(0, props.precision)
		if (precision === 0 || list.length === 1) {
			num = list[0]
		} else {
			num = list[0] + '.' + list[1].slice(0, precision)
		}
	}

	// 数字存在时补回负号；只有负号时保留，便于继续输入（如先输 "-" 再输 "5"）
	if (negative) num = num ? '-' + num : '-'
	return num
}

/** 仅「空串或可解析的数字」才回写 v-model；'-'、'.' 等输入中间态保留在输入框但不外抛 */
function isEmittable(value: string): boolean {
	if (value === '') return true
	return !Number.isNaN(Number(value))
}

function handleInput(val: string): void {
	const value = formatInput(val)
	currentData.value = value
	if (isEmittable(value)) emit('update:modelValue', value)
}

/** 失焦归一：清掉残留中间态（'-'、'.' 等），越界值钳制到 min/max 后再回写 */
function handleBlur(): void {
	const raw = String(currentData.value ?? '').trim()
	if (raw === '' || Number.isNaN(Number(raw))) {
		currentData.value = ''
		emit('update:modelValue', '')
		return
	}
	const num = Number(raw)
	const clamped = Math.min(Math.max(num, props.min), props.max)
	if (clamped !== num) {
		const next = String(clamped)
		currentData.value = next
		emit('update:modelValue', next)
	}
}
</script>
