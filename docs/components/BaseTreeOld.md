# BaseTreeOld 组织架构树（旧版）

纯弹窗的组织架构树（无输入框触发器）：由页面通过 `ref.open()` 打开，左树右无、带搜索与「清空已选项」。数据加载规则与 [BaseOrgTree](./BaseOrgTree.md) 相同（首选 `getUserOrgTree`，自动降级 `belongOrgTree`）。

> 新页面建议使用 BaseOrgTree；本组件用于兼容旧页面（如确认单明细页）。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const treeOldRef = ref()

function openTree(): void {
	treeOldRef.value.open({ orgCodeList: [], orgNameList: '' })
}

function handleTreeSubmit(payload: { codes: string[]; names: string; nodes: unknown[] }): void {
	// 使用选中结果
}
</script>

<template>
	<BaseTreeOld ref="treeOldRef" @tree-submit="handleTreeSubmit" />
	<el-button @click="openTree">选择组织</el-button>
</template>
```

## Props

| 属性名              | 类型                    | 默认值     | 说明                         |
| ------------------- | ----------------------- | ---------- | ---------------------------- |
| defaultExpandedKeys | `string[]`              | `['1001']` | 默认展开的节点 `orgCode`     |
| adapter             | `Partial<BaseAdapters>` | `null`     | 组件级适配器，优先于全局注入 |

## Events

| 事件名     | 参数                                                       | 说明                                     |
| ---------- | ---------------------------------------------------------- | ---------------------------------------- |
| treeSubmit | `{ codes: string[]; names: string; nodes: OrgTreeNode[] }` | 确认时抛出选中组织编码、名称串与完整节点 |

## 数据约定

- 首选 `getUserOrgTree()`（不传 `systemCode`），读取 `res.data[0]`；
- 首选无效时降级 `belongOrgTree()`，需返回 `{ message: 'success', data }`；
- 均不可用：`ElMessage.warning('获取组织架构数据失败')` 并展示空树；
- 节点字段：`orgCode`、`orgName`、`childList`。

## 与 BaseOrgTree 的差异

| 能力                       | BaseTreeOld             | BaseOrgTree               |
| -------------------------- | ----------------------- | ------------------------- |
| 触发方式                   | 仅 `ref.open()` 打开    | 输入框触发 + `ref.open()` |
| 输入框 / 清空回填          | 无                      | 有                        |
| 单选                       | 不支持（固定多选）      | `multiple=false`          |
| `clearable` / `systemCode` | 无                      | 有                        |
| 清空已选项                 | 清空后延迟 100ms 重建树 | 清空后立即重建树          |
| 取消行为                   | 直接关闭，保留已选状态  | 无已选时清空勾选          |

## 暴露方法

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| open | `({ orgCodeList?, orgNameList? })` | 回填已选并打开弹窗 |
| handleSubmit | — | 确认选择并抛出事件 |
| clearTree | — | 清空已选项并重建树 |
| handleClose | — | 关闭弹窗 |
| loadTreeData | — | 重新加载组织树 |
| getSelectedNodes | — | 收集勾选节点（勾选节点直接取，半选下钻） |
| showTree | 事件对象 | 兼容旧签名，内部等价于 open |
| handleCheckChange / filterNode / isValidTreeData | — | 内部行为，兼容旧版调用 |

## 注意事项

- 弹窗使用 `destroy-on-close`，关闭后内容销毁；
- 每次打开都会重新请求组织树；
- 组件卸载时会清理重建树的延迟定时器，无内存泄漏风险；
- 选择结果只通过 `treeSubmit` 抛出，无 v-model。
