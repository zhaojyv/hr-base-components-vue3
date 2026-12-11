/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 10:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseTable/columnsSetting.ts
 * @Description  : 表格列显隐设置（预设 / 缓存 / 锁定列），供 BaseTable 与 tableSetting.vue 共用
 *
 */
import type { TableColumnConfig } from '../../types/business'
import { deepClone } from '../../utils'

/** 列显隐预设：simple 最简（同时锁定为不可取消），default 默认显示，其余键忽略 */
export interface TableSettingPreset {
	default?: string[]
	simple?: string[]
	[key: string]: unknown
}

/** 设置抽屉中的一组预设按钮 */
export interface SettingGroup {
	name: string
	prop: string
	list: string[]
}

/** 取子列（列配置字段动态，统一用 children 传递多级表头） */
function getChildren(column: TableColumnConfig): TableColumnConfig[] | undefined {
	const children = column.children as TableColumnConfig[] | undefined
	return children && children.length ? children : undefined
}

/** 收集列 prop（含子列；selection / index / expand 等特殊列没有 prop，自然跳过） */
export function collectColumnProps(list: TableColumnConfig[]): string[] {
	const keys: string[] = []
	list.forEach((item) => {
		if (item.prop) keys.push(item.prop)
		const children = getChildren(item)
		if (children) keys.push(...collectColumnProps(children))
	})
	return keys
}

/** 汇总设置抽屉的预设分组；all 由当前列自动生成，方便「全部」一键恢复 */
export function buildSettingGroups(columns: TableColumnConfig[], setting: TableSettingPreset): SettingGroup[] {
	const presetMap: Record<string, string[]> = {
		simple: setting?.simple || [],
		default: setting?.default || [],
		all: collectColumnProps(columns)
	}
	const nameMap: Record<string, string> = { simple: '最简', default: '默认', all: '全部' }
	return Object.keys(presetMap)
		.filter((prop) => presetMap[prop].length > 0)
		.map((prop) => ({ name: nameMap[prop], prop, list: [...presetMap[prop]] }))
}

/** 收集标记为隐藏的底层列 prop（缓存里存的是完整列配置，读取时只取显隐标记） */
function collectHiddenProps(list: TableColumnConfig[]): Set<string> {
	const hidden = new Set<string>()
	list.forEach((item) => {
		const children = getChildren(item)
		if (children) {
			collectHiddenProps(children).forEach((prop) => hidden.add(prop))
			return
		}
		if (item.prop && item.hidden === true) hidden.add(item.prop)
	})
	return hidden
}

/**
 * 把显隐与锁定标记写进列配置副本
 * 分组列（有 children）不改 hidden：隐藏分组会让整组消失，显隐只落到底层列
 * @param list 列配置（调用方保证已是副本）
 * @param hidden 需要隐藏的底层列 prop
 * @param locked 强制显示且设置面板不可取消的列 prop
 */
function applyVisibility(list: TableColumnConfig[], hidden: Set<string>, locked: string[]): TableColumnConfig[] {
	return list.map((item) => {
		const next: TableColumnConfig = { ...item }
		const children = getChildren(item)
		if (children) {
			next.children = applyVisibility(children, hidden, locked)
			return next
		}
		if (next.prop) {
			const isLocked = locked.includes(next.prop)
			next.hidden = isLocked ? false : hidden.has(next.prop)
			next.disabled = isLocked
			next.noSetColumn = isLocked
		}
		return next
	})
}

/** 缓存是否仍匹配当前列结构：按 prop 顺序比较，列增删改后回落到预设，避免新列被旧缓存隐藏 */
function sameColumnProps(cached: TableColumnConfig[], columns: TableColumnConfig[]): boolean {
	const cachedProps = collectColumnProps(cached)
	const currentProps = collectColumnProps(columns)
	return (
		cachedProps.length === currentProps.length && cachedProps.every((prop, index) => prop === currentProps[index])
	)
}

/**
 * 读取列设置缓存
 * @param storageKey 调用方传入的 localStorage 键；为空表示不持久化
 */
export function readColumnCache(storageKey: string): TableColumnConfig[] | null {
	if (!storageKey || typeof localStorage === 'undefined') return null
	try {
		const raw = localStorage.getItem(storageKey)
		if (!raw) return null
		const parsed: unknown = JSON.parse(raw)
		return Array.isArray(parsed) ? (parsed as TableColumnConfig[]) : null
	} catch (error) {
		// 缓存被外部写坏时按无缓存处理，不能因缓存异常导致表格整体渲染失败
		console.warn('[BaseTable] 列设置缓存解析失败', error)
		return null
	}
}

/**
 * 写入列设置缓存
 * @param storageKey 调用方传入的 localStorage 键；为空表示不持久化
 */
export function writeColumnCache(storageKey: string, columns: TableColumnConfig[]): void {
	if (!storageKey || typeof localStorage === 'undefined') return
	try {
		localStorage.setItem(storageKey, JSON.stringify(columns))
	} catch (error) {
		// 隐私模式 / 配额超限：写入失败不影响本次显隐，仅记录
		console.warn('[BaseTable] 列设置缓存写入失败', error)
	}
}

/**
 * 计算真正参与渲染的列配置
 * - 未开启列设置：直接返回列配置副本，保持 columns 变化即重渲染
 * - 开启列设置：优先命中 storageKey 缓存；缓存与当前列结构不一致时回落预设并覆盖缓存
 * @param columns 调用方列配置
 * @param setting 预设（simple / default）
 * @param showColumnsSetting 是否开启列设置
 * @param storageKey 调用方传入的 localStorage 键（禁止组件内部拼 userCode / 路由）
 */
export function resolveColumns(
	columns: TableColumnConfig[],
	setting: TableSettingPreset,
	showColumnsSetting: boolean,
	storageKey: string
): TableColumnConfig[] {
	if (!showColumnsSetting) return deepClone(columns)
	const visible = setting?.default?.length ? setting.default : collectColumnProps(columns)
	const locked = setting?.simple?.length ? setting.simple : setting?.default?.length ? setting.default : []
	const cached = readColumnCache(storageKey)
	// 缓存命中时只取显隐标记，列定义仍用当前配置：JSON 缓存不带 render / formatter 等函数
	if (cached && sameColumnProps(cached, columns)) {
		return applyVisibility(deepClone(columns), collectHiddenProps(cached), locked)
	}
	const hidden = new Set(collectColumnProps(columns).filter((prop) => !visible.includes(prop)))
	const next = applyVisibility(deepClone(columns), hidden, locked)
	writeColumnCache(storageKey, next)
	return next
}
