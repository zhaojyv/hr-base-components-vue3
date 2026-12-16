/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2023-12-01 14:16:31
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 10:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseTable/ColumnRender.ts
 * @Description  : 自定义表格列渲染（Vue3 h 函数组件；由原 ColumnRender.vue 迁移）
 *                 支持必填表头星号、行内预警单元格
 *
 */
import { defineComponent, h, type Component, type PropType, type Slots, type VNode } from 'vue'
import { ElTableColumn } from 'element-plus'
import TableWarning from './src/tableWarning.vue'
import type { TableColumnConfig } from '../../types/business'

/**
 * 统一以宽松组件类型创建列节点：
 * 列配置字段完全动态（宽度、对齐、排序、表头分组等均由页面配置决定），
 * 无法逐个 prop 通过 ElTableColumn 的严格类型检查，这里保留组件对象本身即可。
 */
const Column = ElTableColumn as unknown as Component

/** 单元格作用域（el-table-column default 插槽入参） */
interface CellScope {
	row: Record<string, unknown>
	column: Record<string, unknown>
	$index: number
}

/** 表头作用域（el-table-column header 插槽入参） */
interface HeaderScope {
	column: Record<string, unknown>
	$index: number
}

/** 列 render 函数入参（保留 h / createElement 以兼容页面渲染函数写法） */
interface CellRenderContext {
	row: Record<string, unknown>
	column: TableColumnConfig
	$index: number
	scope: CellScope
	h: typeof h
	createElement: typeof h
}

/** 列 headerRender 函数入参（保留 h / createElement 以兼容表头自定义渲染） */
interface HeaderRenderContext extends HeaderScope {
	h: typeof h
	createElement: typeof h
}

type CellRenderer = (ctx: CellRenderContext) => unknown
type HeaderRenderer = (ctx: HeaderRenderContext) => unknown
/** formatter 保持 Element Plus 标准签名，参数原样透传 */
type ColumnFormatter = (...args: unknown[]) => unknown

/**
 * 组件内部字段：只参与渲染逻辑，透传前必须全部删除，
 * 避免 el-table-column 收到未知 prop（Element Plus 会告警且语义混淆）
 */
const INTERNAL_COLUMN_KEYS = [
	'slot',
	'render',
	'headerRender',
	'formatter',
	'hidden',
	'disabled',
	'noSetColumn',
	'required',
	'warningKey',
	'warningMsgKey',
	'children'
] as const

/** renderColumn 的渲染上下文（由组件 props 归一而来） */
interface RenderOptions {
	parentSlots: Slots
	emptyText: string
	showOverflowTooltip: boolean
	page: number
	rows: number
	childrenKey: string
}

/** 单元格空值判定：null / undefined / 空串统一展示 emptyText */
function isCellEmpty(value: unknown): boolean {
	return value === null || value === undefined || value === ''
}

/** 按 prop 路径取值，支持 a.b.c 形式的嵌套字段 */
function getCellValue(row: Record<string, unknown>, prop?: string): unknown {
	if (!prop || !row) return undefined
	let current: unknown = row
	for (const key of prop.split('.')) {
		if (current === null || current === undefined) return undefined
		current = (current as Record<string, unknown>)[key]
	}
	return current
}

/** 空值替换为组件级 emptyText，其余原样返回 */
function formatCellDisplay(value: unknown, emptyText: string): unknown {
	return isCellEmpty(value) ? emptyText : value
}

/** 生成透传给 el-table-column 的属性：剔除全部内部字段（含调用方自定义的 childrenKey） */
function toColumnProps(column: TableColumnConfig, childrenKey: string): Record<string, unknown> {
	const columnProps: Record<string, unknown> = { ...column }
	INTERNAL_COLUMN_KEYS.forEach((key) => delete columnProps[key])
	delete columnProps[childrenKey]
	return columnProps
}

/** 必填列表头：红色星号 + 标题 */
function renderRequiredHeader(column: TableColumnConfig): VNode {
	return h('div', { class: 'base-table-required' }, [
		h('span', { class: 'base-table-required__star' }, '*'),
		h('span', column.label)
	])
}

/**
 * 解析行内预警文案
 * warningKey 指向行内的预警数组字段（支持 a.b.c 路径）；元素为字符串直接使用，
 * 为对象时取 warningMsgKey（默认 msg）字段，不依赖具体业务数据结构
 */
function getWarningMessages(row: Record<string, unknown>, column: TableColumnConfig): string[] {
	const warningKey = column.warningKey
	if (!warningKey) return []
	const msgKey = column.warningMsgKey || 'msg'
	const raw = getCellValue(row, warningKey)
	const items = Array.isArray(raw) ? raw : raw ? [raw] : []
	return items.reduce<string[]>((messages, item) => {
		const text = typeof item === 'string' ? item : getCellValue(item as Record<string, unknown>, msgKey)
		if (text !== null && text !== undefined && text !== '') messages.push(String(text))
		return messages
	}, [])
}

/**
 * 将插槽 / 渲染函数返回值归一为数组：
 * el-table-column 内部会对 default、header 插槽结果直接调用 .some，返回 undefined 会抛错
 */
function normalizeSlotResult(result: unknown): unknown[] {
	if (Array.isArray(result)) return result
	return result === undefined || result === null ? [] : [result]
}

/**
 * 递归渲染单个列配置为 el-table-column 节点
 * - hidden 列返回 null（不注册列）
 * - selection / expand 直接透传列配置
 * - index 列展示跨页连续序号，默认居中且不显示溢出提示
 * - children 递归渲染子列，构成多级表头
 * - required 列表头渲染红色星号（headerRender 优先）
 * - 单元格内容优先级：行内预警 > 父组件具名插槽 > render > formatter；无自定义内容时由 formatter 兜底空文本
 * @param column 列配置
 * @param options 渲染上下文（插槽、空文本、分页信息等）
 * @param key 子列 vnode key（默认使用列 prop 或下标）
 */
function renderColumn(column: TableColumnConfig, options: RenderOptions, key?: string | number): VNode | null {
	const { parentSlots, emptyText, showOverflowTooltip, page, rows, childrenKey } = options

	if (column.hidden) return null

	// 特殊类型列（多选 / 展开），直接透传（内部字段同样剔除）
	if (column.type === 'selection' || column.type === 'expand') {
		return h(Column, toColumnProps(column, childrenKey))
	}

	// 索引列：序号跨页连续，宽度缺省 70，默认居中
	if (column.type === 'index') {
		const indexWidth = column.width || column.minWidth || 70
		return h(
			Column,
			{
				...toColumnProps(column, childrenKey),
				width: indexWidth,
				minWidth: indexWidth,
				align: column.align || 'center',
				showOverflowTooltip: false,
				key
			},
			{
				default: (scope: CellScope) => normalizeSlotResult(String(scope.$index + 1 + (page - 1) * rows))
			}
		)
	}

	// 内部渲染函数先取出，属性透传时统一删除内部字段
	const renderFn: CellRenderer | undefined = column.render
	const headerRenderFn: HeaderRenderer | undefined = column.headerRender
	const formatterFn: ColumnFormatter | undefined = column.formatter
	const colProps = toColumnProps(column, childrenKey)

	// 多级表头：子列递归渲染为 el-table-column 节点（Element Plus 按组件名收集子列，不能包一层自定义组件）
	const childColumns = column[childrenKey || 'children'] as TableColumnConfig[] | undefined
	if (childColumns && childColumns.length) {
		const groupSlots: Record<string, unknown> = {
			default: () =>
				childColumns
					.map((child, childIndex) => renderColumn(child, options, child.prop || childIndex))
					.filter((node): node is VNode => node !== null)
		}
		if (column.required) groupSlots.header = (): VNode[] => [renderRequiredHeader(column)]
		return h(
			Column,
			{
				...colProps,
				showOverflowTooltip: true,
				key
			},
			groupSlots
		)
	}

	const parentSlot = column.prop ? parentSlots[column.prop] : undefined
	const hasCustomContent = !!(parentSlot || column.slot || renderFn || formatterFn || column.warningKey)

	const columnSlots: Record<string, unknown> = {}

	if (hasCustomContent) {
		columnSlots.default = (scope: CellScope): unknown[] => {
			// 预警优先于其它内容：该行有预警时必须把图标展示出来，不能被插槽 / formatter 吞掉
			const warningMessages = getWarningMessages(scope.row, column)
			if (warningMessages.length) {
				return [
					h(TableWarning, {
						messages: warningMessages,
						text: getCellValue(scope.row, column.prop),
						emptyText
					})
				]
			}
			// 优先级 1: 父组件具名插槽（每次渲染时实时读取，保证插槽内容随父组件状态更新）
			const slot = column.prop ? parentSlots[column.prop] : undefined
			if (slot) {
				return normalizeSlotResult(slot({ scope, row: scope.row, index: scope.$index }))
			}
			// 优先级 2: render 函数（支持页面内手写渲染函数）
			if (renderFn) {
				return normalizeSlotResult(
					renderFn({
						row: scope.row,
						column,
						$index: scope.$index,
						scope,
						h,
						createElement: h
					})
				)
			}
			// 优先级 3: formatter（Element Plus 标准签名）
			if (formatterFn) {
				const cellValue = getCellValue(scope.row, column.prop)
				const result = formatterFn(scope.row, scope.column, cellValue, scope.$index)
				return normalizeSlotResult(formatCellDisplay(result, emptyText))
			}
			// 仅声明了 warningKey 的列：本行无预警时按普通单元格规则展示原值
			if (column.warningKey) {
				return normalizeSlotResult(formatCellDisplay(getCellValue(scope.row, column.prop), emptyText))
			}
			// 兜底：页面声明了 slot 但未提供对应具名插槽时，返回空数组交由表格默认渲染
			return []
		}
	} else if (column.prop) {
		// 无自定义内容：用 formatter 统一空格展示 emptyText
		colProps.formatter = (row: Record<string, unknown>, _col: unknown, cellValue: unknown) =>
			formatCellDisplay(cellValue, emptyText)
	}

	if (headerRenderFn) {
		columnSlots.header = (scope: HeaderScope): unknown[] =>
			normalizeSlotResult(headerRenderFn({ ...scope, h, createElement: h }))
	} else if (column.required) {
		columnSlots.header = (): VNode[] => [renderRequiredHeader(column)]
	}

	return h(
		Column,
		{
			...colProps,
			key,
			align: column.align || 'center',
			minWidth: column.minWidth || column.width || 100,
			// 溢出提示：除操作列（action / operate，避免截断按钮）外全部默认开启（含插槽/formatter 自定义内容列）；列级 showOverflowTooltip 显式配置优先
			showOverflowTooltip:
				column.showOverflowTooltip !== undefined
					? Boolean(column.showOverflowTooltip)
					: column.prop !== 'action' && column.prop !== 'operate' && showOverflowTooltip !== false
		},
		Object.keys(columnSlots).length ? columnSlots : undefined
	)
}

/**
 * 列渲染组件
 * 说明：纯 render 逻辑无法用 <script setup> 直接返回渲染函数，
 * 故迁移为 .ts 文件，用 defineComponent + setup 返回 render，并以 slots 对象替代 Vue2 scopedSlots。
 */
export default defineComponent({
	name: 'ColumnRender',
	props: {
		column: {
			type: Object as PropType<TableColumnConfig>,
			required: true
		},
		parentSlots: {
			type: Object as PropType<Slots>,
			default: () => ({})
		},
		emptyText: {
			type: String,
			default: '-'
		},
		showOverflowTooltip: {
			type: Boolean,
			default: true
		},
		page: {
			type: Number,
			default: 1
		},
		rows: {
			type: Number,
			default: 20
		},
		childrenKey: {
			type: String,
			default: 'children'
		}
	},
	setup(props) {
		return () =>
			renderColumn(props.column, {
				parentSlots: props.parentSlots,
				emptyText: props.emptyText,
				showOverflowTooltip: props.showOverflowTooltip,
				page: props.page,
				rows: props.rows,
				childrenKey: props.childrenKey
			})
	}
})
