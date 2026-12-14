/*
 * @Description  : 权限树匹配工具（BaseAuth 内部复用，同时导出供宿主在组件外判定）
 */

import type { HasPermissionOptions } from '../types/adapters'

/** 权限树节点（接口返回结构：systemCode 限定系统，children 为分组/子节点） */
export interface PermissionNode {
	systemCode?: string
	permissionUrl?: string
	permissionCode?: string
	children?: PermissionNode[]
}

/** 单权限在树中匹配：systemCode 传入时仅匹配本系统节点，children 始终递归 */
function hasPermissionInNodes(
	menuList: PermissionNode[],
	systemCode: string | undefined,
	permission: string,
	matchField: 'permissionUrl' | 'permissionCode'
): boolean {
	return menuList.some((child) => {
		const systemMatched = systemCode === undefined || child.systemCode === systemCode
		if (systemMatched && child[matchField] === permission) {
			return true
		}
		if (child.children && child.children.length > 0) {
			return hasPermissionInNodes(child.children, systemCode, permission, matchField)
		}
		return false
	})
}

/** 权限树是否按系统分层（存在任一节点声明 systemCode 字段） */
function hasSystemCodeField(menuList: PermissionNode[]): boolean {
	return menuList.some((node) => {
		if (node.systemCode !== undefined) return true
		return node.children && node.children.length > 0 ? hasSystemCodeField(node.children) : false
	})
}

/** 缺少 systemCode 字段的告警是否已输出（同一页面多实例不重复刷屏） */
let warnedMissingSystemCode = false
/** 严格模式下缺少 systemCode 字段的告警是否已输出 */
let warnedStrictMissingSystemCode = false

/**
 * 解析实际生效的系统过滤条件
 * - 树按系统分层：按传入 systemCode 严格过滤
 * - 树无任何 systemCode 字段：
 *   - 默认（兼容存量）降级为不过滤并告警，避免整棵树按钮被静默隐藏（通常是宿主权限树结构未按系统分层）
 *   - strict=true 时判定为不可匹配（fail-close），防止多系统权限混树越权展示
 * @param menuList 权限树
 * @param systemCode 调用方传入的系统标识
 * @param strict 严格模式：树缺少 systemCode 字段时不降级
 * @returns 生效的 systemCode；undefined 表示不过滤；null 表示严格模式下不可匹配
 */
function resolveSystemCodeFilter(
	menuList: PermissionNode[],
	systemCode?: string,
	strict = false
): string | undefined | null {
	if (systemCode === undefined) return undefined
	if (hasSystemCodeField(menuList)) return systemCode
	if (strict) {
		if (!warnedStrictMissingSystemCode) {
			warnedStrictMissingSystemCode = true
			console.warn(
				'[hr-base-components-vue3] 严格模式下权限树未提供 systemCode 字段，已按无权限处理（fail-close）'
			)
		}
		return null
	}
	if (!warnedMissingSystemCode) {
		warnedMissingSystemCode = true
		console.warn(
			'[hr-base-components-vue3] 权限树未提供 systemCode 字段，已忽略 systemCode 过滤条件（可传 strictSystemCode 改为 fail-close）'
		)
	}
	return undefined
}

/**
 * 按原 BaseAuth 规则判定：type 1/3 任一满足，type 2 全部满足
 * @param menuList 权限树，缺省为空数组（权限未加载时直接判定为无权限，不抛错）
 * @param systemCode 当前系统标识（传入时限定只匹配本系统节点；不传则不区分系统；
 *                   传入但树中无任何 systemCode 字段时默认降级为不过滤并告警，
 *                   options.strictSystemCode=true 时改为 fail-close 一律不通过）
 * @param options 权限标识列表 + 匹配模式 + 匹配字段 + 严格系统隔离开关
 */
export function checkPermissionCodes(
	menuList: PermissionNode[] = [],
	systemCode: string | undefined,
	options: HasPermissionOptions
): boolean {
	if (!options.codes || options.codes.length === 0) return false
	const matchField = options.matchType === 'code' ? 'permissionCode' : 'permissionUrl'
	const effectiveSystemCode = resolveSystemCodeFilter(menuList, systemCode, options.strictSystemCode === true)
	// 严格模式下树缺少 systemCode 字段：无法确认权限归属，一律按无权限处理（fail-close）
	if (effectiveSystemCode === null) return false
	const matched = (code: string) => hasPermissionInNodes(menuList, effectiveSystemCode, code, matchField)
	if (options.type == 1 || options.type == 3) return options.codes.some(matched)
	if (options.type == 2) return options.codes.every(matched)
	return false
}
