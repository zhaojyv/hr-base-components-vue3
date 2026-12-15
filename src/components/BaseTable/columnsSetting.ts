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
	/** 列设置缓存标识：拼接到 userCode_routePath 之后（与旧版 BaseTable setting.id 一致） */
	id?: string
	[key: string]: unknown
}

/** 读取当前登录用户工号（沿用宿主 system-userInfo 会话约定）；存储访问异常（沙箱 iframe / 禁用存储）统一回落空串 */
function getCurrentUserCode(): string {
	try {
		if (typeof sessionStorage === 'undefined') return ''
		const raw = sessionStorage.getItem('system-userInfo')
		if (!raw) return ''
		const parsed = JSON.parse(raw)
		return parsed && typeof parsed.userCode === 'string' ? parsed.userCode : ''
	} catch {
		return ''
	}
}

/**
 * 生成列设置 localStorage 键（沿用原 hr-performance-front BaseTable 规则）：
 * `${userCode}_${route.path}${settingId ? '_' + settingId : ''}`
 * @param routePath 当前路由 path
 * @param settingId 列设置标识后缀（缺省取 setting.id）
 */
export function buildColumnStorageKey(routePath = '', settingId = ''): string {
	const userCode = getCurrentUserCode()
	// 工号与路由均不可用时不生成退化键（如 "_"），回落为空键即不持久化
	if (!userCode && !routePath) return ''
	return `${userCode}_${routePath}${settingId ? `_${settingId}` : ''}`
}

/** 设置抽屉中的一组预设按钮 */
export interface SettingGroup {
	name: string
	prop: string
	list: string[]
}

/** 取子列（列配置字段动态，统一用 children 传递多级表头） */
function getChildren(column: TableColumnConfig): TableColumnConfig[] | undefined {
	const children = column.children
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

/**
 * 缓存 props 序列与当前列是否一致：列增删改后回落到预设，避免旧缓存把新列隐藏或让失效项残留
 * @param cachedProps 缓存原文中的 prop 序列
 * @param currentProps 当前列 prop 序列
 */
function sameColumnProps(cachedProps: string[], currentProps: string[]): boolean {
	return (
		cachedProps.length === currentProps.length && cachedProps.every((prop, index) => prop === currentProps[index])
	)
}

/**
 * 收集缓存中的显隐标记：只接受「prop 为非空字符串 + hidden 为布尔」的项
 * 其余键 / 类型（字符串 "true"、数字、null 等）一律忽略
 */
function collectCachedHidden(parsed: unknown): Map<string, boolean> {
	const hidden = new Map<string, boolean>()
	const walk = (list: unknown): void => {
		if (!Array.isArray(list)) return
		list.forEach((entry) => {
			if (!entry || typeof entry !== 'object') return
			const item = entry as Record<string, unknown>
			if (Array.isArray(item.children)) walk(item.children)
			if (typeof item.prop === 'string' && item.prop && typeof item.hidden === 'boolean') {
				hidden.set(item.prop, item.hidden)
			}
		})
	}
	walk(parsed)
	return hidden
}

/**
 * 白名单净化缓存：只保留与当前列 prop 集合匹配的显隐项
 * 外部写入的脏数据（未知列、错误类型、被篡改的字段）全部丢弃，最坏情况只是回落预设，不影响渲染
 * @param parsed 缓存解析结果（未知结构）
 * @param columns 当前列配置
 */
export function sanitizeColumnCache(parsed: unknown, columns: TableColumnConfig[]): TableColumnConfig[] | null {
	const cachedHidden = collectCachedHidden(parsed)
	if (!cachedHidden.size) return null
	let matched = false
	// 保留当前列树结构（多级表头不能拍平），只把缓存中的 hidden 标记合并到匹配的叶子列
	const applyHidden = (list: TableColumnConfig[]): TableColumnConfig[] =>
		list.map((item) => {
			const children = item.children as TableColumnConfig[] | undefined
			if (children && children.length) {
				return { ...item, children: applyHidden(children) }
			}
			if (item.prop && cachedHidden.has(item.prop)) {
				matched = true
				return { ...item, hidden: cachedHidden.get(item.prop) === true }
			}
			return { ...item }
		})
	const sanitized = applyHidden(columns)
	return matched ? sanitized : null
}

/**
 * 收集缓存原文中的 prop 序列（含子列），只接受非空字符串 prop
 * @param parsed 缓存解析结果（未知结构）
 */
function collectCachedProps(parsed: unknown): string[] {
	const keys: string[] = []
	const walk = (list: unknown): void => {
		if (!Array.isArray(list)) return
		list.forEach((entry) => {
			if (!entry || typeof entry !== 'object') return
			const item = entry as Record<string, unknown>
			if (typeof item.prop === 'string' && item.prop) keys.push(item.prop)
			if (Array.isArray(item.children)) walk(item.children)
		})
	}
	walk(parsed)
	return keys
}

/** 列设置缓存读取结果：净化后的列配置 + 缓存原文的 prop 序列（用于结构变化判定） */
export interface ColumnCacheResult {
	/** 与当前列结构合并显隐后的列配置 */
	columns: TableColumnConfig[]
	/** 缓存原文中的 prop 序列（列增删改名后与当前列不一致） */
	cachedProps: string[]
}

/**
 * 读取列设置缓存（已按当前列白名单净化）
 * @param storageKey BaseTable 生成的完整 localStorage 键
 * @param columns 当前列配置：用于过滤掉已不存在的列与脏数据
 */
export function readColumnCache(storageKey: string, columns: TableColumnConfig[]): ColumnCacheResult | null {
	if (!storageKey) return null
	try {
		if (typeof localStorage === 'undefined') return null
		const raw = localStorage.getItem(storageKey)
		if (!raw) return null
		const parsed = JSON.parse(raw)
		const sanitized = sanitizeColumnCache(parsed, columns)
		if (!sanitized) return null
		return { columns: sanitized, cachedProps: collectCachedProps(parsed) }
	} catch (error) {
		// 缓存被外部写坏时按无缓存处理，不能因缓存异常导致表格整体渲染失败
		console.warn('[BaseTable] 列设置缓存解析失败', error)
		return null
	}
}

/**
 * 写入列设置缓存
 * @param storageKey BaseTable 生成的完整 localStorage 键
 */
export function writeColumnCache(storageKey: string, columns: TableColumnConfig[]): void {
	if (!storageKey) return
	try {
		if (typeof localStorage === 'undefined') return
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
 * @param storageKey BaseTable 生成的完整 localStorage 键（userCode_routePath[_标识]）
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
	const currentProps = collectColumnProps(columns)
	const cached = readColumnCache(storageKey, columns)
	// 缓存命中且列结构未变时只取显隐标记，列定义仍用当前配置：JSON 缓存不带 render / formatter 等函数
	if (cached && sameColumnProps(cached.cachedProps, currentProps)) {
		return applyVisibility(deepClone(columns), collectHiddenProps(cached.columns), locked)
	}
	// 无缓存或列结构已变化（列增删改名）：回落预设并覆盖缓存，避免旧显隐长期残留
	const hidden = new Set(currentProps.filter((prop) => !visible.includes(prop)))
	const next = applyVisibility(deepClone(columns), hidden, locked)
	writeColumnCache(storageKey, next)
	return next
}
