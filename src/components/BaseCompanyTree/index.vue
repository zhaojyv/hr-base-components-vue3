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
					empty-text="暂无数据"
					:default-expanded-keys="expandedKeys"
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
import { computed, nextTick, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { getAdapter, resolveAdapters } from '../../config'
import { isResSuccess } from '../../utils'
import type { BaseAdapters } from '../../types/adapters'
import {
	markCompanyDisabled,
	getExpandedKeys,
	getSelectedDepartmentNodes,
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
			// 父级重置为空：同步清空名称回显与勾选态，避免输入框残留上一次的文案
			selectedNames.value = ''
			treeRef.value && treeRef.value.setCheckedKeys([])
		}
	},
	{ immediate: true }
)

/**
 * 点击输入框弹出组织树并加载数据
 * @param event 输入框焦点事件
 */
function showTree(event: FocusEvent): void {
	const target = event.target as HTMLElement | null
	target && target.blur()
	const alreadyOpen = dialogVisible.value
	dialogVisible.value = true
	// 同一打开周期内重复触发（如程序化 focus）：复用已加载数据，避免重复请求
	if (alreadyOpen && loadedInSession.value) return
	loadTreeData()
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
			treeData.value = markCompanyDisabled(data.orgTreeDtoList)
			expandedKeys.value = getExpandedKeys(treeData.value)
			loadedInSession.value = true
			nextTick(() => {
				if (seq !== loadSeq) return
				const tree = treeRef.value
				if (!tree) return
				tree.setCheckedKeys(selectedCodes.value)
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
	clearTree()
	emit('update:modelValue', [])
	emit('treeSubmit', { codes: [], names: '', nodes: [] })
}

/** 清空已选组织（供父组件重置时调用） */
function clearTree(): void {
	selectedCodes.value = []
	selectedNames.value = ''
	filterText.value = ''
	dialogVisible.value = false
	loadedInSession.value = false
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
