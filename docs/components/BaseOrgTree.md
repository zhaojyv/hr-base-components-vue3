# BaseOrgTree 组织架构树

自包含的组织架构树选择器：内置输入框触发器与弹窗树，支持多选 / 单选、关键字过滤、已选回填与清空。数据首选适配器 `getUserOrgTree`（权限树），返回无效时自动降级到 `belongOrgTree`（所属单位树）。组件**不使用 v-model**，选中结果通过 `treeSubmit` 抛出。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseOrgTree @tree-submit="handleOrgSubmit" />
		<div class="demo-tip">已选组织：{{ orgTip }}</div>
	</div>
</ClientOnly>

## 适用场景

- 列表页按组织筛选（多选，回传 `codes` 供查询接口使用）；
- 新增 / 编辑表单中只允许选一个组织（`multiple=false`）；
- 编辑页需要预置已选组织并在弹窗打开时回填勾选；
- 组织数据来自权限树（`getUserOrgTree`）或所属单位树（`belongOrgTree`）两种来源。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const orgTreeRef = ref()
const orgCodes = ref<string[]>([])

function handleTreeSubmit(payload: { codes: string[]; names: string; nodes: unknown[] }): void {
	orgCodes.value = payload.codes
	// 按 codes 重新查询列表
}

// 编辑回显（不打开弹窗）
function setDefault(): void {
	orgTreeRef.value.setValue({ orgCodeList: ['1001'], orgNameList: '总部' })
}

// 打开弹窗（带已选回填）
function openTree(): void {
	orgTreeRef.value.open({ orgCodeList: orgCodes.value, orgNameList: '' })
}
</script>

<template>
	<BaseOrgTree ref="orgTreeRef" :multiple="false" @tree-submit="handleTreeSubmit" />
</template>
```

- 输入框只是触发器：聚焦后组件会立即失焦并打开弹窗，用户不能在输入框里直接输入组织名称；
- 输入框展示的文案由组件维护（确认选择后回填 `names`），`title` 展示完整名称便于悬浮查看。

## 进阶用法

### 编辑态回显 + 打开弹窗带已选

`setValue` 只同步已选状态、不打开弹窗；`open` 会回填已选并打开弹窗（打开时重新拉取组织树）：

<ClientOnly>
	<div class="demo-block">
		<BaseOrgTree
			ref="orgEditRef"
			@tree-submit="handleOrgEditSubmit"
		/>
		<div style="margin-top: 8px">
			<el-button @click="mockOrgDetail">模拟编辑回显（setValue）</el-button>
			<el-button @click="openOrgEdit">打开弹窗（带已选）</el-button>
		</div>
		<div class="demo-tip">已选组织：{{ orgEditText }}；{{ orgEditStatus }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { getDetail } from '@/api/attendance'

const orgTreeRef = ref()
const orgCodes = ref<string[]>([])
const orgNames = ref('')

onMounted(async () => {
	const detail = await getDetail()
	orgCodes.value = detail.orgCodes
	orgNames.value = detail.orgNames
	// 只回显，不弹窗（orgNameList 决定输入框文案，不传则为空）
	orgTreeRef.value?.setValue({ orgCodeList: orgCodes.value, orgNameList: orgNames.value })
})

function handleSubmit(payload: { codes: string[]; names: string }): void {
	orgCodes.value = payload.codes
	orgNames.value = payload.names
}

function editOrg(): void {
	orgTreeRef.value?.open({ orgCodeList: orgCodes.value, orgNameList: orgNames.value })
}
</script>

<template>
	<div style="display: flex; gap: 8px">
		<BaseOrgTree ref="orgTreeRef" @tree-submit="handleSubmit" />
		<el-button @click="editOrg">修改组织</el-button>
	</div>
</template>
```

### 多选筛选 + 清空联动

多选下 `treeSubmit` 回传全部勾选编码；点击输入框的清除按钮会抛出一个空载荷，页面据此重置查询条件：

<ClientOnly>
	<div class="demo-block">
		<BaseOrgTree @tree-submit="handleOrgFilterSubmit" />
		<div class="demo-tip">
			orgCodes：{{ JSON.stringify(orgFilterCodes) }}；模拟查询结果：{{ orgFilterRowsText }}（点击输入框清除按钮会回传空载荷，结果恢复全量）
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const orgCodes = ref<string[]>([])
const list = ref<unknown[]>([])

function handleOrgSubmit(payload: { codes: string[] }): void {
	orgCodes.value = payload.codes
	// codes 为空数组即代表用户清空了组织筛选
	refresh()
}

async function refresh(): Promise<void> {
	list.value = await queryList({ orgCodes: orgCodes.value })
}
</script>

<template>
	<BaseOrgTree @tree-submit="handleOrgSubmit" />
</template>
```

### 组件级适配器注入

组件级 `adapter` 优先于 `app.use` 注入的全局适配器，适合某个页面组织树来源不同：

<ClientOnly>
	<div class="demo-block">
		<BaseOrgTree
			:adapter="orgCustomAdapter"
			system-code="attendance"
			@tree-submit="handleOrgAdapterSubmit"
		/>
		<div class="demo-tip">{{ orgAdapterTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import type { BaseAdapters } from 'hr-base-components-vue3'
import { getUserOrgTree, belongOrgTree } from '@/api/org'

const orgAdapters: Partial<BaseAdapters> = {
	getUserOrgTree: (params) => getUserOrgTree(params),
	belongOrgTree: () => belongOrgTree()
}
</script>

<template>
	<BaseOrgTree :adapter="orgAdapters" system-code="attendance" @tree-submit="handleSubmit" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| defaultExpandedKeys | `string[]` | `['1001']` | 默认展开的节点 `orgCode`；每次 `open` / 输入框聚焦打开弹窗前都会重置为该值并应用到已渲染节点 |
| clearable | `boolean` | `true` | 输入框是否显示清除按钮；清除会清空已选并抛出空 `treeSubmit` |
| multiple | `boolean` | `true` | 是否多选；单组织场景（如新增）传 `false`（行为见「行为与状态」，非严格单选） |
| checkStrictly | `boolean` | `false` | 父子节点是否不关联（透传 `el-tree` 的 `check-strictly`）：默认级联勾选，回显只含父级编码时会把全部子节点勾上、提交范围被放大；需要「回显什么就提交什么」的场景传 `true` |
| systemCode | `string` | `''` | 组织树所属系统标识；非空时以 `{ systemCode }` 调用 `getUserOrgTree`，为空字符串时不传参（保持既有接口行为） |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局注入 |

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| treeSubmit | `{ codes: string[]; names: string; nodes: OrgTreeNode[] }` | 点击「确定」时抛出选中组织编码数组、名称串（顿号 `、` 分隔）与完整节点；输入框清除或清空后确认时抛出 `{ codes: [], names: '', nodes: [] }` |

组件没有 `update:modelValue`，选中结果只能通过 `treeSubmit` 获得；需要回显时调用 `open` / `setValue`。

## Slots

无自定义插槽：树节点模板固定渲染 `orgName`，未开放 `el-tree` 的节点插槽与 `empty` 插槽。

## 暴露方法

> 全部方法均为内部实现，**非稳定 API**：仅为兼容旧版 `$refs` 调用而保留，后续版本可能调整或移除。业务优先使用 `treeSubmit`；确需程序化操作时只用 `open` / `setValue` / `clearTree`。

| 方法              | 参数                               | 说明                                           | 稳定性 |
| ----------------- | ---------------------------------- | ---------------------------------------------- | ------ |
| open              | `({ orgCodeList?, orgNameList? })` | 回填已选编码 / 名称并打开弹窗（触发重新加载）  | 常用   |
| setValue          | `({ orgCodeList?, orgNameList? })` | 只同步已选状态，不打开弹窗、不加载数据         | 常用   |
| clearTree         | —                                  | 清空已选与过滤词；弹窗打开时同步重置树勾选（关闭时跳过，下次打开按空勾选重建数据） | 常用   |
| handleSubmit      | —                                  | 确认选择：收集勾选、抛 `treeSubmit` 并关闭弹窗 | 内部   |
| getSelectedNodes  | —                                  | 收集当前勾选节点（勾选即取、半选下钻；`checkStrictly` 下同时下钻未勾选分支以找到独立勾选的子节点） | 内部   |
| showTree          | `(event: FocusEvent)`              | 输入框聚焦处理：失焦并打开弹窗                 | 内部   |
| loadTreeData      | —                                  | 重新加载组织树（含降级逻辑）                   | 内部   |
| handleClose       | —                                  | 关闭弹窗；无已选值时顺带清空勾选与输入框文案   | 内部   |
| handleCheckChange | `(data, checked)`                  | 勾选变化处理（单选时重置为当前节点）           | 内部   |
| filterNode        | `(value, data)`                    | 树过滤判定（按 `orgName` 包含匹配）            | 内部   |
| handleInputClear  | —                                  | 输入框清除：清空已选并抛出空 `treeSubmit`      | 内部   |
| isValidTreeData   | `(res)`                            | 判定首选接口返回的树是否有效                   | 内部   |

## 适配器与数据约定

```ts
interface BaseAdapters {
	getUserOrgTree?: (params?: { systemCode?: string }) => Promise<unknown>
	belongOrgTree?: () => Promise<unknown>
}
```

- **首选** `getUserOrgTree`：`systemCode` 非空时入参为 `{ systemCode }`，否则无参调用；响应读取 `res.data[0]` 作为根节点（**只取第一个根节点**，即使 `data` 有多项）；
- **有效性判定**（`isValidTreeData`）：`res.data` 非空、`data[0]` 存在，且不满足「`orgCode === 'STATISTICS_ROOT'` 且无子节点」；空树或仅有空的 `STATISTICS_ROOT` 视为无效；
- **降级** `belongOrgTree`：无参调用，响应需满足 `message === 'success'` 且 `data` 存在（注意判定的是 `message` 字符串，**不是** `status === 0`），`data` 作为根节点使用；
- **两者都不可用**（首选未注入 / 无效且降级未注入或返回失败）：`ElMessage.warning('获取组织架构数据失败')`，弹窗展示空树**并禁用「确定」**（避免提交空树清空父级已选范围）；
- **接口异常**：`console.error` + `ElMessage.error('加载组织架构数据失败')`，弹窗展示空树；
- **未注入适配器**：内部 `getAdapter` 会 `console.warn` 提示缺少 `getUserOrgTree` / `belongOrgTree`，组件不抛错；
- **节点字段**：`orgCode`（`node-key`，主键）、`orgName`（展示文本）、`childList`（子节点）；
- **提交载荷**：`codes` 为 `orgCode` 数组，`names` 为 `orgName` 以 `、` 拼接，`nodes` 为选中节点原始数据数组。

注入方式二选一（组件级优先）：

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		getUserOrgTree: (params) => api.getUserOrgTree(params),
		belongOrgTree: () => api.belongOrgTree()
	}
})
```

## 行为与状态

- **打开即加载**：监听弹窗可见性，每次打开都会重新请求组织树（无缓存）；加载完成后在 `nextTick` 中把 `checkedKeys` 写回树。加载带请求序号：快速关闭重开只接受最新一次响应，组件卸载后在途响应直接丢弃。
- **默认展开**：`open` 时把 `expandedKeys` 重置为 `defaultExpandedKeys`，再交给 `el-tree` 的 `default-expanded-keys`；对已渲染节点会即时展开，对首次挂载的节点在创建时展开。
- **加载态**：树区域 `v-loading`，弹窗「确定」按钮在加载期间**及加载失败后**禁用（失败后点确定会把空树提交出去、清空父级已选范围）；下次重新打开加载成功后恢复可用。
- **过滤**：弹窗内按 `orgName.includes(keyword)` 匹配（区分大小写、空关键字显示全部），清空过滤词或关闭弹窗会重置关键字。
- **勾选与收集**：勾选节点直接收集；半选（`indeterminate`）节点继续向下钻取，最终只返回「最上层被勾选的节点」，不会把整棵子树的每个编码都塞进 `codes`。
- **单选现状（非严格单选）**：`multiple=false` 时每次勾选后立即把勾选集合重置为当前点击节点（`setCheckedKeys([orgCode])`）。由于 `el-tree` 默认级联勾选，被点击父节点的子节点仍会显示为勾选态，因此它不是严格意义上的单选控件；但提交收集只取最上层勾选节点，`treeSubmit.codes` 通常只包含最后点击的那个编码。
- **回填**：`open` / `setValue` 传入的 `orgCodeList` 会写入内部 `selectedCodes` 与 `checkedKeys`，树加载完成后按编码勾选；编码不在当前树中的项会被忽略（不勾选），输入框文案仍按 `orgNameList` 显示。
- **确认**：收集节点 → 构造载荷 → 回写输入框文案与 `selectedCodes` → 抛 `treeSubmit` → 关闭弹窗。
- **取消 / 关闭**：清空过滤词；若当前没有已选值（`selectedCodes` 为空）则同时清空勾选、`selectedCodes` 与输入框文案；若已有确认过的选择则保留原值（未确认的临时勾选在下次打开时按已选值重新同步）。
- **「清空已选项」按钮**：只清空内部勾选与输入框（通过 `setCheckedKeys` 重置勾选，**不抛事件**）；点「确定」后才会抛出空载荷。输入框清除图标在弹窗关闭时不会触碰树实例，因此数千节点的真实权限树下同样能即时清空。
- **输入框清除**：清空已选 + 重建树，并立即抛出空 `treeSubmit`，父级可直接据此重置查询。
- **空树**：未设置 `empty-text`，展示 `el-tree` 默认的空数据文案。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么弹窗里只显示一个根节点？ | 首选接口只取 `res.data[0]`；多根场景需要后端合并成一棵树，或自行调整适配器返回结构 |
| `multiple=false` 为什么还能勾选多个？ | 不是严格单选：每次点击后勾选集合会重置为当前节点，但级联勾选让子节点显示为勾选态；提交只收集最上层节点，所以 `codes` 通常只有一个 |
| 传了 `systemCode` 为什么没生效？ | 只有非空字符串才会作为入参传给 `getUserOrgTree`；空串表示不传（保持旧接口行为），降级接口 `belongOrgTree` 也不接收该参数 |
| 接口返回空数组 / 只有空 `STATISTICS_ROOT` 会怎样？ | 判定为无效，自动降级 `belongOrgTree`；降级也失败时提示「获取组织架构数据失败」并展示空树 |
| 编辑回显后树里没有打勾？ | 回填的编码必须存在于当前树中；树加载完成后才按编码勾选，编码不存在（或被降级接口换成了另一套编码）则无法勾选，但输入框文案仍显示 |
| 输入框清除和弹窗内「清空已选项」有什么区别？ | 前者立即抛出空 `treeSubmit`；后者只清本地勾选（不抛事件），需点「确定」才抛出空载荷 |
| 关闭弹窗会丢掉已确认的选择吗？ | 不会。只有当前没有已选值时才清空；已有确认结果会保留并在下次打开时回填 |
| 每次打开都会重新请求接口吗？ | 会。组件没有请求缓存，`open` / 聚焦打开都会重新加载；接口较慢时可在外层做 loading 或缓存 |
| 为什么输入框里打不了字？ | 输入框只作触发器，聚焦后立即失焦并打开弹窗，名称文案由组件维护 |

## 相关组件

- [BaseAuth](./BaseAuth.md)：权限按钮；其权限树与 `getUserOrgTree` 返回的树常来自同一数据源；
- [BaseCompanyTree](./BaseCompanyTree.md)：公司-部门树选择，按 `pkOrgId` 回传并对公司节点禁选；
- [BaseQueryEmployeeMultiple](./BaseQueryEmployeeMultiple.md)：人员维度筛选，常与组织筛选组合使用。

<script setup lang="ts">
import { computed, ref } from 'vue'

const orgTip = ref('（未选择）')

function handleOrgSubmit(payload: { codes: string[]; names: string }): void {
	orgTip.value = payload.codes.length ? `${payload.names}（${payload.codes.join('、')}）` : '（未选择）'
}

/** 编辑态回显 + 打开弹窗带已选演示 */
const orgEditRef = ref<{
	setValue: (data: { orgCodeList?: string[]; orgNameList?: string }) => void
	open: (data: { orgCodeList?: string[]; orgNameList?: string }) => void
}>()
const orgEditCodes = ref<string[]>([])
const orgEditNames = ref('')
const orgEditStatus = ref('（未操作）')
const orgEditText = computed(() =>
	orgEditCodes.value.length ? `${orgEditNames.value}（${orgEditCodes.value.join('、')}）` : '（未选择）'
)

function handleOrgEditSubmit(payload: { codes: string[]; names: string }): void {
	orgEditCodes.value = payload.codes
	orgEditNames.value = payload.names
	orgEditStatus.value = '已通过弹窗确认选择'
}

function mockOrgDetail(): void {
	// 模拟接口返回详情：只回显，不弹窗
	orgEditCodes.value = ['1002']
	orgEditNames.value = '研发中心'
	orgEditRef.value?.setValue({ orgCodeList: orgEditCodes.value, orgNameList: orgEditNames.value })
	orgEditStatus.value = '已 setValue 回显（未打开弹窗）'
}

function openOrgEdit(): void {
	orgEditRef.value?.open({ orgCodeList: orgEditCodes.value, orgNameList: orgEditNames.value })
	orgEditStatus.value = '已回填已选并打开弹窗'
}

/** 多选筛选 + 清空联动演示 */
const orgFilterCodes = ref<string[]>([])
const orgFilterRows = [
	{ staffName: '孙七', orgCode: '1001', orgName: '演示总部' },
	{ staffName: '张三', orgCode: '1002', orgName: '研发中心' },
	{ staffName: '李四', orgCode: '10021', orgName: '前端组' },
	{ staffName: '王五', orgCode: '1003', orgName: '运营中心' },
	{ staffName: '赵六', orgCode: '10022', orgName: '后端组' }
]
/** 演示树的上级链路：选中上级时，下级组织的行也应命中 */
const orgFilterParents: Record<string, string[]> = {
	'1002': ['1001'],
	'10021': ['1002', '1001'],
	'10022': ['1002', '1001'],
	'1003': ['1001']
}
const orgFilterRowsText = computed(() => {
	const rows = orgFilterCodes.value.length
		? orgFilterRows.filter((row) =>
				orgFilterCodes.value.some(
					(code) => row.orgCode === code || (orgFilterParents[row.orgCode] || []).includes(code)
				)
			)
		: orgFilterRows
	return rows.length ? rows.map((row) => `${row.staffName}（${row.orgName}）`).join('、') : '无匹配数据'
})

function handleOrgFilterSubmit(payload: { codes: string[] }): void {
	orgFilterCodes.value = payload.codes
}

/** 组件级适配器演示：返回与全局 mock 不同的考勤系统组织树 */
const orgCustomAdapter = {
	getUserOrgTree: () =>
		new Promise((resolve) => {
			setTimeout(() => {
				resolve({
					data: [
						{
							orgCode: 'ATT01',
							orgName: '考勤系统总部',
							childList: [
								{ orgCode: 'ATT02', orgName: '考勤产品组' },
								{ orgCode: 'ATT03', orgName: '考勤研发组' }
							]
						}
					]
				})
			}, 200)
		})
}
const orgAdapterTip = ref('（未选择；点击输入框打开的是组件级适配器返回的考勤系统组织树）')

function handleOrgAdapterSubmit(payload: { codes: string[]; names: string }): void {
	orgAdapterTip.value = payload.codes.length
		? `已选：${payload.names}（${payload.codes.join('、')}）`
		: '（未选择，组件级适配器已生效）'
}
</script>
