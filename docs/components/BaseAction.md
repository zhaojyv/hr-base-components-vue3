# BaseAction 操作栏容器

白底操作按钮容器：为页面操作区（按钮、下拉、小输入框等）提供统一的内边距、背景与换行布局。纯布局组件，无 Props、事件与暴露方法。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseAction>
				<el-button type="primary">新增</el-button>
				<el-button>导出</el-button>
				<el-button type="danger" plain>批量删除</el-button>
				<el-input v-model="pageSize" size="small" />
				<span>条/页</span>
			</BaseAction>
		</div>
		<div class="demo-tip">白底操作栏宽度随内容收缩，内部小输入框宽度收敛为 50px，适合放条数切换；按钮间距由 Element Plus 默认控制。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<BaseAction>
	<el-button type="primary" @click="handleAdd">新增</el-button>
	<el-button @click="handleExport">导出</el-button>
	<el-button type="danger" plain @click="handleBatchDelete">批量删除</el-button>
</BaseAction>
```

## Slots

| 插槽名  | 说明                             |
| ------- | -------------------------------- |
| default | 操作区内容，通常为按钮或下拉控件 |

## 样式约定

- 白底，内边距 `10px 16px`，底部外边距 `10px`；
- `inline-flex` + `flex-wrap`：按钮过多时自动换行，容器宽度随内容收缩；
- 内部 `.el-input` 宽度收敛为 `50px`，适合放操作区内的条数切换等小输入框；
- 内部 `button` 强制 `display: inline-block`。

## 注意事项

- 组件只负责布局，不包含任何按钮行为与权限逻辑；
- 按钮间距由 Element Plus 相邻按钮默认间距控制，无需手动加 margin；
- 需要权限控制时，在 BaseAction 内部配合 [BaseAuth](./BaseAuth.md) 使用。

<script setup lang="ts">
import { ref } from 'vue'

/** 操作区条数切换演示 */
const pageSize = ref(20)
</script>
