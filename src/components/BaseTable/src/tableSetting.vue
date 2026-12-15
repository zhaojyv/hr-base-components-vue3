<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 10:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseTable/src/tableSetting.vue
 * @Description  : 表格列设置抽屉（勾选显示列 + 预设快捷切换，按 BaseTable 解析后的 storageKey 持久化）
 *
-->
<template>
	<el-drawer
		v-model="visible"
		destroy-on-close
		title="设置显示列"
		size="300px"
	>
		<div class="setting">
			<div
				v-if="setting.length"
				class="presets"
			>
				<el-button
					v-for="item in setting"
					:key="item.prop"
					type="primary"
					plain
					@click="handlePreset(item.list)"
				>
					{{ item.name }}
				</el-button>
			</div>
			<div class="treeBox">
				<el-tree
					ref="treeRef"
					:data="treeData"
					:default-checked-keys="checkedKeys"
					show-checkbox
					default-expand-all
					node-key="nodeKey"
					:props="treeProps"
				/>
			</div>
		</div>
		<template #footer>
			<el-button @click="visible = false">取消</el-button>
			<el-button
				type="primary"
				@click="handleConfirm"
			>
				确认
			</el-button>
		</template>
	</el-drawer>
</template>

<script setup lang="ts">
import { ref, type PropType } from 'vue'
import { deepClone } from '../../../utils'
import { writeColumnCache, type SettingGroup } from '../columnsSetting'
import type { TableColumnConfig } from '../../../types/business'

defineOptions({ name: 'BaseTableSetting' })

const props = defineProps({
	/** 列设置 localStorage 完整键（由 BaseTable 解析外部 storageKey / 原宿主规则后传入） */
	storageKey: {
		type: String,
		default: ''
	},
	/** 预设分组（由 BaseTable 汇总 simple / default / all） */
	setting: {
		type: Array as PropType<SettingGroup[]>,
		default: () => []
	}
})

const emit = defineEmits<{
	confirm: [columns: TableColumnConfig[]]
}>()

/** 树节点：nodeKey 供 el-tree 识别节点，分组列无 prop 时按下标生成，避免 node-key 重复 */
interface SettingNode extends TableColumnConfig {
	nodeKey: string
	children?: SettingNode[]
}

/** el-tree 实例暴露的 API 子集 */
interface TreeExpose {
	setCheckedKeys: (keys: Array<string | number>) => void
	getCheckedKeys: () => Array<string | number>
}

const treeProps = { children: 'children', label: 'label', disabled: 'noSetColumn' }

const visible = ref(false)
const treeRef = ref<TreeExpose | null>(null)
/** 原始列配置副本（确认时按勾选结果回写 hidden，不污染调用方数据） */
const sourceColumns = ref<TableColumnConfig[]>([])
const treeData = ref<SettingNode[]>([])
const checkedKeys = ref<string[]>([])

/** 递归为节点补 nodeKey：有 prop 用 prop，分组列按下标生成 */
function toTreeNodes(list: TableColumnConfig[], prefix = ''): SettingNode[] {
	return list.map((item, index) => {
		// children 由递归结果接管：先摘下，避免中间态把原始子列直接塞进 SettingNode
		const { children, ...rest } = item
		const node: SettingNode = {
			...rest,
			nodeKey: item.prop || `${prefix}group-${index}`
		}
		if (children && children.length) node.children = toTreeNodes(children, `${node.nodeKey}-`)
		return node
	})
}

/** 收集当前显示的底层列 prop（el-tree 勾选态按叶子初始化，避免父级联动误勾选隐藏列） */
function collectVisibleProps(list: TableColumnConfig[]): string[] {
	const keys: string[] = []
	list.forEach((item) => {
		const children = item.children as TableColumnConfig[] | undefined
		if (children && children.length) {
			keys.push(...collectVisibleProps(children))
			return
		}
		if (item.prop && item.hidden !== true) keys.push(item.prop)
	})
	return keys
}

/** 按勾选集合回写 hidden；锁定列（最简预设）始终显示 */
function applyChecked(list: TableColumnConfig[], checked: Set<string>): TableColumnConfig[] {
	return list.map((item) => {
		const next: TableColumnConfig = { ...item }
		const children = item.children as TableColumnConfig[] | undefined
		if (children && children.length) {
			next.children = applyChecked(children, checked)
			return next
		}
		if (next.prop) {
			if (next.noSetColumn) next.hidden = false
			else next.hidden = !checked.has(next.prop)
		}
		return next
	})
}

/** 打开设置抽屉：传入当前完整列配置，内部拷贝一份避免直接改动表格数据 */
function open(columns: TableColumnConfig[]): void {
	sourceColumns.value = deepClone(columns)
	treeData.value = toTreeNodes(sourceColumns.value)
	checkedKeys.value = collectVisibleProps(sourceColumns.value)
	visible.value = true
}

/** 收集锁定列（noSetColumn）的叶子 prop：预设勾选时必须一并选中，保证 UI 与表格实际显示一致 */
function collectLockedProps(list: TableColumnConfig[]): string[] {
	const keys: string[] = []
	list.forEach((item) => {
		const children = item.children as TableColumnConfig[] | undefined
		if (children && children.length) {
			keys.push(...collectLockedProps(children))
			return
		}
		if (item.prop && item.noSetColumn) keys.push(item.prop)
	})
	return keys
}

/** 预设快捷勾选：列表为叶子列 prop，父级勾选态由 el-tree 自行联动；锁定列强制勾选 */
function handlePreset(list: string[]): void {
	const locked = collectLockedProps(sourceColumns.value)
	treeRef.value?.setCheckedKeys([...new Set([...list, ...locked])])
}

function handleConfirm(): void {
	const checked = new Set((treeRef.value?.getCheckedKeys() || []).map(String))
	const columns = applyChecked(sourceColumns.value, checked)
	writeColumnCache(props.storageKey, columns)
	emit('confirm', columns)
	visible.value = false
}

defineExpose({ open })
</script>

<style scoped lang="scss">
.setting {
	display: flex;
	flex-direction: column;
	height: 100%;
	.presets {
		display: flex;
		gap: 8px;
		margin-bottom: 15px;
	}
	.treeBox {
		flex: 1;
		overflow: auto;
	}
}
</style>
