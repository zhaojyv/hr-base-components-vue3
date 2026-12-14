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
			<!-- key 用 prop（renderList 已滤掉无 prop 项），避免下标 key 在增删表单项时复用错节点 -->
			<template
				v-for="item in renderList"
				:key="item.formItemProp.prop"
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
				v-for="item in renderList"
				:key="item.formItemProp.prop"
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
import { computed, nextTick, reactive, ref, useSlots, watch, type PropType } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import formItem from './formItem.vue'
import type { BaseFormData, BaseFormSchema, EditSchemaItem } from './components'
import {
	addSchemaToList,
	editSchemaInList,
	editSchemaListInList,
	filterFieldItems,
	hasBindValue,
	pickExternalChanges,
	removeSchemaFromList,
	resolveInitialValue
} from './utils'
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
	/** 只读态：透传给表单项（仅 input 类控件生效）并追加 readonly 类名 */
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
	/** 行内模式下控件宽度：数字按 px 处理，字符串（如 '50%'）原样使用 */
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
	},
	/**
	 * 外部数据同步模式：
	 * merge（默认，兼容存量）只增改不删除；replace 以外部对象为准，外部缺失的键同步删除
	 */
	syncMode: {
		type: String as PropType<'merge' | 'replace'>,
		default: 'merge',
		validator: (value: string) => ['merge', 'replace'].includes(value)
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
/**
 * 渲染列表：schemaList 保留完整项（add/edit/remove 仍按它定位），
 * 渲染时才滤掉缺 formItemProp.prop 的项，避免 formData[undefined] 共享键
 */
const renderList = computed(() => filterFieldItems(schemaList.value))
/** 默认栅格：仅当项级 col 与表单级 col 都缺省时兜底 */
const defaultCol = { xs: 24 }

/** 外部表单数据源：modelValue 优先，其次 form，都没有时为空对象 */
const externalValue = computed<BaseFormData>(() => props.modelValue ?? props.form ?? {})

/**
 * 外部数据合并标记：合并窗口内 formData 的变化不回写绑定值，
 * 否则「父级深拷贝回写 → 合并进 formData → 再次 emit」会自激成循环
 */
let syncingFromExternal = false

/** 上次生效的 schema 指纹：内容等价时跳过重建，避免父级模板内联 schema 的重渲染冲掉 addSchema/removeSchema 结果 */
let schemaFingerprint = ''

/**
 * 计算 schema 指纹：函数等不可序列化字段自然忽略（仅内容等价判定，不做深拷贝）
 * 序列化失败（如循环引用）返回空串，调用方按「已变化」处理以保持旧行为
 */
function computeSchemaFingerprint(list: BaseFormSchema[]): string {
	try {
		return JSON.stringify(list)
	} catch {
		return ''
	}
}

// schema 变化时同步表单项集合，并按优先级补齐缺失的初始值
watch(
	() => props.schema,
	(newVal) => {
		if (!newVal || !newVal.length) {
			schemaList.value = []
			schemaFingerprint = ''
			return
		}
		const fingerprint = computeSchemaFingerprint(newVal)
		// 指纹一致说明内容未变（父级模板内联 schema 每次渲染都是新数组）：保留动态增删改结果，不重建
		if (fingerprint && fingerprint === schemaFingerprint) return
		schemaFingerprint = fingerprint
		// 拷贝后持有：removeSchema / editSchema 会改动 schemaList，
		// 直接引用 props.schema 会反向改写父级数组
		schemaList.value = [...newVal]
		newVal.forEach((element) => {
			const prop = element.formItemProp && element.formItemProp.prop
			if (!prop) return
			// 已存在的键不覆盖，避免用户输入被 schema 重算冲掉
			if (formData[prop] !== undefined) return
			// 取值优先级：绑定对象中该键有值（0/false/'' 也算）> schema 默认值 > 空串
			formData[prop] = resolveInitialValue(externalValue.value, element)
		})
	},
	{ deep: true, immediate: true }
)

// 外部数据变化时按 syncMode 合并进 formData：merge（默认）只增改不删除（与 Vue2 版行为一致），replace 以外部对象为准
watch(
	externalValue,
	(newVal) => {
		if (props.syncMode === 'replace') {
			syncingFromExternal = true
			const external = newVal && typeof newVal === 'object' ? newVal : {}
			// 外部对象缺失的键同步删除，避免父级清空/切换记录后表单残留旧值
			Object.keys(formData).forEach((key) => {
				if (!Object.prototype.hasOwnProperty.call(external, key)) delete formData[key]
			})
			Object.assign(formData, external)
			nextTick(() => {
				syncingFromExternal = false
			})
			return
		}
		const changes = pickExternalChanges(formData, newVal)
		if (!Object.keys(changes).length) return
		syncingFromExternal = true
		Object.assign(formData, changes)
		// 等本轮 formData watch 冲刷完再解除，期间的内部变化不回写（打断 emit ↔ watch 循环）
		nextTick(() => {
			syncingFromExternal = false
		})
	},
	{ deep: true }
)

// 内部数据变化回写绑定值（modelValue / form 同时抛，调用方用哪个都能工作）
watch(
	formData,
	() => {
		// 外部数据回灌引起的变化不回写，避免与父级深拷贝回写形成循环
		if (syncingFromExternal) return
		// 抛隔离副本：父级改动副本不会影响内部态（内部态仍由 schema + 用户输入驱动）
		const snapshot = getFormData()
		emit('change', snapshot)
		emit('update:modelValue', snapshot)
		emit('update:form', snapshot)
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
 * 追加 schema 项，并初始化缺失的数据（schemaList 换新数组，不影响父级）
 * @param list 追加的 schema 项
 * @param position 插入位置：数字为下标，字符串为「插到该 prop 之后」；不传则追加到末尾
 */
function addSchema(list: BaseFormSchema[] = [], position?: number | string): void {
	if (!list || !list.length) return
	const result = addSchemaToList(schemaList.value, list, position)
	schemaList.value = result.list
	// 只补缺失键：已录入（含显式 null/空串）的数据不被 schema 默认值覆盖
	Object.keys(result.values).forEach((key) => {
		if (formData[key] === undefined) formData[key] = result.values[key]
	})
}

/**
 * 按 prop 定位并浅合并根级 / formItemProp / componentProp，可顺带改值
 * @param params 待合并的 schema 片段
 * @param key 目标表单项 prop
 */
function editSchema(params: Partial<BaseFormSchema> = {}, key?: string): void {
	if (!key || !params) return
	const result = editSchemaInList(schemaList.value, params, key)
	schemaList.value = result.list
	// 仅在命中项（且显式给出 formItemProp.value）时同步数据
	Object.assign(formData, result.values)
}

/**
 * 批量版 editSchema：先深拷贝再整体替换 schemaList
 * @param list 单项形如 { key, params }
 */
function editSchemaList(list: EditSchemaItem[] = []): void {
	if (!list || !list.length) return
	const result = editSchemaListInList(schemaList.value, list)
	schemaList.value = result.list
	Object.assign(formData, result.values)
}

/**
 * 按 prop 移除表单项
 * @param keys 目标表单项 prop（单个或数组）
 */
function removeSchema(keys: string | string[]): void {
	if (!keys) return
	const next = removeSchemaFromList(schemaList.value, keys)
	// 无匹配时保持原数组引用，避免无意义的列表重建
	if (next.length !== schemaList.value.length) schemaList.value = next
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
