<!--
 * @Author       : 赵景宇 zhaojy@linker.net
 * @Date         : 2022-07-14 09:07:09
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 11:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseSelect/index.vue
 * @Description  : 下拉组件（Vue3 script setup）
 *
-->
<template>
	<el-select
		v-model="currentData"
		:multiple="multiple"
		:collapse-tags="collapseTags"
		:multiple-limit="multipleLimit"
		:placeholder="placeholder"
		:disabled="disabled"
		:clearable="clearable"
		:filterable="filterable"
		style="width: 100%"
		value-key="value"
		@change="selectChange"
		v-bind="$attrs"
	>
		<el-option
			v-for="item in options"
			:key="optionKey(item)"
			:label="optionLabel(item)"
			:value="optionValue(item)"
			:disabled="optionDisabled(item)"
		></el-option>
	</el-select>
</template>

<script setup lang="ts">
import { ref, watch, type PropType } from 'vue'
import { ElOption, ElSelect } from 'element-plus'

defineOptions({ name: 'BaseSelect', inheritAttrs: false })

const props = defineProps({
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Boolean, Array, Number] as PropType<string | boolean | unknown[] | number>,
		default: ''
	},
	labelName: {
		type: String,
		default: 'label'
	},
	valueName: {
		type: String,
		default: 'value'
	},
	multiple: {
		type: Boolean,
		default: false
	},
	/** 多选时是否将选中值按文字形式展示 */
	collapseTags: {
		type: Boolean,
		default: false
	},
	/** 多选时最多可选数量，0 表示不限制 */
	multipleLimit: {
		type: Number,
		default: 0
	},
	disabled: {
		type: Boolean,
		default: false
	},
	clearable: {
		type: Boolean,
		default: true
	},
	filterable: {
		type: Boolean,
		default: false
	},
	placeholder: {
		type: String,
		default: '请选择'
	},
	options: {
		type: Array as PropType<Array<Record<string, unknown>>>,
		default: () => []
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	select: [value: unknown, selected: unknown]
}>()

const currentData = ref<string | boolean | unknown[] | number>('')

// v-model 同步
watch(
	() => props.modelValue,
	(val) => {
		currentData.value = val as string | boolean | unknown[] | number
	},
	{ immediate: true }
)

/** 选项字段收敛为 el-option 可接受的类型（子项来自业务配置，按 valueName/labelName 动态取值） */
type OptionRow = Record<string, unknown>

function optionKey(item: OptionRow): string {
	return `BaseSelect${String(item[props.valueName])}`
}
function optionLabel(item: OptionRow): string {
	return String(item[props.labelName])
}
function optionValue(item: OptionRow): string | number | boolean | Record<string, unknown> {
	return item[props.valueName] as string | number | boolean | Record<string, unknown>
}
function optionDisabled(item: OptionRow): boolean {
	return Boolean(item.disabled)
}

function selectChange(e: unknown): void {
	const selected = props.options.filter((element) => {
		const itemValue = element[props.valueName]
		return props.multiple ? (e as unknown[]).indexOf(itemValue) > -1 : itemValue === e
	})
	emit('update:modelValue', currentData.value)
	emit('select', currentData.value, props.multiple ? selected : selected.length > 0 ? selected[0] : [])
}
</script>
