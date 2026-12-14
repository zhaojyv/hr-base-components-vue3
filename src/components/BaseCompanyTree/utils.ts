/**
 * 公司组织树纯逻辑
 * ------------------------------------------------------------------
 * 从 BaseCompanyTree/index.vue 抽离，便于单元测试与复用：
 * 公司节点禁选标记、默认展开层级、勾选部门收集、提交载荷构造。
 */

/** 组织类型：1 公司（不可选，只能选到部门） */
export const ORG_TYPE_COMPANY = 1

/** 公司组织树节点 */
export interface CompanyTreeNode {
	pkOrgId: string
	orgName: string
	orgType?: number
	childList?: CompanyTreeNode[]
	disabled?: boolean
	[key: string]: unknown
}

/** el-tree 节点实例中本组件访问的字段 */
export interface TreeChildNode {
	checked?: boolean
	indeterminate?: boolean
	childNodes?: TreeChildNode[]
	data: CompanyTreeNode
}

/** el-tree 实例暴露的 API 子集 */
export interface TreeInstance {
	filter: (value: string) => void
	setCheckedKeys: (keys: string[]) => void
	root?: TreeChildNode
	store?: { nodesMap?: Record<string, { expand: () => void }> }
}

/** 提交载荷：选中部门主键、名称文案（顿号分隔）与完整节点 */
export interface CompanyTreeSubmitPayload {
	codes: string[]
	names: string
	nodes: CompanyTreeNode[]
}

/**
 * 标记节点可选性：公司节点禁用，部门节点可选
 * @returns 带 disabled 标记的节点数组（不修改接口原始数据）
 */
export function markCompanyDisabled(nodes?: CompanyTreeNode[]): CompanyTreeNode[] {
	if (!Array.isArray(nodes)) return []
	return nodes.map((node) => ({
		...node,
		disabled: node.orgType === ORG_TYPE_COMPANY,
		childList: markCompanyDisabled(node.childList)
	}))
}

/**
 * 默认展开前两级有子节点的组织
 * @param depth 当前层级（从 0 开始）
 */
export function getExpandedKeys(nodes: CompanyTreeNode[], depth = 0, keys: string[] = []): string[] {
	if (!Array.isArray(nodes)) return keys
	nodes.forEach((node) => {
		if (!node.childList || !node.childList.length) return
		keys.push(node.pkOrgId)
		if (depth < 1) getExpandedKeys(node.childList, depth + 1, keys)
	})
	return keys
}

/**
 * 递归收集勾选的部门（只取最上层被勾选的部门，其下级由该部门代表）
 * 公司节点不可选：勾选其下全部部门时 el-tree 会把公司节点也置为整选，
 * 此时必须跳过公司节点继续向下收集，否则会得到空选择
 */
export function getSelectedDepartmentNodes(tree?: TreeInstance | null): CompanyTreeNode[] {
	const checkedNodes: CompanyTreeNode[] = []
	const traverse = (childNodes?: TreeChildNode[]): void => {
		const list = childNodes || []
		list.forEach((child) => {
			if (child.checked && child.data.orgType !== ORG_TYPE_COMPANY) {
				checkedNodes.push(child.data)
				return
			}
			traverse(child.childNodes)
		})
	}
	traverse(tree && tree.root ? tree.root.childNodes : [])
	return checkedNodes
}

/** 由选中节点构造提交载荷（codes/names/nodes） */
export function buildCompanyTreeSubmitPayload(nodes: CompanyTreeNode[]): CompanyTreeSubmitPayload {
	return {
		codes: nodes.map((node) => node.pkOrgId),
		names: nodes.map((node) => node.orgName).join('、'),
		nodes
	}
}

/** 深比较树节点数据（字段完全一致才视为未变化） */
function isSameNodeValue(a: unknown, b: unknown): boolean {
	if (a === b) return true
	if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
	if (Array.isArray(a) !== Array.isArray(b)) return false
	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length === b.length && a.every((item, index) => isSameNodeValue(item, b[index]))
	}
	const aObj = a as Record<string, unknown>
	const bObj = b as Record<string, unknown>
	const keys = Object.keys(aObj)
	if (keys.length !== Object.keys(bObj).length) return false
	return keys.every((key) => Object.prototype.hasOwnProperty.call(bObj, key) && isSameNodeValue(aObj[key], bObj[key]))
}

/** 判断两份公司组织树数据是否完全一致（数据未变化时可复用已渲染的树节点） */
export function isSameCompanyTree(a?: CompanyTreeNode[], b?: CompanyTreeNode[]): boolean {
	return isSameNodeValue(a, b)
}

/**
 * 按主键从树数据反查组织名称（顿号分隔），用于父级预置/切换 modelValue 时的文案回显
 * @param nodes 树数据
 * @param codes 已选组织主键
 * @returns 名称文案；一个都没命中返回空串
 */
export function collectNamesByCodes(nodes: CompanyTreeNode[], codes: string[]): string {
	if (!codes.length) return ''
	const nameMap = new Map<string, string>()
	const walk = (list?: CompanyTreeNode[]): void => {
		if (!Array.isArray(list)) return
		list.forEach((node) => {
			if (node.pkOrgId && node.orgName) nameMap.set(node.pkOrgId, node.orgName)
			walk(node.childList)
		})
	}
	walk(nodes)
	const names = codes.map((code) => nameMap.get(code)).filter((name): name is string => !!name)
	return names.join('、')
}
