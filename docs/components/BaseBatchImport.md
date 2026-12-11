# BaseBatchImport 批量导入

弹框式批量导入：触发按钮 → 选择文件（大小 / 类型校验）→ 调用导入接口 → 结果弹框（成功/失败统计 + 失败明细）。可选「下载模板」并自动解析文件名。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseBatchImport
			:import-api="mockImportApi"
			:template-api="mockTemplateApi"
			template-name="演示导入模板.xlsx"
		/>
		<div class="demo-tip">点击「批量导入」打开弹框：可下载模板、选择 Excel 文件后调用 mock 导入接口，返回部分成功结果。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const tableRef = ref()

// 部分成功也需要刷新列表
function handleSuccess(): void {
	tableRef.value?.refresh()
}
</script>

<template>
	<BaseBatchImport
		text="批量导入"
		:import-api="api.importAttendance"
		:template-api="api.downloadImportTemplate"
		:data="{ importType: 1 }"
		:template-params="{ importType: 1 }"
		template-name="考勤导入模板.xlsx"
		@success="handleSuccess"
	/>
</template>
```

带导入类型选择（`extra` 插槽）：

```vue
<BaseBatchImport :import-api="api.importXxx">
	<template #extra>
		<BaseSelect v-model="importType" :options="typeOptions" placeholder="请选择导入类型" />
	</template>
</BaseBatchImport>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| importApi | `(formData: FormData) => Promise<ImportResponse>` | — | **必填**，导入接口 |
| templateApi | `(params: Record<string, unknown>) => Promise<TemplateFileResponse>` | `null` | 模板下载接口（axios `responseType: 'blob'` 响应或 Blob） |
| showTemplate | `boolean` | `true` | 是否显示下载模板按钮（同时要求 `templateApi` 存在） |
| text | `string` | `'批量导入'` | 触发按钮文字，同时作为导入弹框标题 |
| templateText | `string` | `''` | 下载模板按钮文字，空时显示「下载模板」 |
| confirmText | `string` | `'确定导入'` | 确定按钮文字 |
| accept | `string` | `.xls,.xlsx,application/vnd.ms-excel,...` | 允许的文件类型：扩展名 / 完整 MIME / 通配 MIME（`image/*`） |
| limitSize | `number` | `10` | 文件大小上限（MB） |
| data | `Record<string, unknown>` | `{}` | FormData 额外字段（`null` / `undefined` 跳过） |
| templateParams | `Record<string, unknown>` | `{}` | 模板下载接口参数 |
| templateName | `string` | `''` | 模板下载兜底文件名（响应头无 `Content-Disposition` 时使用） |
| fileKey | `string` | `'file'` | FormData 文件字段名 |
| disabled | `boolean` | `false` | 禁用触发按钮 |

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| success | `(res: ImportResponse \| undefined)` | 业务成功（`status === 0` 或未返回 `status`）后抛出；可能部分失败，建议无条件刷新列表 |
| error | `(err: unknown)` | 业务失败（`status !== 0`）或请求异常；请求异常时错误提示由宿主请求拦截器统一处理 |

## Slots

| 插槽名 | 说明                                                   |
| ------ | ------------------------------------------------------ |
| extra  | 导入弹框内、文件选择上方的自定义内容（如导入类型选择） |

## 导入接口约定

```ts
interface ImportResponse {
	status?: number // 0 成功；其他值视为失败
	message?: string
	data?: {
		totalCount?: number
		successCount?: number
		failCount?: number
		detailList?: Array<{
			rowNum?: number
			importContent?: string
			success?: boolean
			failReason?: string
		}>
	}
}
```

- `status !== 0`：保持弹框，`ElMessage.error(message || '导入失败')` 并抛出 `error`；
- 成功：关闭导入弹框并抛出 `success`；当 `failCount > 0` 或返回了 `detailList` 时弹出「导入结果」弹框（总条数 / 成功 / 失败 + 失败明细表：行号、导入内容、是否成功、失败原因），否则 `ElMessage.success('操作成功')`。

## 文件校验

- 大小超过 `limitSize` MB：提示并移除文件；
- 不符合 `accept`：提示「不支持的文件类型」并移除；
- 只保留 1 个文件：已有文件时重新选择会直接替换；
- 模板下载文件名优先 `templateName`，其次解析 `Content-Disposition`（支持 `filename*` UTF-8），最后回退 `批量导入模板.xlsx`。

## 暴露方法

| 方法                                               | 说明                         |
| -------------------------------------------------- | ---------------------------- |
| handleOpenDialog                                   | 打开导入弹框并重置文件状态   |
| handleConfirm                                      | 手动触发导入                 |
| handleDownloadTemplate                             | 手动触发模板下载             |
| handleFileChange / handleFileRemove / handleExceed | 文件选择相关（兼容旧版调用） |
| handleDialogBeforeClose                            | 关闭前重置文件状态           |
| parseFilenameFromHeaders                           | 从响应头解析文件名           |

## 注意事项

- 组件只做前端文件校验，业务校验以接口返回为准；
- 导入接口返回的 `detailList` 中成功与失败行都可能返回，结果弹框只展示 `success === false` 的行；
- 组件不持有列表数据，导入后在 `success` 事件里刷新表格；
- 下载模板时后端返回错误 JSON 会被识别并提示「模板下载失败」。

<script setup lang="ts">
import { mockImportApi, mockTemplateApi } from '../.vitepress/theme/mock'
</script>
