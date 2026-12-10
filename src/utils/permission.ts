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

/**
 * 按原 BaseAuth 规则判定：type 1/3 任一满足，type 2 全部满足
 * @param menuList 权限树，缺省为空数组（权限未加载时直接判定为无权限，不抛错）
 * @param systemCode 当前系统标识（传入时限定只匹配本系统节点；不传则不区分系统）
 * @param options 权限标识列表 + 匹配模式 + 匹配字段
 */
export function checkPermissionCodes(
	menuList: PermissionNode[] = [],
	systemCode: string | undefined,
	options: HasPermissionOptions
): boolean {
	if (!options.codes || options.codes.length === 0) return false
	const matchField = options.matchType === 'code' ? 'permissionCode' : 'permissionUrl'
	const matched = (code: string) => hasPermissionInNodes(menuList, systemCode, code, matchField)
	if (options.type == 1 || options.type == 3) return options.codes.some(matched)
	if (options.type == 2) return options.codes.every(matched)
	return false
}
