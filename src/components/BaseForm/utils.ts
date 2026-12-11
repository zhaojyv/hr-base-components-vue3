/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-12 10:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-12 10:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseForm/utils.ts
 * @Description  : BaseForm 纯逻辑（初始值解析、外部数据合并、schema 列表增删改）
 *                 不依赖组件实例与响应式，便于脱离 Vue 单独测试；index.vue 只做调用
 *
 */
import { deepClone } from '../../utils'
import type { BaseFormData, BaseFormSchema, EditSchemaItem } from './components'

/** 具备稳定取值键（formItemProp.prop）的 schema 项：只有这类项能绑定数据与插槽 */
export interface BaseFormFieldItem extends BaseFormSchema {
	formItemProp: {
		prop: string
		value?: unknown
		[key: string]: unknown
	}
}

/** schema 列表变更结果：新列表 + 需要同步写入表单数据的键值 */
export interface SchemaMutationResult {
	list: BaseFormSchema[]
	values: BaseFormData
}

/**
 * 绑定对象是否显式提供了该键的值
 * 0 / false / '' 都算「有值」，只有键缺失或值为 null/undefined 才回落到 schema 默认值
 * @param source 绑定对象
 * @param key 字段名
 */
export function hasBindValue(source: BaseFormData = {}, key: string): boolean {
	if (!source || !Object.prototype.hasOwnProperty.call(source, key)) return false
	return source[key] !== null && source[key] !== undefined
}

/**
 * 解析表单项初始值
 * @param externalValue 外部绑定对象（modelValue / form）
 * @param item 表单项 schema
 * @returns 取值优先级：绑定对象中该键有值（0/false/'' 也算）> schema 默认值 > 空串
 */
export function resolveInitialValue(externalValue: BaseFormData, item: BaseFormSchema): unknown {
	const prop = item && item.formItemProp && item.formItemProp.prop
	if (prop && hasBindValue(externalValue, prop)) return externalValue[prop]
	const value = item && item.formItemProp && item.formItemProp.value
	return value !== null && value !== undefined ? value : ''
}

/**
 * 过滤出可渲染的表单项
 * 缺 formItemProp.prop 的项无法绑定数据（会落到 formData[undefined] 共享键），不参与渲染
 * @param list schema 列表
 */
export function filterFieldItems(list: BaseFormSchema[] = []): BaseFormFieldItem[] {
	return (list || []).filter((item) => !!(item && item.formItemProp && item.formItemProp.prop)) as BaseFormFieldItem[]
}

/**
 * 计算外部数据需要合并进内部态的键值（只增改不删除）
 * @param target 内部表单数据
 * @param externalValue 外部绑定对象
 * @returns 与内部值不同的键值对；无差异时返回空对象
 */
export function pickExternalChanges(target: BaseFormData, externalValue: BaseFormData): BaseFormData {
	const changes: BaseFormData = {}
	if (!externalValue || typeof externalValue !== 'object') return changes
	Object.keys(externalValue).forEach((key) => {
		if (!target || target[key] !== externalValue[key]) changes[key] = externalValue[key]
	})
	return changes
}

/** 按 prop 浅合并根级 / formItemProp / componentProp */
function mergeSchemaItem(item: BaseFormSchema, params: Partial<BaseFormSchema>): BaseFormSchema {
	return {
		...item,
		...params,
		formItemProp: {
			...(item.formItemProp || {}),
			...(params.formItemProp || {})
		},
		componentProp: {
			...(item.componentProp || {}),
			...(params.componentProp || {})
		}
	}
}

/**
 * 追加 schema 项
 * @param list 当前 schema 列表
 * @param items 追加的 schema 项
 * @param position 插入位置：数字为下标，字符串为「插到该 prop 之后」；不传则追加到末尾
 * @returns 新列表，以及各项应初始化的数据（值缺失兜底空串，是否写入由调用方按「不覆盖已录入值」决定）
 */
export function addSchemaToList(
	list: BaseFormSchema[] = [],
	items: BaseFormSchema[] = [],
	position?: number | string
): SchemaMutationResult {
	const next = [...(list || [])]
	const values: BaseFormData = {}
	items.forEach((element) => {
		const prop = element && element.formItemProp && element.formItemProp.prop
		if (!prop) return
		const value = element.formItemProp?.value
		values[prop] = value === undefined || value === null ? '' : value
	})
	if (typeof position === 'number' && position >= 0) {
		next.splice(Math.min(position, next.length), 0, ...items)
	} else if (typeof position === 'string' && position) {
		const index = next.findIndex((el) => el.formItemProp?.prop === position)
		// 找不到锚点 prop 时退化为追加，避免表单项被静默丢弃
		next.splice(index > -1 ? index + 1 : next.length, 0, ...items)
	} else {
		next.push(...items)
	}
	return { list: next, values }
}

/**
 * 按 prop 定位并浅合并单个表单项
 * @param list 当前 schema 列表
 * @param params 待合并的 schema 片段
 * @param key 目标表单项 prop
 * @returns 新列表，以及 params.formItemProp.value 显式给出时需要同步写入的数据
 */
export function editSchemaInList(
	list: BaseFormSchema[] = [],
	params: Partial<BaseFormSchema> = {},
	key?: string
): SchemaMutationResult {
	const next = [...(list || [])]
	const values: BaseFormData = {}
	if (!key || !params) return { list: next, values }
	next.forEach((element, index) => {
		if (element?.formItemProp?.prop !== key) return
		next[index] = mergeSchemaItem(element, params)
		if (params.formItemProp && params.formItemProp.value !== undefined) {
			values[key] = params.formItemProp.value
		}
	})
	return { list: next, values }
}

/**
 * 批量版 editSchemaInList：先深拷贝再整体替换，避免改动父级传入的 schema
 * @param list 当前 schema 列表
 * @param items 单项形如 { key, params }
 */
export function editSchemaListInList(list: BaseFormSchema[] = [], items: EditSchemaItem[] = []): SchemaMutationResult {
	const next = deepClone(list || []) as BaseFormSchema[]
	const values: BaseFormData = {}
	if (!items || !items.length) return { list: next, values }
	next.forEach((element, index) => {
		const data = items.find((item) => item.key === element?.formItemProp?.prop)
		if (!data) return
		const params = data.params || {}
		next[index] = mergeSchemaItem(element, params)
		if (params.formItemProp && params.formItemProp.value !== undefined) {
			values[data.key] = params.formItemProp.value
		}
	})
	return { list: next, values }
}

/**
 * 按 prop 移除表单项
 * @param list 当前 schema 列表
 * @param keys 目标表单项 prop（单个或数组）
 * @returns 移除后的新列表
 */
export function removeSchemaFromList(list: BaseFormSchema[] = [], keys?: string | string[]): BaseFormSchema[] {
	const next = [...(list || [])]
	if (!keys) return next
	const targets = Array.isArray(keys) ? keys : [keys]
	targets.forEach((key) => {
		const idx = next.findIndex((el) => el?.formItemProp?.prop === key)
		if (idx > -1) next.splice(idx, 1)
	})
	return next
}
