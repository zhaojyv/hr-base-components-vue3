/*
 * @Description  : 业务页面搜索表单 / 表格列配置的公共类型（自源项目 types/business.d.ts 收敛为模块化导出，仅保留组件使用的 2 个类型）
 */

/** 搜索表单单项配置 */
export interface SearchSchemaItem {
	component?: string
	formItemProp?: Record<string, unknown>
	componentProp?: Record<string, unknown>
	slot?: boolean
	hidden?: boolean | ((state?: Record<string, unknown>) => boolean)
	[key: string]: unknown
}

/** 表格列配置（精简字段） */
export interface TableColumnConfig {
	type?: string
	label?: string
	prop?: string
	width?: number | string
	minWidth?: number | string
	fixed?: string | boolean
	align?: string
	selectable?: (row: Record<string, unknown>, index: number) => boolean
	formatter?: (...args: unknown[]) => unknown
	[key: string]: unknown
}
