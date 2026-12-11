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

/**
 * 表格列配置
 * 内部字段（hidden / disabled / noSetColumn / slot / render / headerRender / formatter /
 * required / warningKey / warningMsgKey / children）显式声明，便于组件与页面共享类型；
 * 其余字段通过索引签名透传给 el-table-column（如 sortable、className、selectable）
 */
export interface TableColumnConfig {
	type?: string
	label?: string
	prop?: string
	width?: number | string
	minWidth?: number | string
	fixed?: string | boolean
	align?: string
	selectable?: (row: Record<string, unknown>, index: number) => boolean
	/** Element Plus 标准 formatter；返回空值时由组件替换为 emptyText */
	formatter?: (...args: unknown[]) => unknown
	/** 是否隐藏该列（列设置内部标记，不渲染也不透传） */
	hidden?: boolean
	/** 是否禁用（列设置面板中不可勾选） */
	disabled?: boolean
	/** 锁定列：列设置面板中始终勾选且不可取消 */
	noSetColumn?: boolean
	/** 标记该列使用父组件同名具名插槽渲染单元格 */
	slot?: boolean
	/** 自定义单元格渲染函数（入参结构见 ColumnRender 的 CellRenderContext） */
	render?: (...args: unknown[]) => unknown
	/** 自定义表头渲染函数（入参结构见 ColumnRender 的 HeaderRenderContext） */
	headerRender?: (...args: unknown[]) => unknown
	/** 表头渲染红色必填星号（headerRender 优先） */
	required?: boolean
	/** 行内预警数组字段（支持 a.b.c 路径） */
	warningKey?: string
	/** 预警项为对象时的文案字段，默认 msg */
	warningMsgKey?: string
	/** 子列（多级表头） */
	children?: TableColumnConfig[]
	[key: string]: unknown
}
