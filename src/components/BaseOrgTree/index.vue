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
						ref="treeRef"
						v-loading="loading"
						:data="treeData"
						:props="treeProps"
						:default-expanded-keys="expandedKeys"
						:default-checked-keys="checkedKeys"
						:filter-node-method="filterNode"
						:check-strictly="checkStrictly"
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
						:disabled="loading || loadFailed"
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
import { computed, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'
import {
	buildOrgTreeSubmitPayload,
	getSelectedNodes as collectSelectedNodes,
	isValidTreeData as checkTreeData,
	type CheckedInfo,
	type OrgTreeNode,
	type OrgTreeSubmitPayload,
	type SelectedOrgPayload,
	type TreeInstance
} from './utils'

defineOptions({ name: 'BaseOrgTree' })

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
	/**
	 * 父子节点是否不关联（透传 el-tree check-strictly）：
	 * 回显只含父级编码时，默认级联会把全部子节点勾选，提交范围被放大；
	 * 需要「回显什么就提交什么」的场景传 true
	 */
	checkStrictly: {
		type: Boolean,
		default: false
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

const adapters = computed(() => resolveAdapters(props.adapter))

const emit = defineEmits<{
	treeSubmit: [payload: OrgTreeSubmitPayload]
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
const treeRef = ref<TreeInstance>()
/** 加载序号：快速关闭重开时只接受最新一次请求的响应，避免旧响应覆盖新树 */
let loadSeq = 0
/** 组织树是否加载失败：失败后禁用「确定」，避免提交空树清空父级已选范围 */
const loadFailed = ref(false)

/** 聚焦打开弹窗的延迟任务句柄 */
let focusOpenTimer: ReturnType<typeof setTimeout> | null = null
/** 同一次点击内发生了 clear：抑制本次聚焦打开弹窗（点清除图标会先聚焦触发 showTree，随后 clear 又关闭弹窗，导致弹窗闪烁） */
let clearedInCurrentGesture = false

onBeforeUnmount(() => {
	// 卸载后使在途请求失效，响应回来不再写状态、不弹提示
	loadSeq++
	if (focusOpenTimer) clearTimeout(focusOpenTimer)
})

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
		// 不同步树勾选：setCheckedKeys 会同步遍历全部节点，大树上阻塞主线程、表现为关闭延迟；
		// 下次打开时 loadTreeData 整体替换树数据，并按空 checkedKeys 回填为空勾选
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
	return (data.orgName || '').includes(value)
}

/** 清空已选项并重建树（default-checked-keys 仅在挂载时生效） */
/** 清空已选与过滤词 */
function clearTree(): void {
	checkedKeys.value = []
	selectedCodes.value = []
	selectedNames.value = ''
	filterText.value = ''
	// 弹窗关闭时（输入框清除）不同步树勾选：setCheckedKeys 在真实权限树（数千节点）上遍历全部节点会阻塞主线程，
	// 表现为点击清除图标后数百毫秒才看到输入框清空；下次打开时 loadTreeData 整体替换数据并按空 checkedKeys 回填勾选
	if (!dialogVisible.value) return
	treeRef.value && treeRef.value.setCheckedKeys([])
}

/**
 * 点击清空输入框
 * 清空已选项
 * 触发treeSubmit事件
 */
function handleInputClear(): void {
	clearedInCurrentGesture = true
	// 防御：clear 若非紧随聚焦（程序化触发等），下一宏任务复位，避免误伤后续正常聚焦
	setTimeout(() => {
		clearedInCurrentGesture = false
	}, 0)
	clearTree()
	emit('treeSubmit', {
		codes: [],
		names: '',
		nodes: []
	})
}

/**
 * 判断首选接口返回的组织树是否可用（纯逻辑见 utils.ts）
 * @param res 接口响应
 */
function isValidTreeData(res?: { data?: Array<{ orgCode?: string; childList?: OrgTreeNode[] }> }): boolean {
	return checkTreeData(res)
}

/** 加载组织树：首选权限树；首选缺失或无效时回退所属单位树 */
async function loadTreeData(): Promise<void> {
	const seq = ++loadSeq
	loading.value = true
	loadFailed.value = false
	try {
		let data: OrgTreeNode[] = []
		const getUserOrgTree = getAdapter(adapters.value, 'getUserOrgTree', 'BaseOrgTree')
		const res = getUserOrgTree
			? ((await getUserOrgTree(props.systemCode ? { systemCode: props.systemCode } : undefined)) as
					{ data?: Array<{ orgCode?: string; childList?: OrgTreeNode[] }> } | undefined)
			: undefined
		// 快速关闭重开 / 卸载：旧响应直接丢弃，不再继续降级请求与写状态
		if (seq !== loadSeq) return
		const firstNode = res?.data?.[0] as OrgTreeNode | undefined

		if (isValidTreeData(res) && firstNode) {
			data = [firstNode]
		} else {
			const belongOrgTree = getAdapter(adapters.value, 'belongOrgTree', 'BaseOrgTree')
			if (belongOrgTree) {
				const fallbackRes = (await belongOrgTree()) as { message?: string; data?: OrgTreeNode } | undefined
				if (seq !== loadSeq) return
				if (fallbackRes && fallbackRes.message === 'success' && fallbackRes.data) {
					data = [fallbackRes.data]
				}
			}
			// 首选缺失/无效且降级接口缺失或返回失败：明确提示、清空旧树并禁用确定
			if (!data.length) {
				loadFailed.value = true
				ElMessage.warning('获取组织架构数据失败')
			}
		}

		// 树数据整体替换时 el-tree 会按 default-checked-keys（即 checkedKeys）自动回填勾选，
		// 无需再调用 setCheckedKeys：它在数千节点树上同步遍历全部节点，导致打开弹窗阻塞
		treeData.value = data
	} catch (error) {
		if (seq !== loadSeq) return
		loadFailed.value = true
		treeData.value = []
		console.error('加载树形数据失败:', error)
		ElMessage.error('加载组织架构数据失败')
	} finally {
		if (seq === loadSeq) loading.value = false
	}
}

/**
 * 收集勾选节点：勾选节点直接收集，半选节点继续下钻（纯逻辑见 utils.ts）
 * @returns 勾选的组织数据
 */
function getSelectedNodes(): OrgTreeNode[] {
	return collectSelectedNodes(treeRef.value, props.checkStrictly)
}

/** 确认选择：汇总编码/名称并通知父组件 */
function handleSubmit(): void {
	const payload = buildOrgTreeSubmitPayload(getSelectedNodes())
	selectedNames.value = payload.names
	selectedCodes.value = payload.codes
	emit('treeSubmit', payload)
	handleClose()
}

/**
 * 输入框聚焦：阻止输入并打开弹窗
 * @param event 输入框焦点事件
 */
function showTree(event: FocusEvent): void {
	const target = event.target as HTMLElement | null
	target && target.blur()
	// 延后到宏任务再打开：若本次点击紧接着触发 clear（点清除图标），则不再弹窗
	if (focusOpenTimer) clearTimeout(focusOpenTimer)
	focusOpenTimer = setTimeout(() => {
		focusOpenTimer = null
		if (clearedInCurrentGesture) {
			clearedInCurrentGesture = false
			return
		}
		open({
			orgCodeList: selectedCodes.value,
			orgNameList: selectedNames.value
		})
	}, 0)
}

// 内部方法，非稳定 API：对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用 clearTree，部分场景用 open/setValue）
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
		border: 1px solid var(--el-border-color-light);
		border-radius: 4px;
		padding: 10px;
		background-color: var(--el-fill-color-lighter);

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
