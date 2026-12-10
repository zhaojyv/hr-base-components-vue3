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

/** 外部表单数据源（v-model:modelValue） */
const externalValue = computed<BaseFormData>(() => props.modelValue ?? {})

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
			// 取值优先级：外部 value > schema 默认值 > 空串（沿用 Vue2 版 || 语义，0/false 会落到默认值）
			const value = externalValue.value[prop] || element.formItemProp?.value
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

// 内部数据变化回写 v-model，并同步 change 事件
watch(
	formData,
	(newVal) => {
		emit('change', newVal)
		emit('update:modelValue', newVal)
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
	if (prop && externalValue.value[prop] !== undefined && formData[prop] === undefined) {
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
 * 校验整个表单
 * @returns 通过时 resolve 内部 formData；不通过时 reject（无 reason，与 Vue2 版一致）
 */
function validate(): Promise<BaseFormData> {
	return new Promise((resolve, reject) => {
		if (!formRef.value) {
			reject()
			return
		}
		formRef.value.validate((valid) => {
			if (valid) {
				resolve(formData)
			} else {
				reject()
			}
		})
	})
}

/**
 * 清空校验结果
 * @param propNames 表单项 prop（不传则清空全部）
 */
function clearValidate(propNames?: string | string[]): void {
	formRef.value?.clearValidate(propNames)
}

/** 同步返回内部 formData 引用（非拷贝） */
function getFormData(): BaseFormData {
	return formData
}

/**
 * 追加 schema 项，并按 formItemProp.value 初始化数据（schemaList 换新数组，不影响父级）
 * @param list 追加的 schema 项
 */
function addSchema(list: BaseFormSchema[] = []): void {
	list.forEach((element) => {
		const prop = element.formItemProp && element.formItemProp.prop
		if (!prop) return
		formData[prop] = element.formItemProp?.value
	})
	schemaList.value = [...schemaList.value, ...list]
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
 * @param key 目标表单项 prop
 */
function removeSchema(key: string): void {
	const idx = schemaList.value.findIndex((el) => el.formItemProp?.prop === key)
	if (idx > -1) {
		schemaList.value.splice(idx, 1)
	}
}

// 公共契约：页面与 BaseTableSearch 通过 ref 调用的方法，名称与签名保持与 Vue2 版一致
defineExpose({
	hasSlot,
	formItemMounted,
	setValues,
	reset,
	validateField,
	validate,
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
