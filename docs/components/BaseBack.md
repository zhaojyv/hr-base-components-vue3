# BaseBack 返回按钮

基于 `el-button` 的返回按钮：默认按 `delta` 操作路由历史（后退 / 前进）；传入 `to` 时跳转到指定页面，可配合 `replace` 不新增历史记录。依赖宿主项目已安装并注册 `vue-router`（peer 依赖，见 `package.json`）。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseBack />
			<BaseBack text="返回列表" />
			<BaseBack
				text="返回上一页"
				type="primary"
				plain
			/>
		</div>
		<div class="demo-tip">默认文字为「返回」；文档站已提供路由代理，点击会按 delta 后退浏览器历史；按钮其余属性经 $attrs 透传给 el-button。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<template>
	<BaseBack />
	<!-- 自定义文字与步数 -->
	<BaseBack text="返回列表" :delta="-2" />
	<!-- 跳转到指定页面：路由地址 -->
	<BaseBack text="返回列表" to="/attendance/list" />
	<!-- 跳转到指定页面：命名路由 / 带参数 -->
	<BaseBack :to="{ name: 'AttendanceList', query: { month: '2026-12' } }" />
	<!-- 跳转并替换当前历史记录（返回时不会回到本页） -->
	<BaseBack to="/attendance/list" replace />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| text | `string` | `'返回'` | 按钮文字 |
| delta | `number` | `-1` | 路由历史步数：负数后退，正数前进（未传 `to` 时生效） |
| to | `string \| RouteLocationRaw` | `undefined` | 指定返回目标（路由地址或路由对象）；传入后忽略 `delta`，改用 `router.push` 跳转 |
| replace | `boolean` | `false` | 指定 `to` 时改用 `router.replace` 跳转（替换当前历史记录）；未传 `to` 时无效 |

## Events / Slots

无自定义事件与插槽。

## 注意事项

- 未传 `to` 时通过 `useRouter().go(delta)` 操作历史；传入 `to` 时按 `replace` 选择 `useRouter().push(to)` 或 `useRouter().replace(to)`；
- `vue-router` 为必需 peer 依赖；组件不在路由上下文内时点击只警告、不跳转；
- 宿主必须安装 `vue-router` 且组件处于路由上下文内；
- 按钮其余属性（如 `size`、`plain`）可通过 `$attrs` 透传给 `el-button`。
