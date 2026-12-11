# BaseCompanyTree 公司组织树选择

公司组织树选择组件：输入框触发弹窗，勾选部门后通过 v-model 回传部门主键数组。公司节点自动置为不可选，只能选到部门。数据来自适配器 `getCompanyTree`。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseCompanyTree v-model="orgCodes" @tree-submit="handleCompanySubmit" />
		<div class="demo-tip">已选部门：{{ companyTip }}；v-model 主键：{{ orgCodes.join('、') || '（空）' }}</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const orgCodes = ref<string[]>([])
</script>

<template>
	<BaseCompanyTree v-model="orgCodes" @tree-submit="handleTreeSubmit" />
</template>
```

## Props

| 属性名     | 类型                    | 默认值      | 说明                                          |
| ---------- | ----------------------- | ----------- | --------------------------------------------- |
| modelValue | `string[]`              | `undefined` | v-model 绑定值：已选部门主键（`pkOrgId`）数组 |
| adapter    | `Partial<BaseAdapters>` | `null`      | 组件级适配器，优先于全局注入                  |

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(codes: string[])` | 确认选择或清空时回写部门主键数组 |
| treeSubmit | `{ codes: string[]; names: string; nodes: CompanyTreeNode[] }` | 确认时抛出选中部门主键、名称串（顿号分隔）与完整节点；清空时抛出空载荷 |

## 数据约定

- 适配器：`getCompanyTree()`（无入参）；
- 响应需为 `{ status: 0, data: { orgTreeDtoList } }`，`status !== 0` 时提示 `message` 并展示空树；
- 节点字段：`pkOrgId`（主键）、`orgName`（名称）、`orgType`、`childList`；
- `orgType === 1` 的节点视为公司，自动标记 `disabled`，公司节点不参与回填。

## 交互行为

- 点击（聚焦）输入框即打开弹窗并重新加载组织树；
- 弹窗内支持关键字过滤（按 `orgName` 包含匹配），默认展开前两级；
- 勾选结果只取「最上层被勾选的部门」：其下级由该部门代表；若整棵公司的部门全选（公司节点呈整选态），会跳过公司节点向下收集部门，不会得到空选择；
- 输入框展示已选部门名称（顿号分隔），可清空；清空会同步清空内部勾选，并抛出空的 `treeSubmit`；
- 确认：回写 `update:modelValue` + `treeSubmit` 并关闭弹窗；
- 取消：不修改已选值。

## 暴露方法

| 方法             | 说明                                   |
| ---------------- | -------------------------------------- |
| showTree         | 打开弹窗并加载数据                     |
| loadTreeData     | 重新加载组织树                         |
| filterNode       | `(value, data)` 过滤判定               |
| handleClose      | 关闭弹窗并清空过滤词                   |
| getSelectedNodes | 收集勾选部门节点                       |
| handleSubmit     | 确认选择                               |
| handleInputClear | 清空已选并抛出空 `treeSubmit`          |
| clearTree        | 清空内部已选状态（供父组件重置时调用） |

## 适配器注入

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		getCompanyTree: () => api.getCompanyTree()
	}
})
```

## 注意事项

- 已知限制：用 `v-model` 预置主键数组时，打开弹窗会恢复勾选状态，但输入框名称文案不会反填，需用户确认后才显示名称；
- 每次打开弹窗都会重新请求组织树；适配器缺失时弹窗展示空树并打印警告，不抛错；
- 页面重置时建议调用 `ref.clearTree()` 并同步清空外部 v-model。

<script setup lang="ts">
import { ref } from 'vue'

const orgCodes = ref<string[]>([])
const companyTip = ref('（未选择）')

function handleCompanySubmit(payload: { codes: string[]; names: string }): void {
	companyTip.value = payload.codes.length ? `${payload.names}（${payload.codes.join('、')}）` : '（未选择）'
}
</script>
