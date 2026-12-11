# BaseEmpty 空状态

基于 `el-empty` 的统一空态组件：使用内置空态图片与统一描述文案，样式只在组件内部生效，不会全局覆盖宿主的 `el-empty`。`BaseTable` 的表体空态、`BaseDetail` 无可展示字段时的空态均由本组件提供。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseEmpty />
			</div>
			<div class="demo-col">
				<BaseEmpty
					description="暂无打卡记录"
					:size="120"
				>
					<el-button
						type="primary"
						size="small"
					>
						去补卡
					</el-button>
				</BaseEmpty>
			</div>
		</div>
		<div class="demo-tip">左侧为默认空态（暂无数据 / 160px）；右侧自定义描述与图片尺寸，并在空态下方通过默认插槽追加操作按钮。</div>
	</div>
</ClientOnly>

## 适用场景

- 列表 / 表格无数据（`BaseTable` 表体空态即用本组件）；
- 详情页没有可展示内容（`BaseDetail` 在 `schema` 为空或全部字段 `hidden` 时展示本组件）；
- 文件预览无地址 / 预览失败时的占位（`BasePreview`）；
- 需要在空态下方追加「去新增 / 重新加载」等引导操作；
- 不适合：加载中状态（用 `v-loading` 或 `el-skeleton`），两者语义不同。

## 基础用法

```vue
<template>
	<BaseEmpty />

	<!-- 自定义描述与图片尺寸 -->
	<BaseEmpty description="暂无打卡记录" :size="120" />

	<!-- 底部追加操作按钮 -->
	<BaseEmpty description="暂无数据">
		<el-button type="primary">去新增</el-button>
	</BaseEmpty>

	<!-- 需要完全不渲染空态时（外层自己控制显隐更彻底） -->
	<BaseEmpty :is-show-image="false" />
</template>
```

## 进阶用法

### 1. 作为 `el-table` 的空态插槽

不直接使用 `BaseTable` 时，可以把组件放进 `el-table` 的 `#empty` 插槽，表格无数据时自动展示：

```vue
<template>
	<el-table :data="rows">
		<el-table-column prop="staffName" label="姓名" />
		<el-table-column prop="deptName" label="部门" />
		<template #empty>
			<BaseEmpty description="暂无员工数据">
				<el-button type="primary" link @click="loadList">重新加载</el-button>
			</BaseEmpty>
		</template>
	</el-table>
</template>
```

### 2. 与加载态互斥

请求未结束时展示加载中，请求结束且无数据时才展示空态，避免「空态闪一下」：

```vue
<template>
	<div v-loading="loading">
		<el-table v-if="rows.length" :data="rows">
			<el-table-column prop="staffName" label="姓名" />
		</el-table>
		<BaseEmpty v-else-if="!loading" description="暂无排班数据">
			<el-button type="primary" @click="openCreate">去排班</el-button>
		</BaseEmpty>
	</div>
</template>
```

### 3. 小尺寸空态（弹窗 / 卡片内）

弹窗、卡片这类空间有限的容器里，把 `size` 调小，并用外层容器控制占位高度：

```vue
<template>
	<div style="height: 200px; display: flex; align-items: center; justify-content: center">
		<BaseEmpty :size="80" description="暂无预览内容" />
	</div>
</template>
```

## Props

| 属性名      | 类型      | 默认值       | 说明                                      |
| ----------- | --------- | ------------ | ----------------------------------------- |
| size        | `number`  | `160`        | 空态图片尺寸（px）                        |
| description | `string`  | `'暂无数据'` | 空态描述文字                              |
| isShowImage | `boolean` | `true`       | 是否展示空态；为 `false` 时不渲染任何内容 |

`size` 透传给 `el-empty` 的 `image-size`，只影响图片宽高，不影响描述文字字号与上下间距。

## Events

无自定义事件。插槽内的按钮自行绑定事件（如上例的 `@click="loadList"`）。

## Slots

| 插槽名  | 说明                                              |
| ------- | ------------------------------------------------- |
| default | 空态下方追加内容（如操作按钮），透传给 `el-empty` |

## 暴露方法

无。组件没有 `defineExpose`。

## 行为与状态

**渲染分支**：

| `isShowImage`  | 实际渲染                                                 |
| -------------- | -------------------------------------------------------- |
| `true`（默认） | `div.BaseEmpty > el-empty`（描述 + 内置图片 + 默认插槽） |
| `false`        | 只渲染 `div.BaseEmpty`，内部无任何内容（无高度、不占位） |

**内置图片**：来自组件源码内的 `src/assets/img/empty.png`，构建时作为静态资源输出，宿主无需传图也无需额外配置。

**样式作用域**：`:deep(.el-empty)` 写在组件 `scoped` 样式里，只对组件内部的 `el-empty` 生效：

- `.el-empty__image` 透明度 `0.8`；
- `.el-empty__description` 行高 `18px`。

宿主的其他 `el-empty` 不受影响，也不会因为引入本组件而改变全局空态外观。

**尺寸与布局**：根节点 `div.BaseEmpty` 没有宽高与内边距，宽度由父级决定；`el-empty` 自带上下留白，需要固定占位时由父级控制高度（见「进阶用法 3」）。

**状态**：组件没有加载、禁用、展开收起等状态。

**生命周期**：无副作用，不注册监听与定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| `is-show-image` 传 `false` 后为什么 DOM 里还有一层 `div`？ | 根节点始终渲染，只是内部 `el-empty` 被 `v-if` 移除；该 `div` 无宽高、不占位。要彻底移除节点请在外层用 `v-if` |
| 为什么改了 `size` 只有图片变小，文字没变？ | `size` 只透传给 `el-empty` 的 `image-size`，描述字号与行高不由本组件参数控制 |
| 能把内置图片换成自己的插画吗？ | 没有 `image` 参数；需要自定义图片时直接用 `el-empty` 的 `image` 属性 |
| `BaseTable` 表体的空态文案能改成「暂无员工数据」吗？ | `BaseTable` 内部固定渲染 `<BaseEmpty />`（默认「暂无数据」），宿主无法覆盖；`BaseTable` 的 `emptyText` 只控制单元格空值占位（默认 `-`） |
| `BaseDetail` 什么时候会出现空态？ | `schema` 为空，或全部字段 `hidden` 导致可见字段为 0 时，`BaseDetail` 渲染 `<BaseEmpty />` |
| 空态会影响宿主其他 `el-empty` 的样式吗？ | 不会，样式在组件作用域内，通过 `:deep` 限定在本组件的 `el-empty` 上 |
| 空态和加载态能同时出现吗？ | 组件本身无加载态，是否互斥由页面用 `v-if` / `v-else-if` 自行控制（见「进阶用法 2」） |

## 相关组件

- [BaseTable](./BaseTable.md)：表体空态内部使用本组件；
- [BaseDetail](./BaseDetail.md)：无可展示字段时使用本组件占位；
- [BasePreview](./BasePreview.md)：没有预览地址时展示本组件；
- [BasePage](./BasePage.md)：空态所在的页面容器。
