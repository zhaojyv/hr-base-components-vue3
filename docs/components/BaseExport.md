# BaseExport 自定义导出

导出按钮组件：点击后调用导出接口取文件流并直接触发浏览器下载，内置加载态、错误 JSON 识别与下载结果提示。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseExport
				:api="mockExportApi"
				name="演示导出.txt"
			/>
		</div>
		<div class="demo-tip">点击「导出」调用 mock 导出接口，浏览器将下载「演示导出.txt」。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import * as api from '@/api/attendance'

const exportParams = { month: '2026-12' }
</script>

<template>
	<BaseExport text="导出" name="排班明细.xlsx" :api="api.exportSchedule" :params="exportParams" @click.stop />
</template>
```

接口返回包装结构的场景（如 `{ data: Blob }`）：

```vue
<BaseExport name="导出文件.xlsx" data-path="data" :api="api.exportXxx" />
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| api | `(params?: Record<string, unknown>) => Promise<unknown>` | — | **必填**，导出接口方法 |
| name | `string` | `''` | **必填**，下载文件名（建议带扩展名）；为空时回退 `导出文件-YYYYMMDDHHmmss.xls` |
| type | `'primary' \| 'success' \| 'warning' \| 'info' \| 'danger' \| 'text' \| 'default'` | `'primary'` | 按钮类型（`el-button` plain 样式） |
| text | `string` | `'导出'` | 按钮文字 |
| mimeType | `string` | `''` | 下载文件的 MIME 类型；留空保持默认行为 |
| params | `Record<string, unknown>` | `{}` | 传给接口的参数 |
| beforeExport | `(params) => boolean` | `null` | 导出前置校验；返回 `false` 时中断导出（不进入 loading，提示由调用方负责） |
| callback | `Function` | `() => () => ({})` | 下载成功后的回调 |
| dataPath | `string` | `''` | 接口响应中文件流的键名；留空表示响应本身即文件流 |

其余属性通过 `$attrs` 透传给 `el-button`（如 `size`、`disabled`）。

## Events

无自定义事件；结果通过 `ElMessage` 提示（成功「下载成功」，失败为后端 `message` 或「下载失败」）。

## 文件流识别规则

`api` 的返回值支持以下形态：

1. `Blob` 直接作为文件流（`dataPath` 为空时）；
2. 对象结构 `{ [dataPath]: Blob }`（传入 `dataPath` 时取对应键）；
3. 后端错误 JSON：Blob 小于 1MB 时会尝试按文本解析，解析出 JSON 后按 `success`（布尔）或 `status`（数字，`0` 为成功）判定业务成败；失败时依次读取 `message` / `msg` / `data.message` 展示；
4. 0 字节 Blob 视为无数据，提示「下载失败」。

大于等于 1MB 的 Blob 不做 JSON 探测，直接按文件下载。

## 暴露方法

| 方法         | 说明                                          |
| ------------ | --------------------------------------------- |
| handleExport | 手动触发导出流程（正常使用点击按钮即可）      |
| downloadFile | `(data, filename)` 直接触发下载，返回是否成功 |

## 注意事项

- 按钮固定 `plain` 样式；
- 接口同步抛错（非 Promise 拒绝）会复位加载态并提示错误，不会卡在 loading；
- 导出成功不涉及列表刷新，需要时请在 `callback` 中调用表格 `refresh()`。

<script setup lang="ts">
import { mockExportApi } from '../.vitepress/theme/mock'
</script>
