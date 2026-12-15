<!--
 * @Author       : 赵景宇 zhaojy@linker.net
 * @Date         : 2022-07-14 09:07:09
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:10:57
 * @FilePath     : /work-attendance-web/src/components/BaseForm/components/select.vue
 * @Description  : 下拉组件（Vue3 script setup）
 *
-->
<template>
	<el-select
		:model-value="currentData"
		:multiple="multiple"
		:placeholder="placeholder"
		:disabled="disabled"
		:clearable="clearable"
		:filterable="filterable"
		style="width: 100%"
		:value-key="valueName"
		@update:model-value="handleUpdate"
		@change="selectChange"
		v-bind="$attrs"
	>
		<el-option
			v-for="item in optionList"
			:key="'BaseSelect' + item.value"
			:label="item.label"
			:value="item.value"
			:disabled="item.disabled"
			:style="item.style"
		></el-option>
	</el-select>
</template>

<script setup lang="ts">
import { computed, ref, watch, type PropType } from 'vue'

defineOptions({ name: 'BaseFormSelect', inheritAttrs: false })

const props = defineProps({
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Boolean, Array, Number] as PropType<unknown>,
		default: undefined
	},
	/** 选项标签字段名 */
	labelName: {
		type: String,
		default: 'label'
	},
	/** 选项值字段名 */
	valueName: {
		type: String,
		default: 'value'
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
	},
	/** 是否可清空 */
	clearable: {
		type: Boolean,
		default: true
	},
	/** 是否可搜索 */
	filterable: {
		type: Boolean,
		default: true
	},
	/** 未选择时的占位文案 */
	placeholder: {
		type: String,
		default: '请选择'
	},
	/** 选项数据源 */
	options: {
		type: Array as PropType<Array<Record<string, unknown>>>,
		default: () => []
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	/** 选中后额外抛出，携带选中项对象（多选为数组，单选未命中为 undefined） */
	select: [value: unknown, selected: unknown]
}>()

/** 当前选中值：组件内部持有，向上通过 v-model 事件回写 */
const currentData = ref<unknown>('')

// v-model 同步
watch(
	() => props.modelValue,
	(val) => {
		currentData.value = val
	},
	{ immediate: true }
)

/** 选项渲染数据：label / disabled 收窄为控件可用类型，value 原样透传，style 透传用于已作废置灰等样式 */
const optionList = computed(() =>
	props.options.map((item) => ({
		value: item[props.valueName],
		label: item[props.labelName] as string | number,
		disabled: Boolean(item.disabled),
		style: item.style as Record<string, string> | string | undefined
	}))
)

/**
 * 选中回写 v-model。
 * Vue2 版依赖监听器对象自动透传把 el-select 的事件转给上层，Vue3 该机制已移除，
 * 这里显式回写，保证 formItem 的 v-model 与 schema 中的 listeners.input 都能收到值。
 * @param val el-select 抛出的新值
 */
function handleUpdate(val: unknown): void {
	currentData.value = val
	emit('update:modelValue', val)
}

/**
 * 选中后额外抛出 'select' 事件
 * 第二参数：多选为选中项数组（未命中为 []）；单选为选中项对象，未命中为 undefined（与 selectV2 / remoteSelect 一致）
 * @param event el-select change 事件抛出的新值
 */
function selectChange(event: unknown): void {
	const selected = props.options.filter((element) => {
		return props.multiple
			? (event as unknown[]).indexOf(element[props.valueName]) > -1
			: element[props.valueName] === event
	})
	const selectedValue = props.multiple ? selected : selected.length > 0 ? selected[0] : undefined
	emit('select', currentData.value, selectedValue)
}
</script>
