# BaseAction 操作栏容器

白底操作按钮容器：为页面操作区（按钮、下拉、小输入框等）提供统一的内边距、背景与换行布局。纯布局组件，无 Props、事件与暴露方法。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseAction>
				<el-button type="primary">新增</el-button>
				<el-button>导出</el-button>
				<el-button
					type="danger"
					plain
				>
					批量删除
				</el-button>
			</BaseAction>
		</div>
		<div class="demo-tip">白底操作栏宽度随内容收缩，按钮间距由 Element Plus 默认控制。</div>
	</div>
</ClientOnly>

## 适用场景

- 表格上方的批量操作区：新增 / 导出 / 批量删除；
- 操作区右侧或中间夹带小输入框（宽度自动收敛为 `50px`）；
- 需要在白底条内放下拉、日期等选择器（不会被压窄）；
- 不适合：表单内的按钮组（表单自带间距与布局）、表格行内的操作列（用按钮组或 `link` 按钮）。

## 基础用法

```vue
<BaseAction>
	<el-button
		type="primary"
		@click="handleAdd"
	>
		新增
	</el-button>
	<el-button @click="handleExport">导出</el-button>
	<el-button
		type="danger"
		plain
		@click="handleBatchDelete"
	>
		批量删除
	</el-button>
</BaseAction>
```

## 进阶用法

### 1. 配合 BaseAuth 做权限按钮

操作栏本身不判断权限，需要按权限隐藏时把按钮包在 [BaseAuth](./BaseAuth.md) 内：

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseAction>
				<BaseAuth
					:permission="['attendance:add']"
					:tree-data="actionAuthTree"
				>
					<el-button
						type="primary"
						@click="handleActionAdd"
					>
						新增
					</el-button>
				</BaseAuth>
				<BaseAuth
					:permission="['attendance:export']"
					:tree-data="actionAuthTree"
				>
					<el-button @click="handleActionExport">导出</el-button>
				</BaseAuth>
			</BaseAction>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="toggleActionRole">切换为{{ actionRole === 'admin' ? '只读角色' : '管理员' }}</el-button>
		</div>
		<div class="demo-tip">
			当前角色：{{ actionRole === 'admin' ? '管理员（新增 + 导出）' : '只读（仅导出）' }}；{{ actionTip }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { usePermissionStore } from '@/stores/permission'

const permissionStore = usePermissionStore()
</script>

<template>
	<BaseAction>
		<BaseAuth :permission="['attendance:add']" :tree-data="permissionStore.permissionList">
			<el-button type="primary">新增</el-button>
		</BaseAuth>
		<BaseAuth :permission="['attendance:export']" :tree-data="permissionStore.permissionList">
			<el-button>导出</el-button>
		</BaseAuth>
	</BaseAction>
</template>
```

### 2. 占满整行并左右分组

根节点默认是 `inline-flex`（宽度随内容收缩）。把 `display` 改成 `flex` 即可独占整行，再按需分组：

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseAction :style="{ display: 'flex', justifyContent: 'space-between' }">
				<div>
					<el-button
						type="primary"
						@click="handleGroupAdd"
					>
						新增
					</el-button>
					<el-button @click="handleGroupExport">导出</el-button>
				</div>
				<div>
					<span>共 {{ actionTotal }} 条</span>
					<el-button
						link
						type="primary"
						@click="refreshActionTotal"
					>
						刷新
					</el-button>
				</div>
			</BaseAction>
		</div>
		<div class="demo-tip">{{ actionGroupTip }}</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseAction style="display: flex; justify-content: space-between">
		<div>
			<el-button type="primary">新增</el-button>
			<el-button>导出</el-button>
		</div>
		<div>
			<span>共 128 条</span>
			<el-button link type="primary">刷新</el-button>
		</div>
	</BaseAction>
</template>
```

## Props

无自定义 props。`class`、`style` 等常规属性与 `@click` 等原生监听按默认行为落在根节点 `div.BaseAction` 上（例如上面的 `style="display: flex"` 就依赖这一透传）。

## Events

无自定义事件。需要交互时在插槽内的元素上绑定，例如 `<el-button @click="...">`。

## Slots

| 插槽名  | 说明                             |
| ------- | -------------------------------- |
| default | 操作区内容，通常为按钮或下拉控件 |

## 暴露方法

无。组件没有 `defineExpose`。

## 行为与状态

**布局**：根节点 `display: inline-flex`、`align-items: center`、`flex-wrap: wrap`、`padding: 10px 16px`、`margin-bottom: 10px`，背景 `var(--el-bg-color)`（白底，暗色主题下自动变深）。

**宽度**：`inline-flex` 决定容器宽度随内容收缩；只有显式改成 `display: flex` 或在 flex 父级中被拉伸时才占满整行。父级宽度不足时按钮按 `flex-wrap: wrap` 换行。

**输入框宽度收敛**：

| 选择器                             | 命中范围                                           | 效果          |
| ---------------------------------- | -------------------------------------------------- | ------------- |
| `> .el-input:not(.el-date-editor)` | 仅 BaseAction 的**直接子级**普通输入框             | `width: 50px` |
| `.el-input.action-small-input`     | 任意深度、显式加了 `action-small-input` 类的输入框 | `width: 50px` |

- 日期 / 时间选择器根节点带 `el-date-editor` 类，被 `:not(...)` 排除；
- `el-input-number`、`el-select` 的根节点类名不是 `.el-input`，不受影响；
- 被包在 `div` 里的 `el-input` 不再是直接子级，也不会被收敛。

**其他样式**：`:deep(button) { display: inline-block }`，把内部 `button` 统一按 `inline-block` 排版。

**状态**：组件不提供加载、禁用、空态；按钮的 `disabled` / `loading` 由插槽内的按钮自身控制。

**生命周期**：无副作用，不注册监听与定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么我放在操作栏里的输入框只有 `50px` 宽？ | 直接子级的 `.el-input` 被收敛为 `50px`。想恢复默认宽度：包一层 `div` 让它不再是直接子级，或改用 `el-input-number` / `el-select` |
| 为什么日期选择器没有被压成 `50px`？ | 日期 / 时间选择器根节点带 `el-date-editor` 类，被 `:not(.el-date-editor)` 排除 |
| 为什么按钮太多时换行了？ | 根节点 `flex-wrap: wrap`，容器宽度受父级限制时按行换行（不会出现横向滚动） |
| 为什么操作栏没有占满整行？ | 根节点是 `inline-flex`，宽度随内容收缩；加 `style="display: flex"` 或让父级拉伸它（见「进阶用法 2」） |
| 能让按钮禁用吗？ | 组件不控制按钮状态，直接给按钮加 `:disabled`，或用 [BaseAuth](./BaseAuth.md) 控制显隐 |
| 白底和 `10px 16px` 内边距想改怎么办？ | 根节点样式为 scoped（编译为 `.BaseAction[data-v-xxx]`），宿主同名类特异性不足；需要更高特异性或 `!important` |
| 操作栏和下方表格之间的间距从哪来？ | 根节点自带 `margin-bottom: 10px`，无需再手动加间距 |

## 相关组件

- [BaseAuth](./BaseAuth.md)：操作栏内的权限按钮，按权限树控制显隐；
- [BaseTable](./BaseTable.md)：操作栏下方的表格，通常与其分页、多选配合；
- [BasePage](./BasePage.md)：操作栏所在的页面容器，统一页面内边距；
- [BaseDialog](./BaseDialog.md)：按钮打开的表单 / 详情弹窗。

<script setup lang="ts">
import { computed, ref } from 'vue'

/** 进阶 1：配合 BaseAuth 做权限按钮演示 */
const actionRole = ref<'admin' | 'viewer'>('admin')
const actionTip = ref('（暂无操作）')
const actionAuthTree = computed(() => {
	const children = [{ permissionUrl: 'attendance:export', permissionCode: 'attendance:export' }]
	if (actionRole.value === 'admin') {
		children.unshift({ permissionUrl: 'attendance:add', permissionCode: 'attendance:add' })
	}
	return [{ permissionUrl: 'attendance:query', permissionCode: 'attendance:query', children }]
})

function toggleActionRole(): void {
	actionRole.value = actionRole.value === 'admin' ? 'viewer' : 'admin'
	actionTip.value =
		actionRole.value === 'admin' ? '管理员：新增 / 导出都渲染' : '只读角色：仅导出渲染，新增按钮不输出 DOM'
}

function handleActionAdd(): void {
	actionTip.value = '点击了新增（有权限时才渲染）'
}

function handleActionExport(): void {
	actionTip.value = '点击了导出（两个角色都有权限）'
}

/** 进阶 2：占满整行并左右分组演示 */
const actionTotal = ref(128)
const actionGroupTip = ref('左组操作按钮，右侧展示总数与刷新入口')

function handleGroupAdd(): void {
	actionGroupTip.value = '点击了左组「新增」'
}

function handleGroupExport(): void {
	actionGroupTip.value = '点击了左组「导出」'
}

function refreshActionTotal(): void {
	actionTotal.value = 128 + Math.floor(Math.random() * 40)
	actionGroupTip.value = `已刷新：共 ${actionTotal.value} 条（模拟重新统计）`
}
</script>
