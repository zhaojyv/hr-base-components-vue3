# BaseBatchImport 批量导入

弹框式批量导入：触发按钮 → 选择文件（大小 / 类型校验）→ 组装 FormData 调用导入接口 → 关闭导入框并按返回结果展示「导入结果」弹框（总数 / 成功 / 失败 + 逐行明细）。可选「下载模板」，自动从响应头解析文件名并做安全净化。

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

## 适用场景

- 列表页批量新增 / 更新数据（Excel 导入），需要前端先做文件大小与类型兜底校验；
- 需要展示导入结果统计与逐行失败原因（部分成功也要能看到明细）；
- 需要提供导入模板下载，且后端以文件流 + `Content-Disposition` 返回文件名；
- 导入时需要携带业务参数（如导入类型、组织 ID）或额外表单项。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const tableRef = ref()

// 可能部分成功，建议无条件刷新列表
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

## 进阶用法

### 导入类型选择（extra 插槽 + data 额外字段）

`extra` 插槽渲染在文件选择上方；把业务参数同时放进 `data`（随 FormData 提交）与 `templateParams`（模板下载接口参数）。

<ClientOnly>
	<div class="demo-block">
		<BaseBatchImport
			:import-api="batchExtraImportApi"
			:template-api="batchExtraTemplateApi"
			:data="{ importType: batchImportType }"
			:template-params="{ importType: batchImportType }"
			@success="handleBatchExtraSuccess"
			@error="handleBatchExtraError"
		>
			<template #extra>
				<BaseSelect
					v-model="batchImportType"
					:options="batchTypeOptions"
					placeholder="请选择导入类型"
				/>
			</template>
		</BaseBatchImport>
		<div class="demo-tip">
			当前导入类型：{{ batchImportType }}；{{ batchExtraTip }}；{{ batchTemplateTip }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const importType = ref(1)
const typeOptions = [
	{ label: '考勤导入', value: 1 },
	{ label: '排班导入', value: 2 }
]
</script>

<template>
	<BaseBatchImport
		:import-api="api.importXxx"
		:template-api="api.downloadTemplate"
		:data="{ importType }"
		:template-params="{ importType }"
	>
		<template #extra>
			<BaseSelect v-model="importType" :options="typeOptions" placeholder="请选择导入类型" />
		</template>
	</BaseBatchImport>
</template>
```

### 只提供模板下载 / 自定义模板文件名

模板按钮的显示条件是 `showTemplate` 为 `true` 且 `templateApi` 存在。文件名优先级：`templateName` > 响应头 `Content-Disposition` > 默认 `批量导入模板.xlsx`。

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseBatchImport
				text="导入考勤"
				:import-api="mockImportApi"
				:template-api="batchNamedTemplateApi"
				:template-params="{ importType: 2 }"
				:template-name="batchUseExplicitName ? '考勤导入模板-2026.xlsx' : ''"
				template-text="下载导入模板"
			/>
			<BaseBatchImport
				text="导入排班（不显示模板按钮）"
				:import-api="mockImportApi"
				:template-api="batchNamedTemplateApi"
				:show-template="false"
			/>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="batchUseExplicitName = !batchUseExplicitName">
				切换 template-name（当前{{ batchUseExplicitName ? '显式指定' : '留空走响应头' }}）
			</el-button>
		</div>
		<div class="demo-tip">
			下载文件名优先级：templateName > 响应头 Content-Disposition > 默认「批量导入模板.xlsx」；响应头演示文件名为「考勤导入模板-响应头.xlsx」。
		</div>
	</div>
</ClientOnly>

```vue
<BaseBatchImport
	text="导入考勤"
	:import-api="api.importAttendance"
	:template-api="api.downloadTemplate"
	:template-params="{ importType: 2 }"
	template-name="考勤导入模板-2026.xlsx"
	template-text="下载导入模板"
/>
```

模板文件名的扩展名还需与 `accept` 中声明的扩展名一致：后端返回 `.json` 错误体、或文件名被净化后为空时，会回退默认文件名，避免下载出错误后缀的文件。

### 部分成功：读取明细并提示失败条数

`success` 在业务成功时立即抛出（此时导入结果弹框可能还没打开），可读取 `res.data` 做额外处理；失败条数大于 0 或返回了 `detailList` 时组件会弹出明细框。

<ClientOnly>
	<div class="demo-block">
		<BaseBatchImport
			text="批量导入"
			:import-api="batchPartialImportApi"
			:template-api="mockTemplateApi"
			@success="handleBatchPartialSuccess"
		/>
		<div style="margin-top: 8px">
			<el-radio-group
				v-model="batchPartialMode"
				size="small"
			>
				<el-radio-button value="partial">部分成功（2 条失败）</el-radio-button>
				<el-radio-button value="all">全部成功</el-radio-button>
			</el-radio-group>
		</div>
		<div class="demo-tip">{{ batchPartialTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import * as api from '@/api/attendance'

/** 按实际接口响应结构声明，或引用项目内统一的响应类型 */
type ImportResponse = {
	status?: number
	message?: string
	data?: { failCount?: number } | null
}

const tableRef = ref()

function handleSuccess(res: ImportResponse | undefined): void {
	const failCount = Number(res?.data?.failCount || 0)
	if (failCount > 0) ElMessage.warning(`本次有 ${failCount} 条导入失败，请在结果明细中查看原因`)
	tableRef.value?.refresh()
}
</script>

<template>
	<BaseBatchImport :import-api="api.importAttendance" @success="handleSuccess" />
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| importApi | `(formData: FormData) => Promise<ImportResponse>` | — | **必填**，导入接口；确定时传入组装好的 FormData |
| templateApi | `(params: Record<string, unknown>) => Promise<TemplateFileResponse>` | `null` | 模板下载接口（axios `responseType: 'blob'` 响应或直接返回 Blob） |
| showTemplate | `boolean` | `true` | 是否显示下载模板按钮（同时要求 `templateApi` 存在） |
| text | `string` | `'批量导入'` | 触发按钮文字，同时作为导入弹框标题 |
| templateText | `string` | `''` | 下载模板按钮文字，空时显示「下载模板」 |
| confirmText | `string` | `'确定导入'` | 确定按钮文字 |
| accept | `string` | `.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | 允许的文件类型：扩展名、完整 MIME、通配 MIME（如 `image/*`）；同时用于模板文件名的扩展名校验 |
| limitSize | `number` | `10` | 文件大小上限（MB）；非数字、非有限值或 `<= 0` 时按 10 处理，提示文案与实际校验共用同一结果 |
| data | `Record<string, unknown>` | `{}` | FormData 额外字段；`null` / `undefined` 跳过 |
| templateParams | `Record<string, unknown>` | `{}` | 模板下载接口参数 |
| templateName | `string` | `''` | 模板下载首选文件名（优先于响应头解析结果） |
| fileKey | `string` | `'file'` | FormData 中文件字段名 |
| disabled | `boolean` | `false` | 禁用触发按钮 |

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| success | `(res: ImportResponse \| undefined)` | 业务成功后抛出：响应存在且未返回 `status`，或 `status === 0`。此时导入框已关闭、文件已重置，可能部分失败，建议无条件刷新列表 |
| error | `(err: unknown)` | 业务失败（响应为空或 `status !== 0`，参数为响应体）或请求异常（参数为异常对象）；请求异常本身不额外提示，由宿主请求拦截器统一处理 |

## Slots

| 插槽名 | 说明                                                   |
| ------ | ------------------------------------------------------ |
| extra  | 导入弹框内、文件选择上方的自定义内容（如导入类型选择） |

## 暴露方法

> 以下方法名为兼容旧版 `$refs` 调用保留，属于**内部实现，非稳定 API**：后续版本可能调整或移除，新代码请通过 props / events 使用组件。

| 方法                     | 参数                   | 说明                                                          |
| ------------------------ | ---------------------- | ------------------------------------------------------------- |
| handleOpenDialog         | —                      | 打开导入弹框并重置文件状态                                    |
| handleDialogBeforeClose  | `(done?)`              | 关闭前重置文件状态并执行 `done`；手动调用可不传               |
| handleFileChange         | `(file, files)`        | 上传组件 `on-change` 处理（大小 / 类型校验、替换文件）        |
| handleFileRemove         | `(file, files)`        | 上传组件 `on-remove` 处理（清空待导入文件）                   |
| handleExceed             | `(files)`              | 超出 `limit=1` 时用新文件替换旧文件（同样做校验）             |
| handleConfirm            | —                      | 手动触发导入                                                  |
| parseFilenameFromHeaders | `(headers?) => string` | 从 `Content-Disposition` 解析文件名（支持 `filename*` UTF-8） |
| handleDownloadTemplate   | —                      | 手动触发模板下载                                              |

## 接口约定（ImportResponse）

```ts
interface ImportResponse {
	status?: number // 0 表示业务成功；未返回时按成功处理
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
	} | null
}

interface TemplateFileResponse {
	data?: unknown // 文件流
	headers?: Record<string, string>
}
```

- **成功判定**：`res` 存在，且 `status` 未返回或 `status === 0`；`res` 为空或 `status !== 0` 视为失败；
- **失败处理**：保持导入弹框与已选文件，提示 `res.message || '导入失败'`，抛出 `error(res)`；
- **成功处理**：关闭导入弹框并重置文件 → 抛出 `success(res)`（父级可立即刷新）→ 读取 `res.data`；`failCount > 0` 或 `detailList` 是数组时打开「导入结果」弹框，否则提示 `ElMessage.success('操作成功')`；
- **请求异常**：只抛出 `error(err)`，不弹默认提示（避免与请求拦截器重复提示），导入框保持打开、文件保留；
- **FormData 组成**：`append(fileKey, selectedFile)`，再按 `data` 的键逐个 `append`（跳过 `null` / `undefined`；数字、布尔会被 FormData 转成字符串）。

### 导入结果弹框

- 统计优先取接口返回的 `totalCount` / `successCount` / `failCount`；字段缺失或不是有限数字时，按明细行兜底：总数 = 明细行数，成功数 = `success === true` 的行数，失败数 = `success === false` 的行数；
- 明细全量展示（成功行与失败行都展示），列固定为：行号、导入内容、是否成功、失败原因；「是否成功」只有 `success === true` 显示「成功」，其余（含未传 `success`）显示「失败」；
- 明细表最大高度 360，内容与失败原因列溢出省略；无明细时只展示统计卡片；`detailList` 只要是数组（即使为空数组）也会打开结果弹框；
- 结果弹框固定宽 780px、`append-to-body`、点击遮罩不关闭；未提供底部按钮，通过右上角关闭（ESC 默认也可关闭）。

### 模板下载响应

- 文件流取值：`res.data || res`（兼容 axios 响应与直接返回 Blob）；
- 模板下载走 `src/utils/download.ts`：空数据直接失败；小于 1MB 的 Blob 会尝试按文本解析，**解析为 JSON 时只有 `success` 为真值才视为成功**，其余 JSON 会被拦截并提示 `data.message || '模板下载失败'`（注意这里与 [BaseExport](./BaseExport.md) 的 `success` / `status` 双信封规则不同）；
- 下载异常提示 `err.message || '模板下载失败'`，加载态在 `finally` 中复位。

## 行为与状态

### 完整流程

1. 点击触发按钮：重置文件列表与待导入文件，打开导入弹框（540px、`append-to-body`、点击遮罩不关闭）；
2. 选择文件：`on-change` 先校验大小、再校验类型，通过后记录原始 `File`，并把文件列表收敛为单个文件；
3. 点击确定：未选文件提示「请选择要导入的文件」；`importApi` 不是函数时提示「请传入正确的导入接口方法」；
4. 组装 FormData 并调用 `importApi`，确定按钮进入 loading（导入期间不可重复提交）；
5. 按响应判定成败：失败保持弹框并提示；成功关闭弹框、抛出 `success`，再按需打开结果弹框；
6. 无论成败，`loading` 在 `finally` 中复位。

### 文件校验与替换

- 大小：`file.size > resolveLimitSize(limitSize) * 1024 * 1024` 视为超限，提示 `文件大小不能超过 {生效值}MB` 并从列表移除该文件；
- `limitSize` 非法（`'abc'`、`NaN`、`Infinity`、`0`、负数）统一回落 10MB；字符串数字（如 `'20'`）经 `Number()` 转换后生效；
- 类型：`accept` 按逗号拆分为规则并转小写；`.` 开头按文件扩展名后缀匹配，`xxx/*` 形式按 MIME 前缀匹配，其余按完整 MIME 相等匹配；`accept` 为空时不限制；
- 校验顺序固定为「大小 → 类型」，失败提示分别为大小超限与「不支持的文件类型」，失败文件会被移出列表并清空待导入文件；
- 上传组件 `limit=1`：已有文件时再次选择走 `on-exceed`，新文件校验通过后清空旧文件并替换；校验不通过则保留旧文件；
- 移除文件（`on-remove`）会清空待导入文件；重新打开弹框或关闭弹框都会整体重置；
- 弹框底部提示文案固定为「仅支持 xls/xlsx 格式，文件大小不超过 {生效值}MB」，自定义 `accept` 时实际校验以 `accept` 为准，提示中的格式文案不会随之变化。

### 模板文件名解析

优先级：`templateName` > 响应头 `Content-Disposition` > 默认值 `批量导入模板.xlsx`。

- 解析支持 `filename*=UTF-8''...` 与 `filename="..."`（先 `decodeURIComponent`，失败时使用原始值）；
- 净化规则：去掉 C0 控制字符（含换行、制表符）、删除符与路径分隔符 `/`、`\`，再 `trim()`；
- 扩展名校验：文件名有扩展名且 `accept` 中声明了扩展名规则时，扩展名必须命中；扩展名不符或文件名为空时回退默认文件名；文件名没有扩展名、或 `accept` 只写 MIME（没有 `.` 规则）时不做扩展名限制。

### 弹框与加载态

- 导入弹框固定宽 540px、`append-to-body`、`close-on-click-modal=false`；底部「取消」直接关闭，「确定」显示导入 loading；
- 右上角关闭按钮与 ESC 走 `before-close`，会先重置文件状态再关闭；底部「取消」只关闭弹框（下次打开时由打开流程统一重置）；导入成功后组件先关闭弹框、再手动执行同一套重置逻辑；
- 模板下载按钮独立 loading，不影响导入按钮；下载失败只提示，不关闭弹框；
- `disabled` 只控制触发按钮，不改变弹框内部行为（弹框打开后外部禁用不生效）。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 接口没返回 `status` 会怎样？ | 视为成功（兼容无状态码的接口），并继续按 `data` 展示结果 |
| 为什么导入成功却没有「导入结果」弹框？ | 只有 `failCount > 0` 或 `detailList` 是数组时才弹出；全部成功且无明细时只提示「操作成功」 |
| 统计数字和明细行数对不上？ | 统计优先用接口返回的 `totalCount` / `successCount` / `failCount`；缺失时才按明细兜底 |
| 明细里 `success` 没传为什么显示「失败」？ | 表格按 `success === true` 显示成功，其余一律显示失败；兜底统计也只计入 `true` / `false` |
| 模板下载后文件名变成「批量导入模板.xlsx」？ | 响应头没有 `Content-Disposition`、文件名被净化后为空，或扩展名与 `accept` 声明不符 |
| 模板下载提示失败但接口返回 200？ | 返回的是错误 JSON（`success` 不为真）被下载工具拦截；请后端返回真实文件流 |
| `limitSize` 传 0 或负数为什么是 10MB？ | 非法值统一回落默认 10MB，提示文案与校验共用该结果 |
| 选择文件后确定按钮提示「请选择要导入的文件」？ | 文件被大小 / 类型校验移除，或已手动移除文件；重新选择通过校验的文件即可 |
| 导入失败时弹框会关闭吗？ | 不会；弹框与已选文件保留，可直接重试或更换文件 |
| 导入接口报错为什么没有提示？ | 组件只在业务失败时提示；请求异常交由宿主请求拦截器统一提示，同时抛出 `error` |
| 能自定义弹框宽度或标题吗？ | 不能；宽度固定 540px、标题取 `text`。需要自定义布局请直接用 `BaseDialog` + `el-upload` 自行封装 |
| 组件会自己刷新列表吗？ | 不会；在 `success` 中调用表格 `refresh()` |

## 相关组件

- [BaseImport](./BaseImport.md)：单文件导入按钮，只回传 `File`，不带弹框与结果统计；
- [BaseExport](./BaseExport.md)：导出按钮，与导入互为反向操作；
- [BaseTable](./BaseTable.md)：导入完成后刷新列表；
- [BaseTableSearch](./BaseTableSearch.md)：搜索区，常与导入 / 导出一起放在列表页；
- [BaseSelect](./BaseSelect.md)：可在 `extra` 插槽中作为导入类型选择器。

<script setup lang="ts">
import { ref } from 'vue'
import { mockImportApi, mockTemplateApi } from '../.vitepress/theme/mock'

/** 进阶演示通用延迟 */
function batchDelay(ms = 300): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms))
}

/** 进阶 1：extra 插槽 + data 额外字段演示 */
const batchImportType = ref(1)
const batchTypeOptions = [
	{ label: '考勤导入', value: 1 },
	{ label: '排班导入', value: 2 }
]
const batchExtraTip = ref('（尚未导入）')
const batchTemplateTip = ref('尚未下载模板')
const batchSubmittedType = ref('')

async function batchExtraImportApi(formData: FormData): Promise<unknown> {
	batchSubmittedType.value = String(formData.get('importType') ?? '')
	await batchDelay(400)
	return {
		status: 0,
		message: 'success',
		data: {
			totalCount: 6,
			successCount: 5,
			failCount: 1,
			detailList: [
				{ rowNum: 2, importContent: 'E1002 王五', success: true, failReason: '' },
				{ rowNum: 4, importContent: 'E1004 赵六', success: false, failReason: '工号不存在' }
			]
		}
	}
}

function handleBatchExtraSuccess(res: { data?: { failCount?: number } | null } | undefined): void {
	const failCount = Number(res?.data?.failCount || 0)
	batchExtraTip.value = `导入完成：data.importType=${batchSubmittedType.value}，failCount=${failCount}`
}

function handleBatchExtraError(err: unknown): void {
	batchExtraTip.value = `导入失败：${JSON.stringify(err)}`
}

async function batchExtraTemplateApi(params: Record<string, unknown>): Promise<unknown> {
	batchTemplateTip.value = `模板接口收到 templateParams：${JSON.stringify(params)}`
	await batchDelay(200)
	return new Blob(['demo template'], { type: 'application/vnd.ms-excel' })
}

/** 进阶 2：自定义模板文件名演示 */
const batchUseExplicitName = ref(true)
const batchHeaderFilename = `attachment; filename*=UTF-8''${encodeURIComponent('考勤导入模板-响应头.xlsx')}`

async function batchNamedTemplateApi(): Promise<unknown> {
	await batchDelay(200)
	return {
		data: new Blob(['demo template'], { type: 'application/vnd.ms-excel' }),
		headers: { 'content-disposition': batchHeaderFilename }
	}
}

/** 进阶 3：部分成功读取明细演示 */
const batchPartialMode = ref('partial')
const batchPartialTip = ref('（尚未导入）')

async function batchPartialImportApi(): Promise<unknown> {
	await batchDelay(400)
	if (batchPartialMode.value === 'all') {
		return { status: 0, message: 'success', data: { totalCount: 8, successCount: 8, failCount: 0 } }
	}
	return {
		status: 0,
		message: 'success',
		data: {
			totalCount: 8,
			successCount: 6,
			failCount: 2,
			detailList: [
				{ rowNum: 2, importContent: 'E1002 王五', success: true, failReason: '' },
				{ rowNum: 5, importContent: 'E1005 钱七', success: false, failReason: '日期格式错误' }
			]
		}
	}
}

function handleBatchPartialSuccess(res: { data?: { failCount?: number } | null } | undefined): void {
	const failCount = Number(res?.data?.failCount || 0)
	batchPartialTip.value =
		failCount > 0
			? `success 已触发：failCount=${failCount}，可在此提示并刷新列表；随后弹出结果明细`
			: 'success 已触发：全部成功且无 detailList，组件只提示「操作成功」'
}
</script>
