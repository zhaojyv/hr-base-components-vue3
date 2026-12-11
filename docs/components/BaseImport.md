# BaseImport 文件导入

文件导入按钮：点击后弹出系统文件选择框，选中文件后通过 `change` 事件回传 `File`；适合配合页面上传逻辑使用（与弹框式的 [BaseBatchImport](./BaseBatchImport.md) 不同）。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseImport
				accept=".xlsx,.xls"
				@change="handleChange"
			/>
		</div>
		<div class="demo-tip">已选中文件：{{ fileName || '未选择' }}</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
function handleImport(file: File | '') {
	if (!file) return
	// 调用上传接口
}
</script>

<template>
	<BaseImport text="导入" accept=".xlsx,.xls" @change="handleImport" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| type | `'primary' \| 'success' \| 'warning' \| 'info' \| 'danger' \| 'text' \| 'default'` | `'primary'` | 按钮类型 |
| text | `string` | `'导入'` | 按钮文字 |
| showIcon | `boolean` | `true` | 是否展示上传图标 |
| accept | `string` | `'.xls,.xlsx'` | 可选文件类型（同原生 `accept`） |

其余属性通过 `$attrs` 透传给 `el-button`（如 `size`、`disabled`）。

## Events

| 事件名 | 参数                 | 说明                                                                             |
| ------ | -------------------- | -------------------------------------------------------------------------------- |
| change | `(file: File \| '')` | 选中文件回传 `File`；未取得文件时回传空串（浏览器取消选择通常不会触发 `change`） |

## 注意事项

- 隐藏 `input` 由每个组件实例独立创建并挂到 `body`，卸载时自动移除，多实例互不影响；
- 每次选择后都会复位 `input`，同一文件可重复选择触发 `change`；
- 组件不自带 loading 与上传逻辑，请求中的按钮状态请由调用方通过 `disabled` / 业务状态控制。

<script setup lang="ts">
import { ref } from 'vue'

const fileName = ref('')

function handleChange(file: File | ''): void {
	fileName.value = file ? file.name : ''
}
</script>
