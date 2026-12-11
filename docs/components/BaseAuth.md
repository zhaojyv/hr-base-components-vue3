# BaseAuth 权限按钮

权限树驱动的显隐容器：宿主把后端下发的权限树通过 `treeData` 传入，组件内部按 `permission` + `type` + `matchType` + `systemCode` 完成匹配，命中才渲染默认插槽。组件不读取任何适配器、不维护全局权限状态，权限树的获取、缓存与刷新全部由宿主负责。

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

## 适用场景

- 工具栏、操作列按钮按后端权限树控制显隐；
- 同一页面混合多套系统的权限节点，需要限定只匹配本系统（`systemCode`）；
- 权限树异步加载：树未返回时按钮保持隐藏，加载完成后自动出现；
- 需要在组件外（路由守卫、表格列、导出前拦截）复用同一套匹配规则。

## 基础用法

权限树通常来自权限 store / 接口，组件只做匹配：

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

- 未命中时**不输出任何 DOM**（不是 `v-show` 隐藏），不会占位；
- 命中时渲染外层 `div.authBtn` 包裹插槽内容，多个按钮并排时自动补间距（见「行为与状态」）。

## 进阶用法

### 多权限组合与按 code 匹配

`type` 控制「满足其一」还是「全部满足」，`matchType` 控制比对哪个字段（示例中 `treeData` 已在 `<script setup>` 内声明）：

```vue
<template>
	<!-- 两个权限满足其一（type=3；只传一个标识时与 type=1 等价） -->
	<BaseAuth :permission="['attendance:export', 'attendance:exportAll']" :type="3" :tree-data="treeData">
		<el-button>导出</el-button>
	</BaseAuth>

	<!-- 两个权限必须同时满足（type=2） -->
	<BaseAuth :permission="['attendance:edit', 'attendance:audit']" :type="2" :tree-data="treeData">
		<el-button>审批并修改</el-button>
	</BaseAuth>

	<!-- 按 permissionCode 匹配：后端按钮编码与路由 url 不一致时使用 -->
	<BaseAuth :permission="['ATT_EXPORT']" match-type="code" :tree-data="treeData">
		<el-button>导出（按 code）</el-button>
	</BaseAuth>
</template>
```

### 权限树异步加载

`treeData` 是响应式的，加载完成后显隐自动重算，无需手动刷新：

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { PermissionNode } from 'hr-base-components-vue3'
import { getPermissionTree } from '@/api/permission'

const treeData = ref<PermissionNode[]>([])
const systemCode = ref<string>()

onMounted(async () => {
	// 未返回前 treeData 为 []，所有按钮保持隐藏，不会先渲染再消失
	treeData.value = await getPermissionTree()
	systemCode.value = 'attendance'
})
</script>

<template>
	<BaseAuth :permission="['attendance:export']" :tree-data="treeData" :system-code="systemCode">
		<el-button type="primary">导出</el-button>
	</BaseAuth>
</template>
```

### 在组件外复用匹配规则

`checkPermissionCodes` 与组件使用同一套规则，可在路由守卫、表格列、导出拦截中复用：

```ts
import { checkPermissionCodes } from 'hr-base-components-vue3'

// 无 systemCode 时必须显式传 undefined（第二个参数必填）
const canExport = checkPermissionCodes(treeData.value, systemCode.value, {
	codes: ['attendance:export'],
	type: 1,
	matchType: 'url'
})

// 路由守卫
router.beforeEach((to) => {
	if (
		to.meta.permission &&
		!checkPermissionCodes(treeData.value, undefined, {
			codes: [to.meta.permission as string],
			type: 1,
			matchType: 'url'
		})
	) {
		return false
	}
})
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| permission | `string[]` | `[]` | 权限标识列表；为空数组时恒不渲染（判定为无权限） |
| type | `string \| number` | `1` | 匹配模式：`1` 任一满足、`2` 全部满足、`3` 任一满足；其他值一律判定为无权限 |
| matchType | `'url' \| 'code'` | `'url'` | 匹配字段：`url` 比对节点 `permissionUrl`，`code` 比对节点 `permissionCode`；validator 仅放行这两个值，非 `'code'` 一律按 `permissionUrl` 匹配 |
| treeData | `PermissionNode[]` | `[]` | 权限树；匹配时始终递归 `children`（任意层级命中即算命中） |
| systemCode | `string` | `undefined` | 当前系统标识；传入时只匹配 `systemCode` 相同的节点，未声明该字段的节点不参与匹配；整棵树都没有该字段时降级为不过滤并告警 |

`PermissionNode` 结构（`src/utils/permission.ts`）：

```ts
interface PermissionNode {
	systemCode?: string
	permissionUrl?: string
	permissionCode?: string
	children?: PermissionNode[]
}
```

## Events

无。组件是纯 props 驱动的显隐容器，不抛出任何事件。

## Slots

| 插槽名  | 说明                                                         |
| ------- | ------------------------------------------------------------ |
| default | 命中权限时渲染的内容（通常为 `el-button`，也可以是任意节点） |

## 暴露方法

无。组件未定义 `defineExpose`，不提供实例方法；显隐完全由 props 决定。

## 适配器与数据约定

**组件不依赖适配器**：不调用 `getAdapter`，也不读取 `app.use` 注入的全局适配器，权限树必须由宿主通过 `treeData` 传入。

`checkPermissionCodes(menuList, systemCode, options)` 也从包入口导出，签名如下：

```ts
import type { HasPermissionOptions, PermissionNode } from 'hr-base-components-vue3'

interface HasPermissionOptions {
	codes: string[]
	type: string | number
	matchType: 'url' | 'code'
}

function checkPermissionCodes(
	menuList: PermissionNode[] = [],
	systemCode: string | undefined,
	options: HasPermissionOptions
): boolean
```

判定规则：

- `codes` 为空数组 → `false`；
- `type == 1 || type == 3` → `codes.some(命中)`；`type == 2` → `codes.every(命中)`；其他值 → `false`；
- 匹配字段由 `matchType` 决定：`'code'` → `permissionCode`，其余 → `permissionUrl`；
- 单节点命中条件：该节点 `systemCode` 匹配（未传 `systemCode` 时视为匹配）且对应字段值 === 权限标识；
- 递归：无论当前节点是否命中，都会继续遍历其 `children`（父节点 `systemCode` 不匹配不影响子节点参与匹配）。

几组典型结果（树中节点 `systemCode` 均为 `'attendance'`）：

| permission                                   | type | systemCode  | 结果                   |
| -------------------------------------------- | ---- | ----------- | ---------------------- |
| `['attendance:export']`                      | `1`  | 不传        | 命中即显示             |
| `['attendance:export', 'attendance:delete']` | `2`  | 不传        | 只要有一个不存在就隐藏 |
| `['attendance:edit', 'attendance:audit']`    | `3`  | 不传        | 命中任意一个就显示     |
| `['attendance:export']`                      | `1`  | `'recruit'` | 隐藏（节点系统不匹配） |

## 行为与状态

- **响应式重算**：显隐由 `computed` 计算，`permission` / `type` / `matchType` / `treeData` / `systemCode` 任一变化都会重新判定；权限树异步到达后按钮自动出现。
- **systemCode 降级**：传了 `systemCode` 但整棵树没有任何节点声明 `systemCode` 字段时，组件会忽略系统过滤（避免所有按钮被静默隐藏）并 `console.warn('[hr-base-components-vue3] 权限树未提供 systemCode 字段，已忽略 systemCode 过滤条件')`；该告警是模块级标记，同一页面多个 `BaseAuth` 只打印一次，刷新页面后才会再次提示。
- **部分节点缺字段的风险**：只要树中**存在**任意一个节点声明了 `systemCode`，系统过滤即生效，此时未声明 `systemCode` 的节点一律不参与匹配。若权限树只给部分节点加了该字段，会出现按钮意外隐藏，建议整棵树统一补齐字段或统一不传 `systemCode`。
- **DOM 结构**：命中时渲染 `div.authBtn`（`display: inline-block; margin-right: 10px`，最后一个无右边距）；未命中时整个 `div` 不渲染，`class` / `style` 等透传属性也随之不输出。
- **按钮间距**：相邻间距依赖 DOM 兄弟关系，插槽内容不带本组件 scope id，因此额外提供非 scoped 规则 `.el-button + .authBtn`、`.authBtn + .el-button`（均以 `.authBtn` 限定，不会外溢），给 `el-button` 与 `BaseAuth` 之间补 10px 左边距；插槽内如果不是 `el-button`，不会命中这条规则。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 传了 `systemCode` 后按钮全部消失？ | 树中只要有节点声明了 `systemCode` 过滤就会生效，未声明该字段的节点不参与匹配；整棵树都没有该字段才会降级不过滤并告警 |
| 权限树异步返回，按钮会先闪现吗？ | 不会。`treeData` 为 `[]` 时判定无权限，加载完成后命中才渲染 |
| `type=3` 和 `type=1` 有什么区别？ | 底层判定相同（`some`）；`3` 用于语义化「多个权限满足其一」，传单个标识时与 `1` 完全等价 |
| `type` 传字符串 `'2'` 生效吗？ | 生效，内部使用宽松比较（`==`），字符串 `'2'` 与数字 `2` 等价；但建议统一传数字，`'two'` 这类无法识别的值会被判定为无权限 |
| 没有权限时想保留占位 / 置灰怎么办？ | 组件只做显隐，未命中不输出 DOM；需要占位或禁用态请在插槽内自行判断或改用其他方式 |
| 能否直接用组件判断权限后做别的事（如禁用而非隐藏）？ | 用导出的 `checkPermissionCodes` 自行判定，组件本身不抛事件也不暴露方法 |
| `matchType` 传了非法值会怎样？ | validator 会输出 Vue 警告，匹配仍按 `permissionUrl` 进行（内部只判断 `'code'`） |
| 插槽里放 `div` 或多个按钮，间距还生效吗？ | 组件自身 `margin-right: 10px` 生效；与相邻 `el-button` 的 10px 左边距只对 `el-button` 生效 |

## 相关组件

- [BaseOrgTree](./BaseOrgTree.md)：组织架构树；其首选适配器 `getUserOrgTree` 返回的权限树可与本组件共用同一份数据；
- [BaseCompanyTree](./BaseCompanyTree.md)：公司-部门树选择，常与按钮权限一起出现在同一筛选页；
- 组件外判定所用工具函数 `checkPermissionCodes` 见本页「适配器与数据约定」。

<script setup lang="ts">
const treeData = [
	{
		permissionUrl: 'attendance:query',
		permissionCode: 'attendance:query',
		children: [{ permissionUrl: 'attendance:export', permissionCode: 'attendance:export' }]
	}
]
</script>
