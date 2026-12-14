<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-11-24 19:30:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseCompanyTree/index.vue
 * @Description  : 公司组织树选择（公司节点不可选，仅可选部门；数据来自考勤公司组织树接口；Vue3 script setup）
-->
<template>
	<div class="BaseCompanyTree">
		<el-input
			style="cursor: pointer; width: 100%"
			:title="selectedNames"
			v-model="selectedNames"
			placeholder="点击弹出组织架构"
			clearable
			@focus="showTree"
			@clear="handleInputClear"
		/>

		<el-dialog
			title="选择组织"
			v-model="dialogVisible"
			width="500px"
			:before-close="handleClose"
			append-to-body
		>
			<div class="search-bar">
				<el-input
					v-model="filterText"
					placeholder="输入关键字进行过滤"
					clearable
					:prefix-icon="Search"
				/>
			</div>
			<div
				v-loading="loading"
				class="tree-wrapper"
			>
				<el-tree
					ref="treeRef"
					:data="treeData"
					:props="treeProps"
					node-key="pkOrgId"
					show-checkbox
					:check-strictly="checkStrictly"
					empty-text="暂无数据"
					:default-expanded-keys="expandedKeys"
					:default-checked-keys="selectedCodes"
					:filter-node-method="filterNode"
				/>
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
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { getAdapter, resolveAdapters } from '../../config'
import { isResSuccess } from '../../utils'
import type { BaseAdapters } from '../../types/adapters'
import {
	markCompanyDisabled,
	getExpandedKeys,
	getSelectedDepartmentNodes,
	isSameCompanyTree,
	collectNamesByCodes,
	buildCompanyTreeSubmitPayload,
	type CompanyTreeNode,
	type TreeInstance
} from './utils'

defineOptions({ name: 'BaseCompanyTree' })

const props = defineProps({
	/** v-model 绑定值：已选部门主键数组 */
	modelValue: {
		type: Array as PropType<string[]>,
		default: undefined
	},
	/**
	 * 父子节点是否不关联（透传 el-tree check-strictly）：
	 * 回显只含父级编码时，默认级联会把全部子部门勾选，提交范围被放大；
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
	'update:modelValue': [codes: string[]]
	treeSubmit: [payload: { codes: string[]; names: string; nodes: CompanyTreeNode[] }]
}>()

const dialogVisible = ref(false)
const loading = ref(false)
/** 组织树数据（公司节点已标记 disabled） */
const treeData = ref<CompanyTreeNode[]>([])
const treeProps = {
	label: 'orgName',
	children: 'childList'
}
const expandedKeys = ref<string[]>([])
const filterText = ref('')
/** 已选组织名称（输入框展示，顿号分隔） */
const selectedNames = ref('')
/** 已选组织主键 */
const selectedCodes = ref<string[]>([])
const treeRef = ref<TreeInstance>()

/** 加载序号：并发加载时只接受最新一次请求的响应 */
let loadSeq = 0
/** 本次打开周期内是否已加载过数据（重复 focus 复用，避免重复请求） */
const loadedInSession = ref(false)

watch(filterText, (val) => {
	treeRef.value && treeRef.value.filter(val)
})

// v-model 同步（immediate：保证父组件预置的回显值在挂载后立即可用）
watch(
	() => props.modelValue,
	(val) => {
		const codes = Array.isArray(val) ? [...val] : []
		selectedCodes.value = codes
		if (!codes.length) {
			// 父级重置为空：同步清空名称回显；勾选态仅在弹窗打开时同步（关闭时下次打开 loadTreeData 会按空选中重建），
			// 避免大树上 setCheckedKeys 遍历全部节点阻塞主线程
			selectedNames.value = ''
			if (dialogVisible.value) treeRef.value && treeRef.value.setCheckedKeys([])
			return
		}
		// 非空：树已加载时立即回填名称与勾选态；未加载时由 loadTreeData 完成后补
		syncSelectionFromTree()
	},
	{ immediate: true }
)

/** 按当前已选编码回填名称文案与树勾选态（树未加载/节点不在树中时保持原状，加载完成后再补） */
function syncSelectionFromTree(): void {
	if (!treeData.value.length) return
	// 树勾选同步仅在弹窗打开时执行：关闭时下次打开 loadTreeData 会按 selectedCodes 回填，避免大树上无谓的全量遍历
	if (dialogVisible.value) treeRef.value && treeRef.value.setCheckedKeys(selectedCodes.value)
	const names = collectNamesByCodes(treeData.value, selectedCodes.value)
	if (names) selectedNames.value = names
}

/** 聚焦打开弹窗的延迟任务句柄 */
let focusOpenTimer: ReturnType<typeof setTimeout> | null = null
/** 同一次点击内发生了 clear：抑制本次聚焦打开弹窗（点清除图标会先聚焦触发 showTree，随后 clear 又关闭弹窗，导致弹窗闪烁） */
let clearedInCurrentGesture = false

onBeforeUnmount(() => {
	if (focusOpenTimer) clearTimeout(focusOpenTimer)
})

/**
 * 点击输入框弹出组织树并加载数据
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
		const alreadyOpen = dialogVisible.value
		dialogVisible.value = true
		// 同一打开周期内重复触发（如程序化 focus）：复用已加载数据，避免重复请求
		if (alreadyOpen && loadedInSession.value) return
		loadTreeData()
	}, 0)
}

/** 加载公司组织树并回显已选节点 */
function loadTreeData(): void {
	const getCompanyTree = getAdapter(adapters.value, 'getCompanyTree', 'BaseCompanyTree')
	if (!getCompanyTree) {
		// 适配器缺失：清空旧树，避免弹窗展示过期组织架构
		treeData.value = []
		loading.value = false
		return
	}
	// 请求序号：只接受最新一次请求的结果，过期响应直接丢弃
	const seq = ++loadSeq
	loading.value = true
	let request: unknown
	try {
		request = getCompanyTree()
	} catch (error) {
		// 适配器同步抛错（非 Promise 拒绝）：按失败分支复位，避免 loading 卡死
		console.error('[BaseCompanyTree] 组织架构加载失败', error)
		ElMessage.error('组织架构加载失败')
		treeData.value = []
		expandedKeys.value = []
		if (seq === loadSeq) loading.value = false
		return
	}
	// 适配器可能返回非 Promise：统一包一层，保留同步抛错分支
	Promise.resolve(request)
		.then((res) => {
			if (seq !== loadSeq) return
			const response = res as { status?: number; message?: string; data?: { orgTreeDtoList?: CompanyTreeNode[] } }
			if (!isResSuccess(response)) {
				ElMessage.error((response && response.message) || '组织架构加载失败')
				// 清空上次树数据，避免失败后弹窗仍展示旧组织树
				treeData.value = []
				return
			}
			const data = response.data || {}
			const nextTreeData = markCompanyDisabled(data.orgTreeDtoList)
			// 数据与勾选态均未变化时复用已渲染的树节点：避免每次打开重建数千个 el-tree 节点造成卡顿；
			// 数据变化或用户上次取消前改过勾选时替换树数据，由 default-checked-keys 重新回填勾选
			let needRebuild = !isSameCompanyTree(treeData.value, nextTreeData)
			if (!needRebuild && treeRef.value) {
				const treeCodes = getSelectedDepartmentNodes(treeRef.value).map((node) => node.pkOrgId)
				const codeSet = new Set(selectedCodes.value)
				needRebuild = treeCodes.length !== codeSet.size || treeCodes.some((code) => !codeSet.has(code))
			}
			if (needRebuild) {
				treeData.value = nextTreeData
				expandedKeys.value = getExpandedKeys(treeData.value)
			}
			loadedInSession.value = true
			nextTick(() => {
				if (seq !== loadSeq) return
				const tree = treeRef.value
				if (!tree) return
				// 勾选回填由 default-checked-keys（即 selectedCodes）在树数据替换时自动完成，
				// 不再调用 setCheckedKeys：它会在数千节点树上同步遍历全部节点，导致打开弹窗阻塞
				// 树加载完成后回填名称：父级预置的编码此时才能从树数据反查到文案
				const names = collectNamesByCodes(treeData.value, selectedCodes.value)
				if (names) selectedNames.value = names
				/* 数据每次重新加载，default-expanded-keys 不再生效，需手动展开 */
				expandedKeys.value.forEach((key) => {
					const node = tree.store && tree.store.nodesMap && tree.store.nodesMap[key]
					node && node.expand()
				})
			})
		})
		.catch((error) => {
			if (seq !== loadSeq) return
			console.error('[BaseCompanyTree] 组织架构加载失败', error)
			ElMessage.error('组织架构加载失败')
			// 与业务失败分支一致：清空旧树，避免基于过期数据勾选
			treeData.value = []
			expandedKeys.value = []
		})
		.finally(() => {
			if (seq === loadSeq) loading.value = false
		})
}

/**
 * 过滤组织名称
 * @param value 过滤关键字
 * @param data 组织节点
 */
function filterNode(value: string, data: CompanyTreeNode): boolean {
	if (!value) return true
	return (data.orgName || '').includes(value)
}

/** 关闭弹窗并清空过滤词 */
function handleClose(): void {
	dialogVisible.value = false
	filterText.value = ''
	// 关闭后结束本次打开周期，下次打开重新拉取组织树
	loadedInSession.value = false
}

/**
 * 递归收集勾选的部门（只取最上层被勾选的部门，其下级由该部门代表）
 * @param tree 树实例
 * @returns 勾选的组织数据
 */
function getSelectedNodes(tree?: TreeInstance): CompanyTreeNode[] {
	return getSelectedDepartmentNodes(tree)
}

/** 确认选择：组织为可选筛选项，公司节点不参与回填，未选部门时按清空处理 */
function handleSubmit(): void {
	const payload = buildCompanyTreeSubmitPayload(getSelectedNodes(treeRef.value))
	selectedCodes.value = payload.codes
	selectedNames.value = payload.names
	emit('update:modelValue', payload.codes)
	emit('treeSubmit', payload)
	handleClose()
}

/** 输入框清空：同步清空已选并通知父级重新查询 */
function handleInputClear(): void {
	clearedInCurrentGesture = true
	// 防御：clear 若非紧随聚焦（程序化触发等），下一宏任务复位，避免误伤后续正常聚焦
	setTimeout(() => {
		clearedInCurrentGesture = false
	}, 0)
	clearTree()
	emit('update:modelValue', [])
	emit('treeSubmit', { codes: [], names: '', nodes: [] })
}

/** 清空已选组织（供父组件重置时调用） */
function clearTree(): void {
	const dialogOpen = dialogVisible.value
	selectedCodes.value = []
	selectedNames.value = ''
	filterText.value = ''
	dialogVisible.value = false
	loadedInSession.value = false
	// 弹窗关闭时（输入框清除/页面重置）不同步树勾选：setCheckedKeys 在组织节点多时会遍历全部节点阻塞主线程，
	// 表现为点击清除图标后数百毫秒才看到输入框清空；下次打开时 loadTreeData 会整体替换树数据并按空 selectedCodes 回填勾选
	if (!dialogOpen) return
	treeRef.value && treeRef.value.setCheckedKeys([])
}

// 内部方法，非稳定 API：对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用 clearTree）
defineExpose({
	showTree,
	loadTreeData,
	filterNode,
	handleClose,
	getSelectedNodes,
	handleSubmit,
	handleInputClear,
	clearTree
})
</script>

<style lang="scss" scoped>
.BaseCompanyTree {
	width: 100%;
}
.search-bar {
	margin-bottom: 10px;
}
.tree-wrapper {
	max-height: 400px;
	overflow-y: auto;
	border: 1px solid var(--el-border-color-light);
	border-radius: 4px;
	padding: 10px;
	background-color: var(--el-fill-color-lighter);
}
.dialog-footer {
	display: flex;
	align-items: center;
	justify-content: center;
	margin-top: 20px;
}
</style>
