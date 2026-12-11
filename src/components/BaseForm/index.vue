<!--
 * @Author       : 赵景宇 zhaojy@linker.net
 * @Date         : 2022-11-21 09:26:51
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-08 09:55:39
 * @FilePath     : /work-attendance-web/src/components/BaseForm/index.vue
 * @Description  : 表单组件 - schema 驱动的动态表单（Vue3 script setup）
 *
-->

<template>
	<el-form
		ref="formRef"
		:label-width="inline ? '' : labelWidth"
		:model="formData"
		:inline="inline"
		:rules="rules"
		:disabled="disabled"
		v-bind="$attrs"
	>
		<el-row v-if="!inline">
			<template
				v-for="(item, index) in schemaList"
				:key="'baseForm' + index"
			>
				<el-col
					v-if="!item.hidden"
					v-bind="item.col || col || defaultCol"
				>
					<formItem
						:info="item"
						v-model="formData[item.formItemProp.prop]"
						:readonly="!!(readonly || item.componentProp?.readonly)"
						:has-slot="hasSlot(item)"
						:inline="inline"
						:inline-width="inlineWidth"
						@mounted="formItemMounted(item)"
					>
						<template v-if="hasSlot(item)">
							<slot
								:name="item.formItemProp.prop"
								:modelValue="formData[item.formItemProp.prop]"
								v-bind="item.componentProp"
							></slot>
						</template>
					</formItem>
				</el-col>
			</template>
			<el-col
				v-if="$slots.default"
				v-bind="col || defaultCol"
			>
				<el-form-item label-width="20px"><slot></slot></el-form-item>
			</el-col>
		</el-row>

		<template v-else>
			<template
				v-for="(item, index) in schemaList"
				:key="'baseForm' + index"
			>
				<formItem
					v-if="!item.hidden"
					:info="item"
					v-model="formData[item.formItemProp.prop]"
					:readonly="!!(readonly || item.componentProp?.readonly)"
					:has-slot="hasSlot(item)"
					:inline="inline"
					:inline-width="inlineWidth"
				>
					<template v-if="hasSlot(item)">
						<slot
							:name="item.formItemProp.prop"
							:modelValue="formData[item.formItemProp.prop]"
							v-bind="item.componentProp"
						></slot>
					</template>
				</formItem>
			</template>
			<el-form-item
				v-if="$slots.default"
				label-width="20px"
			>
				<slot></slot>
			</el-form-item>
		</template>
	</el-form>
</template>

<script setup lang="ts">
import { computed, reactive, ref, useSlots, watch, type PropType } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import formItem from './formItem.vue'
import type { BaseFormData, BaseFormSchema, EditSchemaItem } from './components'
import { deepClone } from '../../utils'

defineOptions({ name: 'BaseForm', inheritAttrs: false })

const props = defineProps({
	/** 表单项配置，deep watch（immediate）驱动 schemaList 与默认值初始化 */
	schema: {
		type: Array as PropType<BaseFormSchema[]>,
		default: () => []
	},
	/** v-model 绑定值（外部表单数据） */
	modelValue: {
		type: Object as PropType<BaseFormData>,
		default: undefined
	},
	/** v-model:form 绑定值：与 modelValue 等价，二者同时存在时以 modelValue 为准 */
	form: {
		type: Object as PropType<BaseFormData>,
		default: undefined
	},
	/** 声明但未参与渲染，保留以兼容存量调用方 */
	isCol: {
		type: [Boolean, String] as PropType<boolean | string>,
		default: false
	},
	/** el-col 栅格配置，优先级低于单项 item.col */
	col: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({
			xs: 24
		})
	},
	/** 只读态：透传给表单项并追加 readonly 类名 */
	readonly: {
		type: Boolean,
		default: false
	},
	/** 声明但未参与渲染（BaseTableSearch 自行截断展示项） */
	limit: {
		type: Number,
		default: 3
	},
	/** 行内表单：为真时不渲染 el-row/el-col，label-width 传空 */
	inline: {
		type: Boolean,
		default: false
	},
	/** 非行内时的标签宽度 */
	labelWidth: {
		type: String,
		default: '120px'
	},
	/** 行内模式下控件宽度（px），与示例项目 hr-performance-front 一致 */
	inlineWidth: {
		type: [String, Number] as PropType<string | number>,
		default: 200
	},
	/** 校验规则：原先经 $attrs 透传给 el-form，Vue3 下显式声明后直接绑定 */
	rules: {
		type: Object as PropType<FormRules>,
		default: () => ({})
	},
	/** 整表禁用：原先经 $attrs 透传给 el-form，Vue3 下显式声明后直接绑定 */
	disabled: {
		type: Boolean,
		default: false
	}
})

const emit = defineEmits<{
	change: [formData: BaseFormData]
	'update:modelValue': [formData: BaseFormData]
	'update:form': [formData: BaseFormData]
}>()

/** el-form 校验回调（Element Plus 回调签名：是否通过 + 未通过字段集合） */
type FormValidateCallback = (isValid: boolean, invalidFields?: Record<string, unknown>) => void

const slots = useSlots()
const formRef = ref<FormInstance>()
/** 表单内部数据源：schema 初始值 + 外部 value 合并 + 用户输入 */
const formData = reactive<BaseFormData>({})
const schemaList = ref<BaseFormSchema[]>([])
/** 默认栅格：仅当项级 col 与表单级 col 都缺省时兜底 */
const defaultCol = { xs: 24 }

/** 外部表单数据源：modelValue 优先，其次 form，都没有时为空对象 */
const externalValue = computed<BaseFormData>(() => props.modelValue ?? props.form ?? {})

/**
 * 绑定对象是否显式提供了该键的值
 * 0 / false / '' 都算「有值」，只有键缺失或值为 null/undefined 才回落到 schema 默认值
 * @param source 绑定对象
 * @param key 字段名
 */
function hasBindValue(source: BaseFormData, key: string): boolean {
	if (!Object.prototype.hasOwnProperty.call(source, key)) return false
	return source[key] !== null && source[key] !== undefined
}

// schema 变化时同步表单项集合，并按优先级补齐缺失的初始值
watch(
	() => props.schema,
	(newVal) => {
		if (!newVal || !newVal.length) {
			schemaList.value = []
			return
		}
		// 拷贝后持有：removeSchema（splice）/ editSchema（下标赋值）会改动 schemaList，
		// 直接引用 props.schema 会反向改写父级数组
		schemaList.value = [...newVal]
		newVal.forEach((element) => {
			const prop = element.formItemProp && element.formItemProp.prop
			if (!prop) return
			// 已存在的键不覆盖，避免用户输入被 schema 重算冲掉
			if (formData[prop] !== undefined) return
			// 取值优先级：绑定对象中该键有值（0/false/'' 也算）> schema 默认值 > 空串
			const value = hasBindValue(externalValue.value, prop)
				? externalValue.value[prop]
				: element.formItemProp?.value
			formData[prop] = value !== null && value !== undefined ? value : ''
		})
	},
	{ deep: true, immediate: true }
)

// 外部数据变化时只增改不删除地合并进 formData（与 Vue2 版行为一致）
watch(
	externalValue,
	(newVal) => {
		if (!newVal || typeof newVal !== 'object') return
		Object.keys(newVal).forEach((key) => {
			if (formData[key] !== newVal[key]) {
				formData[key] = newVal[key]
			}
		})
	},
	{ deep: true }
)

// 内部数据变化回写绑定值（modelValue / form 同时抛，调用方用哪个都能工作）
watch(
	formData,
	(newVal) => {
		emit('change', newVal)
		emit('update:modelValue', newVal)
		emit('update:form', newVal)
	},
	{ deep: true }
)

/** 该项是否使用具名插槽：schema 标记 slot 或存在同名插槽 */
function hasSlot(item: BaseFormSchema): boolean {
	const prop = item && item.formItemProp && item.formItemProp.prop
	return !!(item && item.formItemProp && (item.slot || (prop ? slots[prop] : undefined)))
}

/** 表单项挂载后，把外部 value 中尚未进入 formData 的值补进来（替代 Vue2 的 @hook:mounted） */
function formItemMounted(item: BaseFormSchema): void {
	const prop = item.formItemProp && item.formItemProp.prop
	if (prop && hasBindValue(externalValue.value, prop) && formData[prop] === undefined) {
		formData[prop] = externalValue.value[prop]
	}
}

/**
 * 逐键写入表单数据
 * @param params 待写入的键值对（键不存在也能新增，Vue3 直接赋值即响应式）
 */
function setValues(params: BaseFormData = {}): void {
	Object.keys(params).forEach((key) => {
		formData[key] = params[key]
	})
}

/** 重置表单：回到表单项挂载时记录的初值 */
function reset(): void {
	formRef.value?.resetFields()
}

/**
 * 重置指定表单项；不传或传空数组时重置全部
 * @param propNames 表单项 prop（单个或数组）
 */
function resetFields(propNames?: string | string[]): void {
	if (!formRef.value) return
	const fields = Array.isArray(propNames) ? propNames : propNames ? [propNames] : []
	formRef.value.resetFields(fields.length ? fields : undefined)
}

/**
 * 校验指定表单项
 * @param propNames 表单项 prop（单个或数组）
 * @param callback 校验完成回调（不传时吞掉 Element Plus 返回的 reject，保持 Vue2 版「无回调不抛错」的行为）
 */
function validateField(propNames: string | string[], callback?: FormValidateCallback): void {
	formRef.value?.validateField(propNames, callback)?.catch(() => {
		// 校验失败字段由 el-form-item 自行展示，无需额外处理
	})
}

/**
 * 校验整个表单（保持旧契约）
 * @returns 通过时 resolve 表单数据深拷贝，不通过时 reject（无 reason）
 */
async function validate(): Promise<BaseFormData> {
	if (!formRef.value) return Promise.reject()
	await formRef.value.validate()
	return getFormData()
}

/**
 * 校验整个表单并返回布尔结论
 * @returns 是否通过；不通过返回 false 且不 reject（查询前校验用，避免未处理的 Promise 拒绝）
 */
async function validateSafe(): Promise<boolean> {
	if (!formRef.value) return false
	try {
		await formRef.value.validate()
		return true
	} catch {
		// 未通过字段由 el-form-item 自行展示错误，这里只回传结论
		return false
	}
}

/**
 * 清空校验结果
 * @param propNames 表单项 prop（不传则清空全部）
 */
function clearValidate(propNames?: string | string[]): void {
	formRef.value?.clearValidate(propNames)
}

/** 返回内部 formData 的深拷贝，调用方改动不会影响表单 */
function getFormData(): BaseFormData {
	return deepClone(formData) as BaseFormData
}

/**
 * 追加 schema 项，并按 formItemProp.value 初始化数据（schemaList 换新数组，不影响父级）
 * @param list 追加的 schema 项
 * @param position 插入位置：数字为下标，字符串为「插到该 prop 之后」；不传则追加到末尾
 */
function addSchema(list: BaseFormSchema[] = [], position?: number | string): void {
	if (!list || !list.length) return
	list.forEach((element) => {
		const prop = element.formItemProp && element.formItemProp.prop
		if (!prop) return
		formData[prop] = element.formItemProp?.value
	})
	const next = [...schemaList.value]
	if (typeof position === 'number' && position >= 0) {
		next.splice(Math.min(position, next.length), 0, ...list)
	} else if (typeof position === 'string' && position) {
		const index = next.findIndex((el) => el.formItemProp?.prop === position)
		// 找不到锚点 prop 时退化为追加，避免表单项被静默丢弃
		next.splice(index > -1 ? index + 1 : next.length, 0, ...list)
	} else {
		next.push(...list)
	}
	schemaList.value = next
}

/**
 * 按 prop 定位并浅合并根级 / formItemProp / componentProp，可顺带改值
 * @param params 待合并的 schema 片段
 * @param key 目标表单项 prop
 */
function editSchema(params: Partial<BaseFormSchema> = {}, key?: string): void {
	if (!key || !params) return
	schemaList.value.forEach((element, index) => {
		if (element.formItemProp?.prop !== key) return
		schemaList.value[index] = {
			...element,
			...params,
			formItemProp: {
				...(element.formItemProp || {}),
				...(params.formItemProp || {})
			},
			componentProp: {
				...(element.componentProp || {}),
				...(params.componentProp || {})
			}
		}
		if (params.formItemProp && params.formItemProp.value !== undefined) {
			formData[key] = params.formItemProp.value
		}
	})
}

/**
 * 批量版 editSchema：先 deepClone 再整体替换 schemaList
 * @param list 单项形如 { key, params }
 */
function editSchemaList(list: EditSchemaItem[] = []): void {
	if (!list || !list.length) return
	const arr = deepClone(schemaList.value) as BaseFormSchema[]
	arr.forEach((element, index) => {
		const data = list.find((item) => item.key === element.formItemProp?.prop)
		if (!data) return
		const params = data.params || {}
		arr[index] = {
			...element,
			...params,
			formItemProp: {
				...(element.formItemProp || {}),
				...(params.formItemProp || {})
			},
			componentProp: {
				...(element.componentProp || {}),
				...(params.componentProp || {})
			}
		}
		if (params.formItemProp && params.formItemProp.value !== undefined) {
			formData[data.key] = params.formItemProp.value
		}
	})
	schemaList.value = [...arr]
}

/**
 * 按 prop 移除表单项
 * @param keys 目标表单项 prop（单个或数组）
 */
function removeSchema(keys: string | string[]): void {
	if (!keys) return
	const list = Array.isArray(keys) ? keys : [keys]
	list.forEach((key) => {
		const idx = schemaList.value.findIndex((el) => el.formItemProp?.prop === key)
		if (idx > -1) {
			schemaList.value.splice(idx, 1)
		}
	})
}

// 公共契约：页面与 BaseTableSearch 通过 ref 调用的方法，名称与签名保持与 Vue2 版一致
defineExpose({
	hasSlot,
	formItemMounted,
	setValues,
	reset,
	resetFields,
	validateField,
	validate,
	validateSafe,
	clearValidate,
	getFormData,
	addSchema,
	editSchema,
	editSchemaList,
	removeSchema
})
</script>

<style scoped lang="scss">
:deep(.el-input-number .el-input__inner) {
	text-align: left !important;
}
/* 行内表单项间距：与示例项目 hr-performance-front 一致（20px，末项不留白） */
.mr-20 {
	margin-right: 20px;
	&:last-child {
		margin-right: 0;
	}
}
</style>
