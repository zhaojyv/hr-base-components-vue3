/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 14:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 14:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseOrgTree/utils.ts
 * @Description  : 组织架构树纯逻辑（接口数据有效性判定、勾选节点收集、提交载荷构造）
 */

/** 组织树节点 */
export interface OrgTreeNode {
	orgCode: string
	orgName: string
	childList?: OrgTreeNode[]
	[key: string]: unknown
}

/** el-tree 节点实例中本组件访问的字段 */
export interface TreeChildNode {
	checked?: boolean
	indeterminate?: boolean
	childNodes?: TreeChildNode[]
	data: OrgTreeNode
}

/** el-tree 实例暴露的 API 子集 */
export interface TreeInstance {
	filter: (value: string) => void
	setCheckedKeys: (keys: Array<string | number>) => void
	root?: TreeChildNode
}

/** 勾选事件回调载荷 */
export interface CheckedInfo {
	checkedKeys: Array<string | number>
}

/** 已选组织的回填数据 */
export interface SelectedOrgPayload {
	orgCodeList?: string[]
	orgNameList?: string
}

/** 提交载荷：组织编码、名称文案（顿号分隔）与完整节点 */
export interface OrgTreeSubmitPayload {
	codes: string[]
	names: string
	nodes: OrgTreeNode[]
}

/**
 * 判断首选接口返回的组织树是否可用
 * @param res 接口响应
 * @returns 是否存在有效根节点（空树、仅一个无子节点的 STATISTICS_ROOT 均视为不可用）
 */
export function isValidTreeData(res?: { data?: Array<{ orgCode?: string; childList?: OrgTreeNode[] }> }): boolean {
	return Boolean(
		res &&
		res.data &&
		res.data.length > 0 &&
		res.data[0] &&
		!(res.data[0].orgCode === 'STATISTICS_ROOT' && (res.data[0].childList || []).length === 0)
	)
}

/**
 * 收集勾选节点：勾选节点直接收集，半选节点继续下钻
 * checkStrictly 模式下父子不联动，祖先不是半选态，因此所有未勾选分支都要下钻才能找到已勾选的子节点
 * @param tree el-tree 实例
 * @param checkStrictly 是否父子不关联模式（与 el-tree check-strictly 对齐）
 * @returns 勾选的组织数据
 */
export function getSelectedNodes(tree?: TreeInstance | null, checkStrictly = false): OrgTreeNode[] {
	const checkedNodes: OrgTreeNode[] = []
	const traverse = (node: TreeInstance | TreeChildNode): void => {
		const rootNode = (node as TreeInstance).root
		const childNodes = rootNode ? rootNode.childNodes : (node as TreeChildNode).childNodes
		const list = childNodes || []
		list.forEach((child) => {
			if (child.checked) {
				checkedNodes.push(child.data)
				return
			}
			// 半选节点下钻（级联模式）；严格模式下未勾选节点也可能含有已勾选的后代，同样下钻
			if (child.indeterminate || checkStrictly) {
				traverse(child)
			}
		})
	}
	tree && traverse(tree)
	return checkedNodes
}

/** 由选中节点构造提交载荷（codes / names / nodes） */
export function buildOrgTreeSubmitPayload(nodes: OrgTreeNode[]): OrgTreeSubmitPayload {
	return {
		codes: nodes.map((node) => node.orgCode),
		names: nodes.map((node) => node.orgName).join('、'),
		nodes
	}
}
