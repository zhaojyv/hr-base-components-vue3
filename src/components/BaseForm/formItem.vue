<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-03-09 14:40:56
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-08 09:55:52
 * @FilePath     : /work-attendance-web/src/components/BaseForm/formItem.vue
 * @Description  : BaseForm 表单项子组件（Vue3 script setup）
-->
<template>
	<el-form-item
		v-bind="info.formItemProp"
		:class="inline ? 'mr-20' : ''"
	>
		<slot v-if="hasSlot"></slot>

		<component
			v-else
			:is="resolvedComponent"
			v-bind="info.componentProp"
			:disabled="info.disabled || info.componentProp?.disabled"
			:model-value="currentValue"
			@update:model-value="handleUpdate"
			@blur="handleBlur"
			:style="controlStyle"
			:clearable="clearableVal"
			:readonly="readonlyAttr"
			:class="readonly ? (readonlyAttr ? 'readonly' : 'readonly readonly-block') : ''"
			v-on="info.listeners || {}"
		/>
	</el-form-item>
</template>

<script setup lang="ts">
import { computed, onMounted, type PropType } from 'vue'
import { ElInput as Input } from 'element-plus'
import components, { type BaseFormSchema } from './components'

defineOptions({ name: 'BaseFormItem' })

const props = defineProps({
	/** 表单项 schema（BaseForm 逐项透传） */
	info: {
		type: Object as PropType<BaseFormSchema>,
		default: () => ({})
	},
	/** 只读态：input 类控件绑定 readonly，其余控件仅追加 readonly 类名 */
	readonly: {
		type: Boolean,
		default: false
	},
	/** 是否用父级具名插槽替换默认控件 */
	hasSlot: {
		type: Boolean,
		default: false
	},
	/** 行内表单：控件固定宽度，与示例项目 hr-performance-front 的 BaseForm 保持一致 */
	inline: {
		type: [Boolean, String] as PropType<boolean | string>,
		default: false
	},
	/** 行内模式下控件宽度：数字按 px 处理，字符串（如 '50%'）原样使用 */
	inlineWidth: {
		type: [String, Number] as PropType<string | number>,
		default: 200
	},
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Number, Array, Boolean, Object] as PropType<unknown>,
		default: undefined
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: unknown]
	/** 挂载完成通知：BaseForm 用它补齐外部数据中缺失的初始值（替代 @hook:mounted） */
	mounted: []
}>()

/** 控件当前值 */
const currentValue = computed<unknown>(() => props.modelValue)

/** 日期区间控件固定宽度：Element Plus 区间选择器默认 360px，统一限制为 240px */
const DATE_RANGE_WIDTH_PX = 240

/**
 * 支持 readonly 的控件（input 类）：其余控件（Select / Switch / Rate / Tree 等）没有该语义，
 * 绑上去会退化成原生属性（如 div[readonly]），因此按 component 判断后再绑定
 */
const READONLY_COMPONENTS = new Set([
	'Input',
	'InputNumber',
	'Number',
	'Money',
	'Autocomplete',
	'DatePicker',
	'TimePicker'
])

/** 控件 key：schema 未配置 component 时默认渲染 el-input */
const componentKey = computed<string>(() => (props.info?.component as string) || 'Input')

/** 已告警过的未知组件名：同一页面多次渲染同一错误配置不重复刷屏 */
const warnedComponents = new Set<string>()

/** 实际渲染的控件：未配置用 el-input；配置了但不在白名单时告警一次并回退 el-input，避免静默空白 */
const resolvedComponent = computed(() => {
	const key = props.info?.component as string | undefined
	if (!key) return Input
	const target = components[key]
	if (target) return target
	if (!warnedComponents.has(key)) {
		warnedComponents.add(key)
		console.warn(`[BaseForm] 未注册的表单项组件「${key}」，已回退为 el-input，请检查 schema.component 拼写`)
	}
	return Input
})

/** readonly 绑定值：仅 input 类控件且只读态时传 true，其余传 undefined（不落地为 DOM 属性） */
const readonlyAttr = computed<boolean | undefined>(() => {
	// El 前缀别名与短名等价（如 ElInput ≡ Input）
	const key = componentKey.value.replace(/^El/, '')
	return props.readonly && READONLY_COMPONENTS.has(key) ? true : undefined
})

/** 是否日期区间控件（DatePicker 的 daterange / datetimerange / monthrange 等区间类型） */
const isDateRange = computed<boolean>(() => {
	const componentProp = props.info?.componentProp
	const type = componentProp?.type
	return props.info?.component === 'DatePicker' && typeof type === 'string' && type.includes('range')
})

/** 控件宽度：日期区间固定 240px；行内模式传固定宽度（Element Plus 行内布局下 100% 会被压成内容宽度），非行内撑满 */
const controlStyle = computed<string>(() => {
	if (isDateRange.value) return `width: ${DATE_RANGE_WIDTH_PX}px`
	if (!props.inline) return 'width: 100%'
	// inlineWidth 仅数字时按 px 处理，字符串（如 '50%'、'12rem'）原样使用
	const width = typeof props.inlineWidth === 'number' ? `${props.inlineWidth}px` : props.inlineWidth
	return `width: ${width}`
})

/** 是否可清空：componentProp.clearable 显式设置时以它为准，否则默认 true */
const clearableVal = computed<boolean>(() => {
	const cp = props.info && props.info.componentProp
	return cp && cp.clearable !== undefined ? (cp.clearable as boolean) : true
})

/**
 * 控件回写 v-model：输入过程中原样回传，不裁剪——
 * 若每次输入都 trim，受控回填会吞掉中间空格（"张 三" → "张三"），textarea 也无法输入换行
 * @param val 控件抛出的新值
 */
function handleUpdate(val: unknown): void {
	emit('update:modelValue', val)
}

/**
 * 失焦时裁掉字符串首尾空格（Vue3 下 v-model.trim 修饰符对组件 v-model 不生效，这里显式保留该行为）
 */
function handleBlur(): void {
	const value = props.modelValue
	if (typeof value === 'string' && value !== value.trim()) {
		emit('update:modelValue', value.trim())
	}
}

onMounted(() => {
	emit('mounted')
})
</script>

<style scoped lang="scss">
/* 非 input 控件没有 readonly 语义：用只读块屏蔽指针交互，避免用户继续改值 */
:deep(.readonly-block) {
	pointer-events: none;
	opacity: 0.7;
}
</style>
