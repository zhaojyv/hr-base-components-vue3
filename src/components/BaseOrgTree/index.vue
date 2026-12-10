<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2025-04-22 08:41:18
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseOrgTree/index.vue
 * @Description  : 组织架构树组件（自包含，内置输入框触发器；Vue3 script setup）
 *
-->
<template>
	<div class="BaseTree">
		<el-input
			style="cursor: pointer; width: 100%"
			:title="selectedNames"
			v-model="selectedNames"
			placeholder="点击弹出组织架构"
			@focus="showTree"
			:clearable="clearable"
			@clear="handleInputClear"
		></el-input>

		<el-dialog
			title="组织架构树"
			v-model="dialogVisible"
			width="540px"
			:before-close="handleClose"
			append-to-body
		>
			<div class="base-tree-container">
				<!-- 搜索和操作区域 -->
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

				<!-- 树形结构 -->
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

			<!-- 底部按钮 -->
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
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'

defineOptions({ name: 'BaseOrgTree' })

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
	// 默认展开的节点
	defaultExpandedKeys: {
		type: Array as PropType<string[]>,
		default: () => ['1001']
	},
	// 输入框是否可清空
	clearable: {
		type: Boolean,
		default: true
	},
	// 是否多选；新增等场景需单组织时传 false
	multiple: {
		type: Boolean,
		default: true
	},
	// 组织树所属系统标识；为空时不传 systemCode，保持既有接口行为
	systemCode: {
		type: String,
		default: ''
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

watch(filterText, (val) => {
	treeRef.value && treeRef.value.filter(val)
})

watch(dialogVisible, (val) => {
	if (val) {
		loadTreeData()
	}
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

/**
 * 预置已选组织（编辑回显用）：只同步内部选中状态，不打开弹窗
 * @param data orgCodeList 组织编码数组 orgNameList 组织名称串
 */
function setValue(data: SelectedOrgPayload = {}): void {
	selectedCodes.value = data.orgCodeList || []
	selectedNames.value = data.orgNameList || ''
	checkedKeys.value = [...selectedCodes.value]
}

function handleClose(): void {
	dialogVisible.value = false
	filterText.value = ''
	if (selectedCodes.value.length === 0) {
		// 未点击确定的情况下，关闭对话框时清空已选项
		checkedKeys.value = []
		selectedCodes.value = []
		selectedNames.value = ''
		treeRef.value && treeRef.value.setCheckedKeys([])
	}
}

/**
 * 勾选变化：多选记录勾选集合，单选只保留当前点击节点
 * @param data 当前节点数据
 * @param checked 勾选信息（含 checkedKeys）
 */
function handleCheckChange(data: OrgTreeNode, checked: CheckedInfo): void {
	// 单选时只保留当前点击节点，与旧 OrgTree multiple=false 行为对齐
	if (!props.multiple) {
		treeRef.value && treeRef.value.setCheckedKeys([data.orgCode])
		checkedKeys.value = [data.orgCode]
		return
	}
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

/** 清空已选项并重建树（default-checked-keys 仅在挂载时生效） */
function clearTree(): void {
	checkedKeys.value = []
	selectedCodes.value = []
	selectedNames.value = ''
	filterText.value = ''
	treeRef.value && treeRef.value.setCheckedKeys([])

	// default-checked-keys 仅在首次挂载时生效，需销毁重建以重置勾选状态
	treeShow.value = false
	nextTick(() => {
		treeShow.value = true
	})
}

/**
 * 点击清空输入框
 * 清空已选项
 * 触发treeSubmit事件
 */
function handleInputClear(): void {
	clearTree()
	emit('treeSubmit', {
		codes: [],
		names: '',
		nodes: []
	})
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
		const getUserOrgTree = getAdapter(adapters.value, 'getUserOrgTree', 'BaseOrgTree')
		const res = getUserOrgTree
			? ((await getUserOrgTree(props.systemCode ? { systemCode: props.systemCode } : undefined)) as
					{ data?: Array<{ orgCode?: string; childList?: OrgTreeNode[] }> } | undefined)
			: undefined
		const firstNode = res?.data?.[0] as OrgTreeNode | undefined

		if (isValidTreeData(res) && firstNode) {
			data = [firstNode]
		} else {
			const belongOrgTree = getAdapter(adapters.value, 'belongOrgTree', 'BaseOrgTree')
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
 * 输入框聚焦：阻止输入并打开弹窗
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

// 对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用 clearTree，部分场景用 open/setValue）
defineExpose({
	open,
	setValue,
	handleClose,
	handleCheckChange,
	filterNode,
	clearTree,
	handleInputClear,
	isValidTreeData,
	loadTreeData,
	getSelectedNodes,
	handleSubmit,
	showTree
})
</script>

<style lang="scss" scoped>
.BaseTree {
	width: 100%;
}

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
