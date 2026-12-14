# BaseExport 自定义导出

导出按钮组件：点击后调用导出接口取文件流并直接触发浏览器下载，内置加载态、错误 JSON 识别、下载结果提示与可选的前置校验。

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

## 适用场景

- 列表页按当前查询条件导出 Excel / CSV / 文本文件（接口返回文件流）；
- 接口返回 `{ data: Blob }` 等包装结构，需要按 `dataPath` 取文件流；
- 需要在导出前校验（如无数据、未选择组织）时拦截，并自定义提示；
- 后端可能返回错误 JSON（错误体被包装成 Blob）而需要统一拦截，避免把错误信息当文件下载。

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

接口返回包装结构的场景（如 `{ data: Blob }`），用 `dataPath` 指定文件流所在键：

```vue
<BaseExport name="导出文件.xlsx" data-path="data" :api="api.exportXxx" />
```

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 结合搜索条件与总数校验

`beforeExport` 返回 `false` 会直接中断，不进入 loading，也不发请求；提示由调用方负责。

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-input
				v-model="exportSearchData.month"
				style="width: 160px"
				placeholder="导出月份"
			/>
			<BaseExport
				:api="mockExportApi"
				name="考勤明细.txt"
				:params="exportParams"
				:before-export="beforeExportList"
				:callback="handleListExported"
			/>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="total = 3">模拟查询到 3 条</el-button>
			<el-button @click="total = 0">模拟 0 条数据</el-button>
		</div>
		<div class="demo-tip">
			当前总数：{{ total }}；导出参数：{{ JSON.stringify(exportParams) }}；下载成功回调执行 {{ exportCallbackCount }} 次（总数 0 时点击导出只提示、不请求）
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import * as api from '@/api/attendance'

const searchData = ref<Record<string, unknown>>({})
const total = ref(0)

const exportParams = computed(() => ({ ...searchData.value }))

function beforeExport(): boolean {
	if (!total.value) {
		ElMessage.warning('当前没有可导出的数据')
		return false
	}
	return true
}
</script>

<template>
	<BaseExport :api="api.exportList" name="考勤明细.xlsx" :params="exportParams" :before-export="beforeExport" />
</template>
```

### 后端返回错误 JSON（status 信封）

后端在无权限 / 无数据时仍返回 200，但响应体是 JSON 而不是文件。组件会把小于 1MB 的 Blob 按文本解析，命中 `success`（布尔）或 `status`（数字）任一信封即按业务结果处理，此时不会触发下载：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseExport
				:api="envelopeApi"
				name="信封演示.txt"
				:callback="handleEnvelopeExported"
			/>
			<el-radio-group v-model="envelopeMode">
				<el-radio value="error">错误 JSON 信封</el-radio>
				<el-radio value="success">成功 JSON 信封</el-radio>
				<el-radio value="file">正常文件流</el-radio>
			</el-radio-group>
		</div>
		<div class="demo-tip">
			当前返回：{{ envelopeModeText }}；只有判定为文件流才会提示「下载成功」并执行 callback（已执行 {{ envelopeCallbackCount }} 次）
		</div>
	</div>
</ClientOnly>

```json
{ "status": 1, "message": "没有可导出的数据" }
```

命中后提示 `message`，因此后端只需保证错误响应体里带有 `message`（或 `msg` / `data.message`）即可。若信封里 `success: true`，组件会按导出成功处理并下载该 Blob（即下载到一段 JSON 文本），成功响应请务必返回真正的文件流。

### dataPath + callback + MIME

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-input
				v-model="detailMonth"
				style="width: 160px"
				placeholder="导出月份"
			/>
			<BaseExport
				:api="detailExportApi"
				data-path="data"
				name="考勤明细.xlsx"
				mime-type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
				:params="{ month: detailMonth }"
				:callback="handleDetailExported"
			/>
		</div>
		<div class="demo-tip">
			接口返回 { data: Blob }，通过 data-path 取文件流；callback 已执行 {{ detailCallbackCount }} 次，月份会随 params 传给接口
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import * as api from '@/api/attendance'

const month = '2026-12'

function handleExported(): void {
	// 下载已触发（组件已提示「下载成功」），可在这里做埋点、记录日志或刷新总条数
}
</script>

<template>
	<BaseExport
		:api="api.exportDetail"
		data-path="data"
		name="考勤明细.xlsx"
		mime-type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
		:params="{ month }"
		:callback="handleExported"
	/>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| api | `(params?: Record<string, unknown>) => Promise<unknown>` | — | **必填**，导出接口；调用时传入 `{ ...params }`，必须返回 Promise |
| name | `string` | `''` | **必填**，下载文件名（建议带扩展名）；为空时回退 `导出文件-YYYYMMDDHHmmss.xls` |
| type | `'primary' \| 'success' \| 'warning' \| 'info' \| 'danger' \| 'text' \| 'default'` | `'primary'` | 按钮类型（按钮固定 `plain` 样式） |
| text | `string` | `'导出'` | 按钮文字 |
| mimeType | `string` | `''` | 下载文件的 MIME 类型；作为 `new Blob([data], { type })` 的类型，留空不指定（浏览器一般按文件名扩展名处理） |
| params | `Record<string, unknown>` | `{}` | 传给导出接口的参数（浅拷贝后传入） |
| beforeExport | `((params: Record<string, unknown>) => boolean) \| null` | `null` | 导出前置校验；同步调用，返回 `false` 时中断且不进入 loading |
| callback | `Function` | `() => () => ({})` | 下载成功（判定为文件流）后的回调，内部用 `isFunc` 判断后才调用 |
| dataPath | `string` | `''` | 接口响应中文件流的键名；留空表示响应本身即文件流 |

其余属性（如 `size`、`disabled`、`link`）经 `$attrs` 透传给内部 `el-button`。

## Events

无自定义事件。结果通过 `ElMessage` 提示：

| 场景                                    | 提示                                                                  |
| --------------------------------------- | --------------------------------------------------------------------- |
| `api` 缺失                              | `ElMessage.warning('请传入导出接口')`                                 |
| 判定为文件流并触发下载                  | `ElMessage.success('下载成功')`                                       |
| 判定为业务失败 JSON / 空 Blob / 非 Blob | `ElMessage.error(message \|\| msg \|\| data.message \|\| '下载失败')` |
| 接口 Promise 拒绝                       | `ElMessage.error(error.message \|\| '导出失败')`                      |
| 接口同步抛错                            | 同上，并复位 loading                                                  |

`click` 未声明为组件事件，会随 `$attrs` 透传给 `el-button`，与内部导出流程同时生效；`@click.stop` 只阻止冒泡，不会阻止导出。

## Slots

无自定义插槽：按钮文案由 `text` 控制，下载文件名由 `name` / `dataPath` 控制。

## 暴露方法

通过模板 `ref` 调用（页面正常使用无需 ref）：

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| handleExport | — | 手动触发导出流程（与点击按钮等效） |
| downloadFile | `(data: string \| ArrayBuffer \| Blob \| null \| undefined, filename: string) => boolean` | 直接触发下载；数据为空或创建下载链接异常时返回 `false` |

## 响应约定（文件流 / JSON 信封）

响应取值：`dataPath` 为空时取接口返回值本身，否则取 `response[dataPath]`。随后按下表处理：

| 返回值 | 处理 |
| --- | --- |
| `Blob` 且 `size === 0` | 视为无数据，提示「下载失败」 |
| `Blob` 且 `size >= 1MB` | 跳过文本探测，直接作为文件下载 |
| `Blob` 且 `size < 1MB`，内容不是 JSON | 作为文件下载（CSV / 文本等） |
| `Blob` 且解析出 JSON，含布尔 `success` | `success !== false` 为成功；`success: false` 为失败 |
| `Blob` 且解析出 JSON，含数字 `status` | `status === 0` 为成功，其余为失败 |
| `Blob` 且解析出 JSON，但 `success` / `status` 都不是预期类型 | 非业务信封，按文件下载（如 `success: "true"` 会被当作文件） |
| 非 `Blob`（`undefined`、普通对象等） | 视为失败，读取 `message` / `msg` / `data.message` 提示 |

失败时的提示文案按 `message` → `msg` → `data.message` → 「下载失败」顺序取第一个非空值。同时带布尔 `success` 与数字 `status` 时以 `success` 为准。大于等于 1MB 的错误 JSON 不会被拦截，会按文件下载，这是为避免全量读取大文件做的取舍。

## 行为与状态

- **流程**：点击 → 若正在 loading 直接忽略 → 校验 `api` → 执行 `beforeExport`（`false` 中断）→ 置 loading → 调用 `api` → 等待 Promise → 识别文件流 / 错误 JSON → 提示并按需下载 → 复位 loading；
- **防重复点击**：loading 期间重复点击直接返回，不会并发请求；
- **同步抛错**：`api` 在调用阶段直接抛错（如参数校验不通过）时会复位 loading 并提示错误，不会卡在加载态；
- **Promise 拒绝**：进入 `catch` 提示 `error.message || '导出失败'`，并复位 loading；
- **文件名**：优先 `name`；为空时使用 `导出文件-${dayjs().format('YYYYMMDDHHmmss')}.xls`；
- **下载实现**：`new Blob([data], { type: mimeType })` → `URL.createObjectURL` → 创建隐藏 `<a download>` 并点击 → 移除节点 → `setTimeout(0)` 后 `revokeObjectURL`（避免部分浏览器因立即回收而中断下载）；
- **回调时机**：只有判定为文件流时才提示「下载成功」，随后执行 `callback`；`downloadFile` 的返回值不影响提示与回调（例如浏览器拦截下载时仍会提示成功）；
- **无取消能力**：组件不持有 `AbortController`，需要取消请在 `api` 内部自行实现；
- **与列表联动**：导出不改变列表数据；如需刷新总条数或记录日志，在 `callback` 中处理。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 点击没有任何反应？ | 检查是否传入 `api`（会提示「请传入导出接口」），以及 `beforeExport` 是否返回了 `false`（无提示，提示由调用方负责） |
| 请求成功但没有下载文件？ | 响应被判为业务失败（空 Blob、非 Blob、错误 JSON），看 `ElMessage.error` 的具体文案 |
| 下载到的是 JSON 文本？ | 后端成功时返回了 `success: true` 的 JSON（被判为成功并下载），或错误 JSON 超过 1MB 跳过了文本探测；成功响应应返回真正文件流 |
| 提示「下载失败」但没有具体原因？ | 失败响应没有 `message` / `msg` / `data.message`，或返回了 0 字节 Blob / 非 Blob |
| `name` 可以留空吗？ | 可以（必填但默认为空），会回退 `导出文件-时间戳.xls`；建议总是带扩展名 |
| 下载的 Excel 打不开 / 类型不对？ | 指定 `mimeType`（如 `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`），并保证 `name` 扩展名正确 |
| `callback` 会在失败时执行吗？ | 不会；只有判定为文件流后执行。`downloadFile` 自身失败也不影响回调 |
| 能避免重复点击发起多次请求吗？ | 内置 loading 防重；跨组件并发需要业务层控制 |
| `beforeExport` 支持异步校验吗？ | 不支持；它按同步函数使用，返回 Promise 会被当作真值继续导出，异步校验请在点击前完成或改为在 `api` 中拒绝 |
| 导出后如何刷新列表？ | 在 `callback` 中调用表格的 `refresh()` 或重新拉取总条数 |

## 相关组件

- [BaseTable](./BaseTable.md)：列表组件，导出参数常来自其 `params` / 当前查询条件；
- [BaseTableSearch](./BaseTableSearch.md)：搜索区，导出通常复用其查询数据；
- [BaseBatchImport](./BaseBatchImport.md)：批量导入，内置模板下载与导入结果统计；
- [BaseImport](./BaseImport.md)：单文件导入按钮（只回传 File，不发起请求）。

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { mockExportApi } from '../.vitepress/theme/mock'

/** 结合搜索条件与总数校验演示 */
const exportSearchData = ref({ month: '2026-12' })
const total = ref(3)
const exportParams = computed(() => ({ ...exportSearchData.value }))
const exportCallbackCount = ref(0)

function beforeExportList(): boolean {
	if (!total.value) {
		ElMessage.warning('当前没有可导出的数据')
		return false
	}
	return true
}

function handleListExported(): void {
	exportCallbackCount.value++
}

/** 错误 JSON 信封演示 */
const envelopeMode = ref<'error' | 'success' | 'file'>('error')
const envelopeCallbackCount = ref(0)
const envelopeModeText = computed(() => {
	if (envelopeMode.value === 'error') return '错误 JSON 信封（status: 1），点击导出应提示 message 且不下载'
	if (envelopeMode.value === 'success') return '成功 JSON 信封（status: 0），会被当作文件下载（内容为 JSON 文本）'
	return '正常文本文件流，触发下载并提示「下载成功」'
})

function envelopeApi(): Promise<unknown> {
	return new Promise((resolve) => {
		window.setTimeout(() => {
			if (envelopeMode.value === 'error') {
				resolve(
					new Blob([JSON.stringify({ status: 1, message: '没有可导出的数据' })], { type: 'application/json' })
				)
			} else if (envelopeMode.value === 'success') {
				resolve(new Blob([JSON.stringify({ status: 0, message: 'ok' })], { type: 'application/json' }))
			} else {
				resolve(new Blob(['demo export content'], { type: 'text/plain' }))
			}
		}, 300)
	})
}

function handleEnvelopeExported(): void {
	envelopeCallbackCount.value++
}

/** dataPath + callback + MIME 演示 */
const detailMonth = ref('2026-12')
const detailCallbackCount = ref(0)

function detailExportApi(params?: Record<string, unknown>): Promise<unknown> {
	return new Promise((resolve) => {
		window.setTimeout(() => {
			const month = String(params?.month || '')
			resolve({
				data: new Blob([`考勤明细 ${month}`], {
					type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
				})
			})
		}, 300)
	})
}

function handleDetailExported(): void {
	detailCallbackCount.value++
}
</script>
