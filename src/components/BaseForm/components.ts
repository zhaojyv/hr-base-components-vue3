/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2023-12-01 09:23:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-12 10:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseForm/components.ts
 * @Description  : BaseForm 组件白名单（短名 + Element Plus 组件的 El 前缀别名）与 schema 类型定义
 *
 */
import type { Component } from 'vue'
import {
	ElAutocomplete as Autocomplete,
	ElInput as Input,
	ElInputNumber as InputNumber,
	ElRadioGroup as RadioGroup,
	ElCheckboxGroup as CheckboxGroup,
	ElSwitch as Switch,
	ElDatePicker as DatePicker,
	ElTimeSelect as TimeSelect,
	ElTimePicker as TimePicker,
	ElRate as Rate,
	ElCascader as Cascader,
	ElColorPicker as ColorPicker,
	ElCalendar as Calendar,
	ElTree as Tree,
	ElSlider as Slider,
	ElTransfer as Transfer,
	ElCheckTag as CheckTag
} from 'element-plus'
import Select from './components/select.vue'
import SelectV2 from './components/selectV2.vue'
import RemoteSelect from './components/remoteSelect.vue'
import Money from './components/money.vue'
import BaseInputNumber from '../BaseInputNumber/index.vue'

/**
 * 单个表单项的 schema 配置，分三层（与 formItem.vue 的渲染约定一致）：
 * - 根级：component / hidden / slot / col / disabled / listeners
 * - formItemProp：原样透传给 el-form-item，prop 同时是取值键与插槽名
 * - componentProp：原样透传给具体输入组件
 */
export interface BaseFormSchema {
	/** 组件白名单 key（见下方 components 映射），缺省回落 el-input */
	component?: string
	/** 整项显隐：false 时该表单项不渲染 */
	hidden?: boolean
	/** 标记该项使用具名插槽（插槽名 = formItemProp.prop） */
	slot?: boolean
	/** 该项 el-col 栅格配置，优先于表单级 col */
	col?: Record<string, unknown>
	/** 控件根级禁用（与 componentProp.disabled 取「或」，任一处为 true 即禁用） */
	disabled?: boolean
	/** 透传给控件的监听器集合，如 { input: fn } */
	listeners?: Record<string, (event: unknown) => void>
	/** 透传给 el-form-item 的属性集合 */
	formItemProp?: {
		/** 取值键 / el-form-item 的 prop / 插槽名 */
		prop?: string
		/** schema 默认值（绑定对象中存在同名键且有值时以绑定值为准） */
		value?: unknown
		[key: string]: unknown
	}
	/** 透传给具体输入组件的属性集合 */
	componentProp?: Record<string, unknown>
	[key: string]: unknown
}

/** BaseForm 表单数据：键为 formItemProp.prop */
export type BaseFormData = Record<string, unknown>

/** editSchemaList 入参单项：按 key（即 prop）定位并合并 params */
export interface EditSchemaItem {
	key: string
	params?: Partial<BaseFormSchema>
}

/**
 * Element Plus 字段组件白名单：短名与 El 前缀别名（ElInput / ElDatePicker 等）共用同一实现。
 * 只收录能独立作为表单项的组件——Radio / Checkbox / Option / Button 等需要父容器挂载的子项不在其中
 */
const elementComponents: Record<string, Component> = {
	Autocomplete,
	Input,
	InputNumber,
	RadioGroup,
	CheckboxGroup,
	Switch,
	DatePicker,
	TimeSelect,
	TimePicker,
	Rate,
	Cascader,
	ColorPicker,
	Calendar,
	Tree,
	Slider,
	Transfer,
	CheckTag
}

/** 组件库自有包装：ElSelect 为推荐写法手动注册（与 Select 同实现），其余不生成 El 前缀别名 */
const customComponents: Record<string, Component> = {
	Number: BaseInputNumber,
	Money,
	/** 推荐写法 ElSelect（与 Element Plus 命名一致）；保留 Select 兼容存量配置 */
	ElSelect: Select,
	Select,
	SelectV2,
	RemoteSelect
}

/**
 * 组件白名单：schema 中的 component 字段按 key 命中。
 * 命中时渲染对应控件；未命中时开发期对该 key 告警一次（同一 key 不重复刷屏）并回退 el-input；
 * component 缺省（未配置）时同样回落 el-input
 */
const components: Record<string, Component> = { ...elementComponents, ...customComponents }

// El 前缀别名只为真实 Element Plus 字段组件生成；自有包装不生成（ElSelect 在 customComponents 中手动注册，与 Select 指向同一实现）
Object.keys(elementComponents).forEach((key) => {
	const alias = `El${key}`
	if (!components[alias]) components[alias] = elementComponents[key]
})

export default components
