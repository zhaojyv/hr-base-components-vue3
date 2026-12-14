# BasePage 页面容器

统一页面内边距与纵向弹性布局的容器：根节点占满 100% 高度、纵向 flex，内部搜索区（`.BaseTableSearch`）固定不被压缩，表格区（`.BaseTable`）自动撑满剩余高度并独立滚动。组件不请求数据、不维护状态，只负责布局。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="height: 300px; background: #f5f7fa">
			<BasePage>
				<BaseTip>页面容器统一内边距与纵向弹性布局：上方提示区固定高度，下方内容区自动占满剩余高度。</BaseTip>
				<div class="BaseTable">内容区（模拟表格区，对应内部 .BaseTable）：白底、可滚动，自动占满剩余高度。</div>
			</BasePage>
		</div>
		<div class="demo-tip">BasePage 根节点高度 100%，需放在有确定高度的父容器内；灰色底为父容器背景，可见统一内边距 10px。</div>
	</div>
</ClientOnly>

## 适用场景

- 后台列表页的标准骨架：`BaseTableSearch`（筛选区）+ `BaseTable`（表格区），筛选区固定、表格区撑满；
- 详情页 / 表单页：只需要统一的 `10px` 页面内边距与整页高度；
- 需要「上方区域固定、下方区域独立滚动」的两段式页面；
- 不适合：页面内的局部区块（用 [BaseCard](./BaseCard.md)）、弹窗内容（[BaseDialog](./BaseDialog.md) 自带内边距与滚动容器）。

## 基础用法

```vue
<template>
	<BasePage>
		<BaseTableSearch :schema="searchSchema" @search="handleSearch" @reset="handleReset" />
		<BaseTable ref="tableRef" :columns="columns" :api="api.getList" />
	</BasePage>
</template>
```

> 以上为布局示意，省略 `searchSchema`、`columns`、`api` 与 `handleSearch` / `handleReset` 的业务定义。

页面里没有表格时同样可用，内边距与整页高度仍然生效：

```vue
<template>
	<BasePage>
		<BaseTip>本月考勤数据将在 12-31 截止提交。</BaseTip>
		<BaseCard>详情内容</BaseCard>
	</BasePage>
</template>
```

## 进阶用法

### 1. 依赖父级确定高度（应用外壳）

根节点是 `height: 100%`，`100%` 相对父元素计算。父容器没有确定高度时整页高度塌陷、表格撑不开，需要像下面这样给出高度：

<ClientOnly>
	<div class="demo-block">
		<div style="height: 240px; background: #f5f7fa; border: 1px dashed var(--el-border-color-light)">
			<div :style="{ height: pageShellHeight }">
				<BasePage>
					<div
						class="BaseTableSearch"
						style="padding: 6px 10px; background: #fff; border: 1px dashed var(--el-border-color)"
					>
						筛选区（对应 .BaseTableSearch，flex-shrink: 0）
					</div>
					<div class="BaseTable">表格区（对应 .BaseTable，flex: 1，自动占满剩余高度）</div>
				</BasePage>
			</div>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="pageShellHeight = pageShellHeight === '100%' ? 'auto' : '100%'">
				切换父容器高度（当前 {{ pageShellHeight }}）
			</el-button>
		</div>
		<div class="demo-tip">
			父容器高度：{{ pageShellHeight }}；{{
				pageShellHeight === '100%'
					? '相对外层 240px，BasePage 撑满、表格区占满剩余高度'
					: 'auto 时 BasePage 的 height: 100% 失效，内容按自身高度撑开'
			}}
		</div>
	</div>
</ClientOnly>

```vue
<!-- 布局组件：顶栏 60px，内容区占满剩余视口 -->
<template>
	<div class="app-body">
		<BasePage>
			<BaseTableSearch :schema="searchSchema" @search="handleSearch" />
			<BaseTable :columns="columns" :api="api.getList" />
		</BasePage>
	</div>
</template>

<style scoped>
.app-body {
	height: calc(100vh - 60px);
}
</style>
```

### 2. 自定义滚动区（不依赖 `.BaseTable`）

BasePage 只对 `.BaseTableSearch` 与 `.BaseTable` 做弹性处理。自己的容器要滚动，需要按同样规则声明：

<ClientOnly>
	<div class="demo-block">
		<div style="height: 240px; overflow: hidden; background: #f5f7fa">
			<BasePage>
				<div style="padding: 8px 16px; background: #fff; border: 1px solid var(--el-border-color-light)">
					固定高度的卡片区（BaseCard）
				</div>
				<div :style="pageBodyStyle">
					<p
						v-for="i in 12"
						:key="i"
						style="margin: 0 0 8px"
					>
						第 {{ i }} 行内容 —— 内容区超出高度时需要独立滚动
					</p>
				</div>
			</BasePage>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="pageBodyMinHeightZero = !pageBodyMinHeightZero">
				切换 min-height：{{ pageBodyMinHeightZero ? '0' : 'auto' }}
			</el-button>
		</div>
		<div class="demo-tip">
			{{ pageBodyMinHeightZero ? 'min-height: 0，内容区可独立滚动' : 'min-height: auto，内容撑高后不会滚动（外层已 overflow: hidden 裁剪）' }}
		</div>
	</div>
</ClientOnly>

```vue
<template>
	<BasePage>
		<BaseCard>固定高度的卡片区</BaseCard>
		<div class="page-body">自动占满剩余高度并可滚动的内容区</div>
	</BasePage>
</template>

<style scoped>
.page-body {
	flex: 1;
	/* flex 子项默认 min-height: auto，内容撑高后不会滚动，需要显式置 0 */
	min-height: 0;
	overflow: auto;
	padding: 10px 16px;
	background: var(--el-bg-color);
}
</style>
```

### 3. 同页两个表格区域平分高度

`.BaseTable` 都是 `flex: 1`，两个表格同时存在时平分剩余高度，各自独立滚动：

<ClientOnly>
	<div class="demo-block">
		<div style="height: 260px; background: #f5f7fa">
			<BasePage>
				<div
					class="BaseTableSearch"
					style="padding: 6px 10px; background: #fff; border: 1px dashed var(--el-border-color)"
				>
					筛选区（对应 .BaseTableSearch，height 固定不被压缩）
				</div>
				<div class="BaseTable">
					<p style="margin: 0 0 8px; color: var(--el-text-color-secondary)">表格一（api.getTopList）</p>
					<p
						v-for="i in 8"
						:key="`top-${i}`"
						style="margin: 0 0 6px"
					>
						表格一行 {{ i }}
					</p>
				</div>
				<div
					v-if="pageTwoTables"
					class="BaseTable"
					style="margin-top: 8px"
				>
					<p style="margin: 0 0 8px; color: var(--el-text-color-secondary)">表格二（api.getBottomList）</p>
					<p
						v-for="i in 8"
						:key="`bottom-${i}`"
						style="margin: 0 0 6px"
					>
						表格二行 {{ i }}
					</p>
				</div>
			</BasePage>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="pageTwoTables = !pageTwoTables">
				{{ pageTwoTables ? '移除第二个表格' : '添加第二个表格' }}
			</el-button>
		</div>
		<div class="demo-tip">
			{{ pageTwoTables ? '两个 .BaseTable 平分剩余高度，各自独立滚动' : '单个 .BaseTable 占满剩余高度' }}
		</div>
	</div>
</ClientOnly>

```vue
<template>
	<BasePage>
		<BaseTableSearch :schema="searchSchema" @search="handleSearch" />
		<BaseTable :columns="columns" :api="api.getTopList" />
		<BaseTable :columns="columns" :api="api.getBottomList" />
	</BasePage>
</template>
```

## Props

| 属性名 | 类型      | 默认值 | 说明                           |
| ------ | --------- | ------ | ------------------------------ |
| title  | `string`  | `''`   | 存量契约，当前样式下不参与渲染 |
| fixed  | `boolean` | `true` | 存量契约，当前样式下不参与渲染 |

其余属性（`class`、`style` 等）按默认行为落在组件根节点 `div.BasePage` 上。

## Events

无自定义事件。根节点是普通 `div`，`@click` 等原生监听会随 `$attrs` 落在根节点上，需要时自行监听。

## Slots

| 插槽名  | 说明     |
| ------- | -------- |
| default | 页面内容 |

## 暴露方法

无。组件没有 `defineExpose`，也未提供任何可调用的方法。

## 行为与状态

**高度链路**：根节点 `width: 100%`、`height: 100%`、`flex: 1`、`box-sizing: border-box`、`padding: 10px`，是 `display: flex; flex-direction: column` 的容器。

**弹性分配**（`:deep` 选择器，作用于组件内部后代）：

| 内部类名 | 规则 |
| --- | --- |
| `.BaseTableSearch` | `flex-shrink: 0`，筛选区不被压缩，高度等于内容自然高度 |
| `.BaseTable` | `flex: 1`、白底 `#ffffff`、`padding: 10px 16px`、`overflow: auto`，占满剩余高度并可滚动 |
| `.BaseTable` 内 `.el-table` | `flex: 1`、`height: 100%`，表格随容器拉伸 |

**样式作用域**：样式为 `scoped`，`:deep(...)` 只命中 BasePage 根节点内部带对应类名的后代（子组件根节点同样命中），不会影响页面外部的同名类。

**主题变量**：`.BaseTable` 的白底是固定值 `#ffffff`，没有走 `--el-bg-color`；暗色主题下如需深色背景请宿主自行覆盖。

**状态**：组件没有加载、禁用、空态等状态；加载态由内部 `BaseTable` / 业务代码提供，空态由 [BaseEmpty](./BaseEmpty.md) 提供。

**生命周期**：无副作用，不注册事件监听与定时器，也不监听窗口尺寸变化。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么表格区没有撑满、页面出现双滚动条？ | 根节点是 `height: 100%`，父容器必须要有确定高度（如 `height: calc(100vh - 60px)`）；父级高度为 auto 时表格只能按内容高度撑开 |
| `title` / `fixed` 传了为什么没效果？ | 两者是存量契约，仅保留 props 定义以兼容老调用方，当前样式完全不读取；需要标题请用 [BaseTitle](./BaseTitle.md) |
| 为什么我用 `el-card` 放内容，没有白底和 `10px 16px` 内边距？ | 这套样式只作用于类名为 `.BaseTable` 的后代；用其他容器需要自己写样式（见「进阶用法 2」） |
| 搜索区为什么不会被压缩？ | 内部 `.BaseTableSearch` 设置了 `flex-shrink: 0`；自定义搜索容器没有这个约束，内容过多时会被压缩 |
| 想改根节点的 `padding: 10px` 怎么办？ | scoped 样式编译为 `.BasePage[data-v-xxx]`，宿主 `.BasePage { padding: 0 }` 特异性不足；需要更高特异性（如三层类名）或 `!important` |
| 页面里放两个 `BaseTable` 会怎样？ | 都是 `flex: 1`，平分剩余高度，各自 `overflow: auto` 独立滚动（见「进阶用法 3」） |

## 相关组件

- [BaseTableSearch](./BaseTableSearch.md)：页面上方的筛选区，`flex-shrink: 0` 固定高度；
- [BaseTable](./BaseTable.md)：表格区，`flex: 1` 自动撑满并在内部滚动；
- [BaseAction](./BaseAction.md)：表格上方的操作按钮条；
- [BaseTip](./BaseTip.md)：页面顶部的规则说明提示条。

<script setup lang="ts">
import { computed, ref } from 'vue'

/** 依赖父级确定高度演示：100% 撑满外层，auto 时高度塌陷 */
const pageShellHeight = ref('100%')

/** 自定义滚动区演示：min-height 置 0 才能让 flex 子项独立滚动 */
const pageBodyMinHeightZero = ref(true)
const pageBodyStyle = computed(() => ({
	flex: 1,
	minHeight: pageBodyMinHeightZero.value ? '0' : 'auto',
	overflow: 'auto',
	padding: '10px 16px',
	background: '#fff'
}))

/** 两个表格平分高度演示：切换第二个 .BaseTable 是否存在 */
const pageTwoTables = ref(true)
</script>
