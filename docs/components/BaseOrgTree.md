# BaseOrgTree 组织架构树

自包含的组织架构树：输入框触发器 + 弹窗选择，支持多选 / 单选、关键字过滤与已选回填。数据首选适配器 `getUserOrgTree`（权限树），无效时自动降级到 `belongOrgTree`（所属单位树）。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseOrgTree @tree-submit="handleOrgSubmit" />
		<div class="demo-tip">已选组织：{{ orgTip }}</div>
	</div>
</ClientOnly>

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

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| defaultExpandedKeys | `string[]` | `['1001']` | 默认展开的节点 `orgCode` |
| clearable | `boolean` | `true` | 输入框是否可清空 |
| multiple | `boolean` | `true` | 是否多选；单组织场景（如新增）传 `false` |
| systemCode | `string` | `''` | 组织树所属系统标识；非空时传给 `getUserOrgTree({ systemCode })`，为空则不传 |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局注入 |

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| treeSubmit | `{ codes: string[]; names: string; nodes: OrgTreeNode[] }` | 确认时抛出选中组织编码数组、名称串（顿号分隔）与完整节点；清空输入时抛出空载荷 |

组件不使用 v-model；选中结果通过 `treeSubmit` 通知父级。

## 数据约定

- 首选接口：`getUserOrgTree(params?)`，读取 `res.data[0]` 作为根节点；
- 降级接口：`belongOrgTree()`，需返回 `{ message: 'success', data }`，`data` 作为根节点；
- 首选树无效的判定：未注入、`data` 为空、或仅一个 `STATISTICS_ROOT` 节点且无子节点；
- 两者都不可用：`ElMessage.warning('获取组织架构数据失败')` 并展示空树；
- 节点字段：`orgCode`（主键）、`orgName`（名称）、`childList`（子节点）。

## 交互行为

- 点击输入框打开弹窗并加载组织树；弹窗内支持关键字过滤与「清空已选项」按钮；
- 回填：`open({ orgCodeList, orgNameList })` 或 `setValue(同参)` 同步已选状态（`setValue` 不打开弹窗）；
- 多选：记录全部勾选节点；单选：只保留当前点击的节点；
- 确认收集规则：勾选节点直接收集；半选（`indeterminate`）节点继续向下钻取，最终取叶子层选中节点；
- 取消：关闭弹窗；若此前无已选值则同时清空勾选状态，已有选中值则保留；
- 输入框展示已选名称；点击清空（clear）会清空已选并抛出空的 `treeSubmit`。

## 暴露方法

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| open | `({ orgCodeList?, orgNameList? })` | 回填已选并打开弹窗 |
| setValue | `({ orgCodeList?, orgNameList? })` | 只同步已选状态，不打开弹窗 |
| showTree | 事件对象 | 阻止输入并打开弹窗 |
| loadTreeData | — | 重新加载组织树 |
| getSelectedNodes | — | 收集当前勾选节点 |
| handleSubmit | — | 确认选择并抛出事件 |
| clearTree | — | 清空已选并重建树 |
| handleInputClear | — | 清空已选并抛出空 `treeSubmit` |
| handleClose / filterNode / handleCheckChange / isValidTreeData | — | 内部行为，兼容旧版调用 |

## 适配器注入

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		getUserOrgTree: (params) => api.getUserOrgTree(params),
		belongOrgTree: () => api.belongOrgTree()
	}
})
```

## 注意事项

- 弹窗每次打开都会重新请求组织树；
- 组织树加载失败（接口异常）时额外 `ElMessage.error('加载组织架构数据失败')`；
- 清空输入框会抛出空 `treeSubmit`，父级需按此重置查询条件；弹窗内「清空已选项」按钮只清空勾选状态，不抛事件，需确认后才生效；
- 单选模式基于「点击时保留当前节点」实现，程序化回填多个编码时以最后一次勾选为准。

<script setup lang="ts">
import { ref } from 'vue'

const orgTip = ref('（未选择）')

function handleOrgSubmit(payload: { codes: string[]; names: string }): void {
	orgTip.value = payload.codes.length ? `${payload.names}（${payload.codes.join('、')}）` : '（未选择）'
}
</script>
