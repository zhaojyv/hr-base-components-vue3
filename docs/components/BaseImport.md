# BaseImport 文件导入

文件导入按钮：点击后打开系统文件选择框，选中文件后通过 `change` 事件回传 `File`；组件本身不发请求、不弹框，适合与页面自己的上传逻辑配合使用。需要弹框、文件校验与导入结果统计时请使用 [BaseBatchImport](./BaseBatchImport.md)。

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

## 适用场景

- 页面已有自己的上传逻辑（如调用 `FormData` 接口、走 OSS 直传），只需要一个「选择文件」入口；
- 导入前需要业务侧弹确认框、做额外参数拼装或二次校验；
- 一个页面存在多个导入按钮（不同业务 / 不同行），需要互不干扰的文件选择实例；
- 需要在导入后由页面自行控制按钮 loading / disabled 状态。

## 基础用法

```vue
<script setup lang="ts">
function handleImport(file: File | ''): void {
	if (!file) return
	// 调用上传接口
}
</script>

<template>
	<BaseImport text="导入" accept=".xlsx,.xls" @change="handleImport" />
</template>
```

## 进阶用法

### 配合上传接口（FormData）

<ClientOnly>
	<div class="demo-block">
		<BaseImport
			text="导入考勤"
			accept=".xlsx,.xls"
			@change="handleFormDataImport"
		/>
		<div class="demo-tip">{{ formDataImportTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ElMessage } from 'element-plus'
import * as api from '@/api/attendance'

async function handleImport(file: File | ''): Promise<void> {
	if (!file) return
	const formData = new FormData()
	formData.append('file', file)
	formData.append('importType', '1')
	await api.uploadAttendance(formData)
	ElMessage.success('导入成功')
}
</script>

<template>
	<BaseImport text="导入考勤" accept=".xlsx,.xls" @change="handleImport" />
</template>
```

### 手动控制 loading / disabled

<ClientOnly>
	<div class="demo-block">
		<BaseImport
			text="导入（模拟上传）"
			:loading="importUploading"
			:disabled="importUploading || importManualDisabled"
			accept=".xlsx,.xls"
			@change="handleLoadingImport"
		/>
		<div style="margin-top: 8px">
			<el-switch v-model="importManualDisabled" active-text="手动禁用" />
		</div>
		<div class="demo-tip">
			按钮状态：{{ importUploading ? '上传中（loading + disabled）' : importManualDisabled ? '已手动禁用' : '可点击' }}；最近文件：{{ importLatestFile }}
		</div>
	</div>
</ClientOnly>

组件不内置请求状态；`loading`、`disabled`、`size` 等未声明的属性会经 `$attrs` 透传给内部 `el-button`。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/attendance'

const uploading = ref(false)

async function handleImport(file: File | ''): Promise<void> {
	if (!file) return
	uploading.value = true
	try {
		const formData = new FormData()
		formData.append('file', file)
		await api.uploadAttendance(formData)
	} finally {
		uploading.value = false
	}
}
</script>

<template>
	<BaseImport text="导入" :loading="uploading" :disabled="uploading" @change="handleImport" />
</template>
```

### 一个页面多个导入实例

<ClientOnly>
	<div class="demo-block">
		<div
			v-for="item in importRows"
			:key="item.id"
			class="demo-row"
			style="margin-bottom: 8px"
		>
			<span style="min-width: 48px">{{ item.name }}</span>
			<BaseImport
				size="small"
				:text="'导入 ' + item.name"
				accept=".xlsx,.xls"
				@change="(file) => handleRowImport(item, file)"
			/>
		</div>
		<div class="demo-tip">最近一次行内导入：{{ rowImportTip }}</div>
	</div>
</ClientOnly>

每个实例在挂载时自行创建并持有一个隐藏 `input`，卸载时移除，互不覆盖，适合表格行内导入：

```vue
<script setup lang="ts">
import { ref } from 'vue'

const rows = ref([
	{ id: 1, name: '考勤' },
	{ id: 2, name: '排班' }
])

function handleRowImport(item: { id: number; name: string }, file: File | ''): void {
	if (!file) return
	// 按 item.id 调用对应上传接口
}
</script>

<template>
	<div v-for="item in rows" :key="item.id" class="row">
		<span>{{ item.name }}</span>
		<BaseImport
			size="small"
			:text="`导入 ${item.name}`"
			accept=".xlsx,.xls"
			@change="(file) => handleRowImport(item, file)"
		/>
	</div>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| type | `'primary' \| 'success' \| 'warning' \| 'info' \| 'danger' \| 'text' \| 'default'` | `'primary'` | 按钮类型 |
| text | `string` | `'导入'` | 按钮文字 |
| showIcon | `boolean` | `true` | 是否展示上传图标（`Upload`） |
| accept | `string` | `'.xls,.xlsx'` | 可选文件类型，同原生 `accept`；同时用于选中后的扩展名二次校验 |

其余属性（`size`、`disabled`、`loading` 等）经 `$attrs` 透传给内部 `el-button`。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| change | `(file: File \| '')` | 选中文件回传 `File`；未取得文件、或扩展名二次校验未通过时回传空串（浏览器取消选择通常不会触发 `change`） |

## Slots

无自定义插槽：按钮内容只由 `text` 与 `showIcon` 控制。

## 暴露方法

未暴露任何方法：组件不持有文件状态，也没有打开 / 重置方法；每次选择后内部 `input` 会自动复位，同一文件可重复选择。

## 行为与状态

### 隐藏 input 的创建与挂载

- 挂载时（`onMounted`）创建一个 `type="file"` 的隐藏 `input` 并追加到 `body`，样式为 `opacity: 0; position: absolute; left: -2000%`（`type=file` 无法用 `display: none` 触发选择框）；
- 隐藏 `input` 不使用固定 DOM id，每个组件实例各持一个，多个实例不会互相覆盖；
- 若点击时隐藏 `input` 尚未创建（如挂载阶段被跳过），首次点击会惰性补建后再触发选择；
- 每次点击前把 `props.accept` 同步到 `input.accept`，父级动态修改 `accept` 后下一次选择即生效。

### accept 二次校验

原生 `accept` 只约束系统选择框的默认过滤，用户仍可切换为「所有文件」，因此组件在 `change` 中再做一次扩展名校验：

- 只提取 `accept` 中以 `.` 开头的扩展名规则（去空格、转小写）；MIME 规则不参与二次校验；
- `accept` 中没有扩展名规则（如只写 MIME，或为空）时不做限制，始终回传 `File`；
- 文件名后缀命中任一扩展名即通过；
- 未通过时提示 `仅支持 {扩展名列表} 格式的文件`（扩展名以「、」连接），并回传空串。

### 选择与复位

- 读取 `input.files[0]` 后立即把 `input.value` 置空，保证同一文件可再次选择并触发 `change`；
- 拿到文件 → 回传 `File`；没有文件 → 回传空串；
- 组件不读取文件内容、不校验大小、不发请求、不维护 loading；
- 取消选择时浏览器通常不触发 `change`，页面不会收到空串回调，需要清理状态请在点击按钮前自行处理。

### 卸载清理

- 卸载时（`onUnmounted`）移除 `change` 监听并从 `body` 上移除隐藏 `input`，再置空引用，避免 DOM 泄漏与卸载后的回调；
- 服务端渲染（无 `document`）时挂载阶段跳过创建隐藏 `input`，不会执行 DOM 操作。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 选完文件为什么没有反应？ | 组件只发 `change`，需要监听并自行上传；未通过扩展名校验时会先弹警告并回传空串 |
| 取消选择会回传空串吗？ | 通常不会：浏览器取消文件选择不触发 `change`，页面收不到回调 |
| 为什么 Excel 文件在系统选择框里是灰的？ | 由 `accept` 控制；请确认包含 `.xlsx` / `.xls`（或对应 MIME） |
| 用户切换成「所有文件」选了别的类型会怎样？ | 选中后按 `accept` 的扩展名规则二次校验，不通过则警告并回传空串 |
| 需要限制文件大小怎么办？ | 组件不做大小校验，在 `change` 回调里判断 `file.size` 后提示并中断 |
| 需要在导入期间禁用按钮？ | 给组件传 `:disabled` 或 `:loading`（经 `$attrs` 透传给 `el-button`），由页面状态控制 |
| 支持一次选择多个文件吗？ | 不支持，隐藏 `input` 未设置 `multiple`，只回传第一个文件 |
| 同一文件能连续选两次吗？ | 可以，每次读取后都会复位 `input.value` |
| 会在页面上留下多余的 DOM 吗？ | 不会，隐藏 `input` 在组件卸载时移除并解绑事件 |
| 组件会自动上传吗？ | 不会，只负责选择与回传 `File` |

## 相关组件

- [BaseBatchImport](./BaseBatchImport.md)：弹框式批量导入，内置大小 / 类型校验、模板下载与导入结果明细；
- [BaseExport](./BaseExport.md)：导出按钮，与导入互为反向操作；
- [BaseTable](./BaseTable.md)：导入完成后刷新列表；
- [BaseTableSearch](./BaseTableSearch.md)：搜索区，常与导入 / 导出按钮放在同一页面。

<script setup lang="ts">
import { ref } from 'vue'

const fileName = ref('')

function handleChange(file: File | ''): void {
	fileName.value = file ? file.name : ''
}

/** 配合上传接口（FormData）演示：局部 mock 上传 */
const formDataImportTip = ref('未选择文件（选择 .xlsx / .xls 后会走局部 mock 上传）')
let formDataImportSeq = 0

function handleFormDataImport(file: File | ''): void {
	if (!file) {
		formDataImportTip.value = '未通过扩展名校验，change 回传空串'
		return
	}
	const seq = ++formDataImportSeq
	const formData = new FormData()
	formData.append('file', file)
	formData.append('importType', '1')
	formDataImportTip.value = `已选中 ${file.name}（${(file.size / 1024).toFixed(1)} KB），组装 FormData 并模拟上传…`
	setTimeout(() => {
		if (seq !== formDataImportSeq) return
		formDataImportTip.value = `模拟上传成功：FormData 字段 ${Array.from(formData.keys()).join(' / ')}，文件名 ${file.name}`
	}, 600)
}

/** 手动控制 loading / disabled 演示 */
const importUploading = ref(false)
const importManualDisabled = ref(false)
const importLatestFile = ref('（无）')
let importLoadingSeq = 0

function handleLoadingImport(file: File | ''): void {
	if (!file) return
	const seq = ++importLoadingSeq
	importLatestFile.value = file.name
	importUploading.value = true
	setTimeout(() => {
		if (seq !== importLoadingSeq) return
		importUploading.value = false
	}, 1200)
}

/** 多导入实例演示 */
const importRows = [
	{ id: 1, name: '考勤' },
	{ id: 2, name: '排班' }
]
const rowImportTip = ref('（无）')

function handleRowImport(item: { id: number; name: string }, file: File | ''): void {
	rowImportTip.value = `${item.name}（id=${item.id}）→ ${file ? file.name : '未通过校验'}`
}
</script>
