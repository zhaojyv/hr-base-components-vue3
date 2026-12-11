# BaseAuth 权限按钮

权限树驱动的显隐容器：宿主把权限树通过 `treeData` 传入，组件内部按 `permission` 匹配规则判定是否渲染默认插槽。不依赖任何适配器。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseAuth :permission="['attendance:export']" :tree-data="treeData">
			<el-button type="primary">导出（有权限）</el-button>
		</BaseAuth>
		<BaseAuth :permission="['attendance:delete']" :tree-data="treeData">
			<el-button type="danger">删除（无权限）</el-button>
		</BaseAuth>
		<div class="demo-tip">默认按 permissionUrl 匹配：导出命中 treeData 正常渲染；删除未命中 attendance:delete，整个按钮不渲染。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { usePermissionStore } from '@/stores/permission'

const permissionStore = usePermissionStore()
</script>

<template>
	<BaseAuth
		:permission="['attendance:export']"
		:tree-data="permissionStore.permissionList"
		:system-code="permissionStore.systemCode"
	>
		<el-button type="primary">导出</el-button>
	</BaseAuth>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| permission | `string[]` | `[]` | 权限标识列表；为空时恒不渲染 |
| type | `string \| number` | `1` | 匹配模式：`1` 单个权限；`2` 多个全部满足；`3` 多个满足其一 |
| matchType | `'url' \| 'code'` | `'url'` | 匹配字段：`url` 按节点 `permissionUrl` 匹配；`code` 按节点 `permissionCode` 匹配 |
| treeData | `PermissionNode[]` | `[]` | 权限树；匹配时始终递归 `children` |
| systemCode | `string` | `undefined` | 可选；权限树混合多系统节点时传入，仅匹配 `systemCode` 相同的节点 |

`PermissionNode` 结构：

```ts
interface PermissionNode {
	systemCode?: string
	permissionUrl?: string
	permissionCode?: string
	children?: PermissionNode[]
}
```

## Slots

| 插槽名  | 说明                                       |
| ------- | ------------------------------------------ |
| default | 命中权限时渲染的内容（通常为 `el-button`） |

## 匹配规则

- `type = 1`：`permission` 中任一标识命中即显示；
- `type = 2`：`permission` 中全部标识命中才显示；
- `type = 3`：`permission` 中任一标识命中即显示（与 `1` 在使用单个标识时等价）；
- 传入 `systemCode` 后：节点 `systemCode` 必须与之相等才参与匹配（节点未声明 `systemCode` 时也不匹配）；
- `treeData` 为空或 `permission` 为空：判定为无权限（隐藏），不抛错。

## 工具函数

`checkPermissionCodes` 与组件使用同一套匹配规则，可在组件外（路由守卫、表格列显隐等）复用：

```ts
import { checkPermissionCodes } from 'hr-base-components-vue3'

const allowed = checkPermissionCodes(treeData, systemCode, {
	codes: ['attendance:export'],
	type: 1,
	matchType: 'url'
})
```

## 注意事项

- 权限树异步加载无需手动刷新：`treeData` 为响应式数据，加载完成后显隐自动更新；
- 命中时外层渲染 `div.authBtn`（`inline-block`，右侧间距 `10px`），多个 BaseAuth 并排时自动分隔，且与相邻 `el-button` 之间自动补 `10px` 间距。

<script setup lang="ts">
const treeData = [
	{
		permissionUrl: 'attendance:query',
		permissionCode: 'attendance:query',
		children: [{ permissionUrl: 'attendance:export', permissionCode: 'attendance:export' }]
	}
]
</script>
