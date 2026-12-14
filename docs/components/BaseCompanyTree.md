# BaseCompanyTree 公司组织树选择

公司组织树选择组件：输入框触发弹窗，勾选部门后通过 `v-model` 回传部门主键数组。公司节点（`orgType === 1`）自动置为不可选，只能选到部门。数据来自适配器 `getCompanyTree`。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseCompanyTree v-model="orgCodes" @tree-submit="handleCompanySubmit" />
		<div class="demo-tip">已选部门：{{ companyTip }}；v-model 主键：{{ orgCodes.join('、') || '（空）' }}</div>
	</div>
</ClientOnly>

## 适用场景

- 考勤 / 排班 / 报表等按「公司-部门」维度筛选，只关心部门主键；
- 需要拦截公司层级：公司节点不可勾选，避免把整个公司当成筛选条件；
- 部门数据来自考勤公司组织树接口（`getCompanyTree`），节点主键是 `pkOrgId`。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const orgCodes = ref<string[]>([])

function handleTreeSubmit(payload: { codes: string[]; names: string }): void {
	// 需要部门名称时用 payload.names；查询接口一般只用 orgCodes
	console.log(payload.names)
}
</script>

<template>
	<BaseCompanyTree v-model="orgCodes" @tree-submit="handleTreeSubmit" />
</template>
```

- 输入框只是触发器：聚焦后组件立即失焦并打开弹窗，名称文案由组件内部维护；
- v-model 与 `treeSubmit` 同时可用：`v-model` 给表单绑定，`treeSubmit` 用于触发查询或拿名称。

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 页面重置：clearTree + 同步清空 v-model

`clearTree()` 只清组件内部状态，不同步回写父级，重置时需同时清空绑定值：

<ClientOnly>
	<div class="demo-block">
		<BaseCompanyTree
			ref="resetTreeRef"
			v-model="resetOrgCodes"
			@tree-submit="handleResetTreeSubmit"
		/>
		<div style="margin-top: 8px">
			<el-button @click="handleResetTree">重置</el-button>
		</div>
		<div class="demo-tip">
			当前 v-model：{{ resetOrgCodes.join('、') || '（空）' }}；{{ resetTip }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const companyTreeRef = ref()
const orgCodes = ref<string[]>([])

function handleReset(): void {
	companyTreeRef.value?.clearTree()
	orgCodes.value = [] // 组件不会因 clearTree 抛出事件，需页面侧同步
	// 重置后重新查询
}
</script>

<template>
	<div style="display: flex; gap: 8px">
		<BaseCompanyTree ref="companyTreeRef" v-model="orgCodes" />
		<el-button @click="handleReset">重置</el-button>
	</div>
</template>
```

### 组件级适配器注入（支持同步返回）

适配器可以返回 Promise，也可以直接返回数据对象（内部统一 `Promise.resolve` 包装）：

<ClientOnly>
	<div class="demo-block">
		<BaseCompanyTree
			v-model="syncOrgCodes"
			:adapter="syncCompanyAdapter"
			@tree-submit="handleSyncSubmit"
		/>
		<div class="demo-tip">
			使用同步返回的组件级适配器（同步返回集团 - 人事部 / 财务部）；已选：{{ syncOrgCodes.join('、') || '（空）' }}；名称：{{ syncTip }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import type { BaseAdapters } from 'hr-base-components-vue3'
import { getCompanyOrgTree } from '@/api/attendance'

const companyAdapters: Partial<BaseAdapters> = {
	// 同步返回也支持：return { status: 0, data: { orgTreeDtoList: [] } }
	getCompanyTree: () => getCompanyOrgTree()
}
</script>

<template>
	<BaseCompanyTree v-model="orgCodes" :adapter="companyAdapters" @tree-submit="handleSubmit" />
</template>
```

### 用 treeSubmit 拿到名称与节点

输入框文案由组件维护，列表页或导出场景还需要部门名称时，直接取 `treeSubmit` 载荷：

<ClientOnly>
	<div class="demo-block">
		<BaseCompanyTree
			v-model="submitOrgCodes"
			@tree-submit="handleNameSubmit"
		/>
		<div class="demo-tip">
			names：{{ submitOrgNames || '（空）' }}；codes：{{ submitOrgCodes.join('、') || '（空）' }}；nodes：{{ submitNodeText }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const orgCodes = ref<string[]>([])
const orgNames = ref('')
const orgNodes = ref<Array<{ pkOrgId: string; orgName: string }>>([])

function handleTreeSubmit(payload: {
	codes: string[]
	names: string
	nodes: Array<{ pkOrgId: string; orgName: string }>
}): void {
	orgCodes.value = payload.codes
	orgNames.value = payload.names
	orgNodes.value = payload.nodes
	// 导出文件名、查询条件回显都用 orgNames
}
</script>

<template>
	<BaseCompanyTree v-model="orgCodes" @tree-submit="handleTreeSubmit" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `string[]` | `undefined` | v-model 绑定值：已选部门主键（`pkOrgId`）数组；非数组值按空数组处理。非空值在树加载完成后回填勾选态与名称文案（按树数据反查），空数组 / `undefined` 会清空名称与勾选态 |
| checkStrictly | `boolean` | `false` | 父子节点是否不关联（透传 `el-tree` 的 `check-strictly`）：默认级联勾选，回显只含父级编码时会把全部子部门勾上、提交范围被放大；需要「回显什么就提交什么」的场景传 `true` |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局注入 |

组件没有 `multiple` / `clearable` 等开关：固定多选部门、输入框固定可清空、弹窗宽度固定 `500px`。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(codes: string[])` | 确认选择或清空输入框时回写部门主键数组 |
| treeSubmit | `{ codes: string[]; names: string; nodes: CompanyTreeNode[] }` | 确认时抛出选中部门主键、名称串（顿号 `、` 分隔）与完整节点；清空时抛出 `{ codes: [], names: '', nodes: [] }` |

两个事件在确认 / 清空时成对触发（先 `update:modelValue`，后 `treeSubmit`）。

## Slots

无自定义插槽：树节点模板固定渲染 `orgName`，未开放节点插槽；空数据显示内置文案「暂无数据」。

## 暴露方法

> 全部方法均为内部实现，**非稳定 API**：仅为兼容旧版 `$refs` 调用而保留，后续版本可能调整或移除。业务优先使用 `v-model` + `treeSubmit`，仅 `clearTree` 在页面重置场景常用。

| 方法 | 参数 | 说明 | 稳定性 |
| --- | --- | --- | --- |
| clearTree | — | 清空已选编码 / 名称 / 过滤词并关闭弹窗（**不抛事件**；弹窗关闭时不同步树勾选，下次打开按空勾选重建，避免大树上全量遍历阻塞） | 常用 |
| showTree | `(event: FocusEvent)` | 输入框聚焦处理：失焦并打开弹窗（打开周期内复用已加载数据） | 内部 |
| loadTreeData | — | 重新加载公司组织树（含序号守卫、同步 / 异步适配器处理） | 内部 |
| handleSubmit | — | 确认选择：构建载荷、回写 v-model 并抛 `treeSubmit` | 内部 |
| getSelectedNodes | — | 收集勾选部门节点（跳过公司节点下钻） | 内部 |
| handleClose | — | 关闭弹窗、清空过滤词并结束本次打开周期 | 内部 |
| handleInputClear | — | 输入框清除：清空已选并抛出空的 `update:modelValue` / `treeSubmit` | 内部 |
| filterNode | `(value, data)` | 树过滤判定（按 `orgName` 包含匹配） | 内部 |

## 适配器与数据约定

```ts
interface BaseAdapters {
	getCompanyTree?: (params?: Record<string, unknown>) => Promise<unknown>
}
```

- **调用方式**：`getCompanyTree()` 无入参；返回值可以是 Promise，也可以是同步数据对象；
- **响应结构**：`{ status: 0, data: { orgTreeDtoList: CompanyTreeNode[] } }`，成功判定复用 `src/utils` 的 `isResSuccess`（`status === 0`）；
- **失败**：`ElMessage.error(response.message || '组织架构加载失败')`，并清空旧树（避免弹窗展示过期组织架构）；
- **异常**：适配器同步抛错或 Promise 拒绝时 `console.error` + `ElMessage.error('组织架构加载失败')`，清空树与展开项，`loading` 复位；
- **未注入适配器**：内部 `getAdapter` 会 `console.warn` 提示缺少 `getCompanyTree`，组件清空树并复位 `loading`，不抛错；
- **节点字段**：`pkOrgId`（`node-key`，主键）、`orgName`（展示文本）、`orgType`（`1` 为公司，其余按部门处理）、`childList`（子节点）；
- **禁选标记**：`orgType === 1` 的节点被标记 `disabled`（递归处理，返回新对象，不修改接口原始数据）；
- **提交载荷**：`codes` 为部门 `pkOrgId` 数组，`names` 为部门 `orgName` 以 `、` 拼接，`nodes` 为部门节点数组（公司节点不参与）。

注入方式二选一（组件级优先）：

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		getCompanyTree: () => api.getCompanyTree()
	}
})
```

## 行为与状态

- **打开周期与复用**：每次聚焦打开弹窗都会加载；同一打开周期内重复触发（如程序化 focus）会复用已加载数据，不再请求。关闭弹窗或调用 `clearTree` 会结束本次周期，下次打开重新拉取；**加载失败不会标记为已加载**，下次聚焦会重试。
- **序号守卫**：每次请求带自增序号，只接受最新一次响应；过期响应的成功、失败、`finally` 全部丢弃，不会覆盖新数据或提前复位 `loading`。
- **同步适配器兼容**：适配器同步返回值与同步抛错都被显式处理，不会出现 `loading` 卡死。
- **展开策略**：加载成功后默认展开「前两级有子节点」的组织，并在 `nextTick` 里通过 `tree.store.nodesMap` 逐一手动 `expand()`——数据每次重新加载，`default-expanded-keys` 不再生效，只能手动展开。
- **过滤**：按 `orgName.includes(keyword)` 匹配（区分大小写）；清空过滤词或关闭弹窗会重置关键字。
- **公司禁选**：公司节点不可勾选；但勾选公司下全部部门时，`el-tree` 会把公司节点也置为整选态。收集时遇到公司节点会**跳过它继续向下**收集部门，避免得到空选择。
- **部门收集**：只取「最上层被勾选的部门」，其下级由该部门代表；不会把整棵子树的编码全部返回。
- **确认**：构建载荷 → 更新内部 `selectedCodes` / `selectedNames` → 抛 `update:modelValue` + `treeSubmit` → 关闭弹窗。
- **输入框清除**：清空内部已选并关闭弹窗，同时抛空的 `update:modelValue` + `treeSubmit`。
- **v-model 同步**：监听 `modelValue`（`immediate`）。传入非空数组时在树加载完成后回填勾选态，并按树数据反查组织名称写入输入框（父级切换记录/预置回显都能显示名称）；传入空数组 / `undefined` 时清空输入框名称回显与树勾选态，避免残留上一次文案。
- **空数据**：`el-tree` 的 `empty-text` 固定为「暂无数据」。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 公司节点为什么勾选不了？ | `orgType === 1` 的节点被标记 `disabled`，组件只允许选到部门 |
| v-model 预置了主键，输入框为什么是空的？ | 名称文案只由组件在确认 / 清空时维护；预置主键只恢复勾选态，不会反填名称，需用户确认一次才显示 |
| 调用 `clearTree()` 后父级数据还是旧的？ | `clearTree` 不同步回写、也不抛事件；页面重置时需自行把 v-model 置空（或改用输入框清除，那条路径会抛空事件） |
| 适配器同步返回数据可以吗？ | 可以，内部统一 `Promise.resolve` 包装；同步抛错也会被捕获并按失败分支复位 |
| 把整个公司的部门全选，提交结果为什么是部门列表？ | 收集时跳过公司节点继续向下取部门，公司节点不参与回填 |
| 接口返回 `status` 不为 0 会怎样？ | 提示响应 `message`（缺省「组织架构加载失败」），并清空旧树 |
| 关闭弹窗再打开会重复请求吗？为什么有时不请求？ | 关闭后打开周期结束，下次打开会重新请求；只有在**同一打开周期内**重复 focus 才复用 |
| 能改成单选部门或自定义弹窗宽度吗？ | 不支持，组件未提供对应 props；需要不同交互请用 [BaseOrgTree](./BaseOrgTree.md) 或自行封装 |
| 没注入 `getCompanyTree` 会报错吗？ | 不会抛错：控制台警告 + 弹窗空树，交互可用但无数据 |

## 相关组件

- [BaseOrgTree](./BaseOrgTree.md)：组织架构树，按 `orgCode` 选择并支持降级接口，与本组件的数据源与主键字段不同；
- [BaseAuth](./BaseAuth.md)：权限按钮，常与本组件出现在同一筛选工具栏；
- [BaseQueryEmployeeMultiple](./BaseQueryEmployeeMultiple.md)：人员多选，常与部门筛选组合使用。

<script setup lang="ts">
import { computed, ref } from 'vue'

const orgCodes = ref<string[]>([])
const companyTip = ref('（未选择）')

function handleCompanySubmit(payload: { codes: string[]; names: string }): void {
	companyTip.value = payload.codes.length ? `${payload.names}（${payload.codes.join('、')}）` : '（未选择）'
}

/** 页面重置演示：clearTree 只清内部状态，需要父级同步清空 v-model */
const resetTreeRef = ref<{ clearTree: () => void }>()
const resetOrgCodes = ref<string[]>([])
const resetTip = ref('选择部门确认后点「重置」，观察 clearTree 的效果')

function handleResetTreeSubmit(payload: { codes: string[]; names: string }): void {
	resetTip.value = `已选：${payload.names || '（空）'}`
}

function handleResetTree(): void {
	resetTreeRef.value?.clearTree()
	resetOrgCodes.value = []
	resetTip.value = 'clearTree() 已执行，父级 v-model 已同步清空（clearTree 不抛事件）'
}

/** 组件级同步适配器演示：直接返回数据对象，内部统一 Promise.resolve 包装 */
const syncOrgCodes = ref<string[]>([])
const syncTip = ref('（未选择）')
const syncCompanyAdapter = {
	getCompanyTree: () => ({
		status: 0,
		data: {
			orgTreeDtoList: [
				{
					pkOrgId: 'S001',
					orgName: '同步返回集团',
					orgType: 1,
					childList: [
						{ pkOrgId: 'S101', orgName: '同步人事部', orgType: 2 },
						{ pkOrgId: 'S102', orgName: '同步财务部', orgType: 2 }
					]
				}
			]
		}
	})
}

function handleSyncSubmit(payload: { codes: string[]; names: string }): void {
	syncTip.value = payload.names || '（空）'
}

/** treeSubmit 载荷演示：同时拿到 codes / names / nodes */
const submitOrgCodes = ref<string[]>([])
const submitOrgNames = ref('')
const submitNodes = ref<Array<{ pkOrgId: string; orgName: string }>>([])
const submitNodeText = computed(() =>
	submitNodes.value.length
		? `${submitNodes.value.length} 个：${submitNodes.value.map((node) => node.orgName).join('、')}`
		: '（空）'
)

function handleNameSubmit(payload: {
	codes: string[]
	names: string
	nodes: Array<{ pkOrgId: string; orgName: string }>
}): void {
	submitOrgCodes.value = payload.codes
	submitOrgNames.value = payload.names
	submitNodes.value = payload.nodes
}
</script>
