<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2025-04-22 08:41:18
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseTreeOld/index.vue
 * @Description  : 组织架构树组件（旧版，API 加载，纯弹窗无输入框触发器；Vue3 script setup）
 *
-->
<template>
	<el-dialog
		title="组织架构选择"
		v-model="dialogVisible"
		width="540px"
		:before-close="handleClose"
		append-to-body
		destroy-on-close
	>
		<div class="base-tree-container">
			<div class="search-bar">
				<el-input
					v-model="filterText"
					placeholder="输入关键字进行过滤"
					clearable
					:prefix-icon="Search"
					class="search-input"
				/>
				<el-button
					type="primary"
					@click="clearTree"
				>
					清空已选项
				</el-button>
			</div>

			<div class="tree-wrapper">
				<el-tree
					v-if="treeShow"
					ref="treeRef"
					v-loading="loading"
					:data="treeData"
					:props="treeProps"
					:default-expanded-keys="expandedKeys"
					:default-checked-keys="checkedKeys"
					:filter-node-method="filterNode"
					show-checkbox
					node-key="orgCode"
					@check="handleCheckChange"
					class="tree-component"
				>
					<template #default="{ node }">
						<span class="tree-node">
							<span class="node-label">{{ node.label }}</span>
						</span>
					</template>
				</el-tree>
			</div>
		</div>

		<template #footer>
			<span class="dialog-footer">
				<el-button @click="handleClose">取 消</el-button>
				<el-button
					type="primary"
					:disabled="loading"
					@click="handleSubmit"
				>
					确 定
				</el-button>
			</span>
		</template>
	</el-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'

defineOptions({ name: 'BaseTreeOld' })

/** 组织树节点 */
interface OrgTreeNode {
	orgCode: string
	orgName: string
	childList?: OrgTreeNode[]
	[key: string]: unknown
}

/** el-tree 节点实例中本组件访问的字段 */
interface TreeChildNode {
	checked?: boolean
	indeterminate?: boolean
	childNodes?: TreeChildNode[]
	data: OrgTreeNode
}

/** el-tree 实例暴露的 API 子集 */
interface TreeInstance {
	filter: (value: string) => void
	setCheckedKeys: (keys: Array<string | number>) => void
	root?: TreeChildNode
}

/** 勾选事件回调载荷 */
interface CheckedInfo {
	checkedKeys: Array<string | number>
}

/** 已选组织的回填数据 */
interface SelectedOrgPayload {
	orgCodeList?: string[]
	orgNameList?: string
}

const props = defineProps({
	defaultExpandedKeys: {
		type: Array as PropType<string[]>,
		default: () => ['1001']
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

const adapters = computed(() => resolveAdapters(props.adapter))

const emit = defineEmits<{
	treeSubmit: [payload: { codes: string[]; names: string; nodes: OrgTreeNode[] }]
}>()

const dialogVisible = ref(false)
const loading = ref(false)
const treeData = ref<OrgTreeNode[]>([])
const treeProps = {
	label: 'orgName',
	children: 'childList'
}
const expandedKeys = ref<string[]>([])
const checkedKeys = ref<Array<string | number>>([])
const filterText = ref('')
const selectedNames = ref('')
const selectedCodes = ref<string[]>([])
const treeShow = ref(true)
const treeRef = ref<TreeInstance>()
/** 重建树的延迟定时器（用于卸载时清理） */
let rebuildTimer: number | null = null

watch(filterText, (val) => {
	treeRef.value && treeRef.value.filter(val)
})

watch(dialogVisible, (val) => {
	if (val) {
		loadTreeData()
	}
})

onBeforeUnmount(() => {
	// 组件销毁时清理未执行的重建定时器
	if (rebuildTimer !== null) clearTimeout(rebuildTimer)
})

/**
 * 回填已选组织并打开弹窗
 * @param data orgCodeList 组织编码数组 orgNameList 组织名称串
 */
function open(data: SelectedOrgPayload = {}): void {
	selectedCodes.value = data.orgCodeList || []
	selectedNames.value = data.orgNameList || ''
	checkedKeys.value = [...selectedCodes.value]
	expandedKeys.value = [...props.defaultExpandedKeys]
	dialogVisible.value = true
}

function handleClose(): void {
	dialogVisible.value = false
	filterText.value = ''
}

/**
 * 勾选变化：记录当前勾选集合（固定多选）
 * @param data 当前节点数据
 * @param checked 勾选信息（含 checkedKeys）
 */
function handleCheckChange(data: OrgTreeNode, checked: CheckedInfo): void {
	checkedKeys.value = checked.checkedKeys
}

/**
 * 过滤组织名称
 * @param value 过滤关键字
 * @param data 组织节点
 */
function filterNode(value: string, data: OrgTreeNode): boolean {
	if (!value) return true
	return data.orgName.includes(value)
}

/** 清空已选项并延迟重建树（default-checked-keys 仅在挂载时生效） */
function clearTree(): void {
	checkedKeys.value = []
	selectedCodes.value = []
	selectedNames.value = ''
	filterText.value = ''
	treeRef.value && treeRef.value.setCheckedKeys([])

	treeShow.value = false
	rebuildTimer = setTimeout(() => {
		rebuildTimer = null
		treeShow.value = true
	}, 100)
}

/**
 * 判断首选接口返回的组织树是否可用
 * @param res 接口响应
 */
function isValidTreeData(res?: { data?: Array<{ orgCode?: string; childList?: OrgTreeNode[] }> }): boolean {
	return Boolean(
		res &&
		res.data &&
		res.data.length > 0 &&
		res.data[0] &&
		!(res.data[0].orgCode === 'STATISTICS_ROOT' && (res.data[0].childList || []).length === 0)
	)
}

/** 加载组织树：首选权限树；首选缺失或无效时回退所属单位树 */
async function loadTreeData(): Promise<void> {
	loading.value = true
	try {
		let data: OrgTreeNode[] = []
		const getUserOrgTree = getAdapter(adapters.value, 'getUserOrgTree', 'BaseTreeOld')
		const res = getUserOrgTree
			? ((await getUserOrgTree()) as
					{ data?: Array<{ orgCode?: string; childList?: OrgTreeNode[] }> } | undefined)
			: undefined
		const firstNode = res?.data?.[0] as OrgTreeNode | undefined

		if (isValidTreeData(res) && firstNode) {
			data = [firstNode]
		} else {
			const belongOrgTree = getAdapter(adapters.value, 'belongOrgTree', 'BaseTreeOld')
			if (belongOrgTree) {
				const fallbackRes = (await belongOrgTree()) as { message?: string; data?: OrgTreeNode } | undefined
				if (fallbackRes && fallbackRes.message === 'success' && fallbackRes.data) {
					data = [fallbackRes.data]
				}
			}
			// 首选缺失/无效且降级接口缺失或返回失败：明确提示并保留空树
			if (!data.length) {
				ElMessage.warning('获取组织架构数据失败')
			}
		}

		treeData.value = data

		nextTick(() => {
			treeRef.value && treeRef.value.setCheckedKeys(checkedKeys.value)
		})
	} catch (error) {
		console.error('加载树形数据失败:', error)
		ElMessage.error('加载组织架构数据失败')
	} finally {
		loading.value = false
	}
}

/**
 * 收集勾选节点：勾选节点直接收集，半选节点继续下钻
 * @returns 勾选的组织数据
 */
function getSelectedNodes(): OrgTreeNode[] {
	const checkedNodes: OrgTreeNode[] = []
	const traverse = (node: TreeInstance | TreeChildNode): void => {
		const rootNode = (node as TreeInstance).root
		const childNodes = rootNode ? rootNode.childNodes : (node as TreeChildNode).childNodes
		const list = childNodes || []
		list.forEach((child) => {
			if (child.checked) {
				checkedNodes.push(child.data)
			}
			if (child.indeterminate) {
				traverse(child)
			}
		})
	}
	treeRef.value && traverse(treeRef.value)
	return checkedNodes
}

/** 确认选择：汇总编码/名称并通知父组件 */
function handleSubmit(): void {
	const selectedNodes = getSelectedNodes()
	const nameString = selectedNodes.map((node) => node.orgName).join('、')
	const codeArray = selectedNodes.map((node) => node.orgCode)
	selectedNames.value = nameString
	selectedCodes.value = codeArray
	emit('treeSubmit', {
		codes: codeArray,
		names: nameString,
		nodes: selectedNodes
	})
	handleClose()
}

/**
 * 旧触发器残留：阻止输入并打开弹窗（页面无入口，保留以兼容原方法签名）
 * @param event 输入框焦点事件
 */
function showTree(event: FocusEvent): void {
	const target = event.target as HTMLElement | null
	target && target.blur()
	open({
		orgCodeList: selectedCodes.value,
		orgNameList: selectedNames.value
	})
}

// 对外暴露方法名与 Vue2 版本保持一致（确认单明细页通过 $refs 调用 open/clearTree）
defineExpose({
	open,
	handleClose,
	handleCheckChange,
	filterNode,
	clearTree,
	isValidTreeData,
	loadTreeData,
	getSelectedNodes,
	handleSubmit,
	showTree
})
</script>

<style lang="scss" scoped>
.base-tree-container {
	.search-bar {
		display: flex;
		align-items: center;
		margin-bottom: 20px;

		.search-input {
			flex: 1;
			margin-right: 16px;
		}
	}

	.tree-wrapper {
		overflow-y: auto;
		border: 1px solid #e4e7ed;
		border-radius: 4px;
		padding: 10px;
		background-color: #f9f9f9;

		.tree-component {
			min-height: 400px;
			background-color: transparent;
		}

		.tree-node {
			.node-label {
				font-size: 14px;
			}
		}
	}

	.dialog-footer {
		display: flex;
		justify-content: center;
		margin-top: 20px;
	}
}
</style>
