# BasePreview 文件预览

文件在线预览工具：调用 `createPreview(options)` 按文件类型动态挂载对应的预览弹窗，支持图片、PDF（整篇 / 分页）、Word（docx）、Excel（xlsx）、视频（mp4）与 iframe 内嵌；暂不支持的类型引导下载查看。预览重依赖全部为可选 peer，且通过独立入口 `hr-base-components-vue3/preview` 使用，不进入主入口组件图。

## 在线预览

> BasePreview 依赖 PDF / Word / Excel / 视频预览库（可选 peer 依赖），文档站不内置这些重依赖；基础接入以说明为主，进阶用法中的图片 / iframe 提供内嵌演示，PDF / Office / 视频仅演示分发结果。

**接入准备**：先按需要的文件类型安装对应依赖（不用的类型不必安装）：

```bash
# 图片、iframe 预览无需额外依赖；按需安装以下任意组合
pnpm add @js-preview/pdf @js-preview/docx @js-preview/excel pdf-vue3 xgplayer
```

**入口**：从独立子路径导入，避免主入口被打包进 PDF / Office 解析器：

```ts
import { createPreview } from 'hr-base-components-vue3/preview'
import type { PreviewOptions } from 'hr-base-components-vue3/preview'

createPreview({
	fileUrl: 'https://example.com/files/report.pdf',
	fileName: '考勤报表.pdf'
})
```

> 未安装某类型依赖时，打开该类型会提示「预览组件加载失败」，其它类型不受影响。

## 适用场景

- 列表 / 详情中的「附件」「证明材料」「导出结果」需要点击后弹窗在线预览；
- 附件既有图片、PDF，也有 Word / Excel / 视频，希望用一处调用按扩展名自动分发；
- PDF 需要按页翻看（`limit: true`），或需要「保存」把文件下载下来；
- 第三方系统提供的在线预览页（如 OA 文档预览服务）需要 iframe 内嵌或新窗口打开。

## 基础用法

```vue
<script setup lang="ts">
import { createPreview } from 'hr-base-components-vue3/preview'

const file = { fileUrl: 'https://example.com/files/report.pdf', fileName: '考勤报表.pdf' }
</script>

<template>
	<el-button type="primary" link @click="createPreview(file)"> 查看附件 </el-button>
</template>
```

`fileName` 可省略：组件会取 `fileUrl` 路径最后一段（自动剔除 `?` / `#` 后的查询串与哈希）作为文件名；文件名缺扩展名时回退 `fileUrl` 的扩展名补齐。

## 进阶用法

### 1. 按扩展名自动分发（列表附件）

无需判断类型，`createPreview` 会按扩展名选择预览组件；不支持的扩展名会弹确认框引导下载：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-button @click="previewAttachment(demoAttachFiles[0])">查看 考勤统计.png</el-button>
			<el-button @click="previewAttachment(demoAttachFiles[1])">查看 考勤月报.pdf</el-button>
			<el-button @click="previewAttachment(demoAttachFiles[2])">查看 说明文档.txt</el-button>
		</div>
		<div class="demo-tip">{{ attachTip }}</div>
		<ImagePreview
			v-if="imagePreviewTarget"
			:url="imagePreviewTarget.attachUrl"
			:name="imagePreviewTarget.attachName"
			@closed="imagePreviewTarget = null"
		/>
	</div>
</ClientOnly>

> 文档站未内置 PDF / Office / 视频重依赖：本页只用无依赖的图片与 iframe 预览做真实交互，其余类型仅演示按扩展名的分发结果。

```ts
import { createPreview } from 'hr-base-components-vue3/preview'

function openAttachment(row: { attachUrl: string; attachName: string }) {
	createPreview({
		fileUrl: row.attachUrl,
		fileName: row.attachName
	})
}
// .png / .jpg / .svg → 图片预览
// .mp4 → 视频播放器
// .pdf → PDF 整篇预览
// .docx / .xlsx → Word / Excel 预览（需对应依赖）
// 其它 → 提示「该文件暂不支持在线预览，是否下载后查看此文件?」
```

### 2. PDF 分页预览

`limit` 仅对 PDF 生效：为 `true` 时走 `pdf-vue3` 分页组件（带页码器、翻页与跳页），否则走 `@js-preview/pdf` 整篇滚动预览；两者都带「保存」按钮：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-switch
				v-model="pdfLimit"
				active-text="limit: true"
				inactive-text="limit: false"
			/>
			<el-button @click="resolvePdfMode">解析 PDF 预览方式</el-button>
		</div>
		<div class="demo-tip">{{ pdfModeTip }}</div>
	</div>
</ClientOnly>

```ts
// 分页翻看（依赖 pdf-vue3）
createPreview({ fileUrl, fileName: '考勤月报.pdf', limit: true })

// 整篇连续滚动（依赖 @js-preview/pdf）
createPreview({ fileUrl, fileName: '考勤月报.pdf' })
```

### 3. iframe 内嵌与 window 新窗口

`type` 优先于扩展名判定：不需要解析文件，直接把地址交给浏览器：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-button @click="openIframePreview">iframe 内嵌预览（data: 示例页）</el-button>
			<el-button @click="openWindowPreview">window 新窗口打开（示例地址）</el-button>
		</div>
		<div class="demo-tip">{{ frameTip }}</div>
		<IframePreview
			v-if="iframeTarget"
			:url="iframeTarget.attachUrl"
			:name="iframeTarget.attachName"
			@closed="iframeTarget = null"
		/>
	</div>
</ClientOnly>

```ts
// iframe 内嵌：适合第三方提供的预览页 / 可直接打开的地址（相对地址可用）
createPreview({ fileUrl: '/api/file/preview/123', fileName: '预览', type: 'iframe' })

// 新窗口打开：以 noopener,noreferrer 打开，新窗口无法通过 window.opener 反向操作当前页
createPreview({ fileUrl: 'https://example.com/files/report.pdf', type: 'window' })
```

> `type: 'window'` 与「不支持类型」的下载兜底打开的都是**原始 `fileUrl`**（不做文件名解析）。

## Props

本入口是函数而非 Vue 组件，没有组件 Props / 事件 / 插槽。`createPreview` 的入参如下（`PreviewOptions`）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| fileUrl | `string` | 是 | 文件地址；支持 http(s)、blob、data 协议，页面内相对地址可用（见「协议与地址」） |
| fileName | `string` | 否 | 文件名；缺省取 URL 最后一段，用于类型判定、保存文件名与无障碍描述 |
| type | `'iframe' \| 'window'` | 否 | `iframe` 按内嵌页预览；`window` 直接新窗口打开；不传则按扩展名分发 |
| limit | `boolean` | 否 | 仅 PDF 生效：`true` 走分页预览（`pdf-vue3`），默认整篇预览 |

## Events

无。预览弹窗内部有 `closed` 事件链路（外壳 → 预览组件 → 入口卸载容器），但不对外暴露。

## Slots

无。预览弹窗底部按钮为内置（关闭；PDF / Word / Excel / 视频额外提供保存），不接受插槽。

## 暴露方法

| 导出 | 来源 | 说明 |
| --- | --- | --- |
| `createPreview(options: PreviewOptions): void` | `hr-base-components-vue3/preview` | 打开预览；无返回值，再次发起预览会先卸载上一个实例 |
| `PreviewOptions`（类型） | 同上 | 参数类型，宿主可 `import type` |

## 行为与状态

**类型分发**（`type` 未指定时按解析后文件名的扩展名判断，大小写不敏感）：

| 扩展名 | 预览组件 | 依赖 | 说明 |
| --- | --- | --- | --- |
| jpg / jpeg / png / gif / svg / webp / jfif / bmp / dpg | `image.vue` | — | `img` 居中展示，`alt` 取文件名 |
| mp4 | `video.vue` | `xgplayer` | 内置播放器，支持保存 |
| pdf | `pdf.vue` | `@js-preview/pdf` | 整篇滚动，支持保存 |
| pdf + `limit: true` | `pdf-page.vue` | `pdf-vue3` | 分页翻看，底部页码器 |
| docx | `word.vue` | `@js-preview/docx` | 支持保存 |
| xlsx | `excel.vue` | `@js-preview/excel` | 支持保存 |
| 其它（含 `xls`、`csv`、无扩展名） | — | — | 确认后新窗口打开下载 |

**协议与地址**（`isSafeResourceUrl`，白名单 `http:` / `https:` / `blob:` / `data:`）：

- 相对地址（如 `/api/file/1.pdf`）按 `window.location.href` 解析，得到 http(s) 后正常预览；
- `javascript:`、`file:`、`ftp:` 等协议既不预览也不新窗口打开，直接提示「文件地址不支持预览，仅支持 http(s)、blob、data 协议」；
- `fileUrl` 缺失时提示「请传入路径」；
- 无法被 `URL` 解析的地址一律拒绝；
- 新窗口（`type: 'window'`、下载兜底）统一使用 `noopener,noreferrer`。

**文件名解析**（`resolveFileName`，判型与保存共用同一字符串）：

1. 优先 `fileName`（去除首尾空格与结尾的点，避免 `report..pdf`）；
2. 缺省取 `fileUrl` 路径最后一段（先剔除 `?` / `#` 之后的内容）；
3. 该字符串没有扩展名时，回退 `fileUrl` 的扩展名补齐（`fileName: '考勤报表'` + `.pdf` 地址 → `考勤报表.pdf`），避免按空扩展名误判成「不支持预览」；
4. 两者都没有扩展名 → 走「不支持预览」分支（弹确认框）。

**iframe sandbox 同源策略**（`iframe.vue`）：

- 基础能力：`allow-scripts allow-forms allow-popups allow-downloads`；
- **跨域地址**额外追加 `allow-same-origin`，保留被嵌页自身的登录态与存储，否则第三方预览页常常白屏；
- **同源地址**不追加 `allow-same-origin`：`allow-scripts` + `allow-same-origin` 会让被嵌页获得宿主同源权限（可访问父页面 DOM / 存储），因此同源时主动收紧；
- `iframe` 的 `title` 取文件名（缺省「文件预览」），便于无障碍识别。

**弹窗外壳**（所有类型共用 `PreviewShell`）：`el-dialog`、标题固定「预览」、`append-to-body`、`destroy-on-close`、宽度 `90%`；内容区固定 `70vh` 且 `overflow: auto`；`url` 为空时展示 `BaseEmpty` 空态；底部默认只有「关闭」按钮（`footer` 插槽可传入 `close` 方法）；关闭时先清空内部地址再抛出 `closed`，避免图片 / iframe 在退场动画中继续加载。

**加载态与保存**：

| 类型 | 加载态 | 保存 |
| --- | --- | --- |
| PDF 整篇 | 初始化即遮罩「文件解析中」，由 `onRendered` 复位、`onError` 复位并提示 | `previewer.save(fileName)` |
| PDF 分页 | 遮罩直到 `onPdfInit`（回填总页数）或 `onComplete` 兜底 | 无保存（仅页码器） |
| Word / Excel | `preview()` 的 Promise settle 后复位（成功与失败都复位） | `previewer.save(fileName)` |
| 视频 | 无遮罩 | XHR 拉 Blob 后 `downloadFile(blob, fileName)` |
| 图片 / iframe | 无遮罩 | 无保存 |

**卸载与清理**：

- 预览组件按需 `import()` 动态加载，首次打开某类型才加载对应依赖；
- 重复调用会先 `render(null)` 卸载旧实例并移除挂载容器，再挂载新实例（`previewSeq` 序号保证加载中的旧任务不会挂载）；
- 弹窗 `closed` 后入口在 `nextTick` 中校验容器身份再卸载，避免旧实例关闭误销毁新预览；
- PDF / Word / Excel 在 `@closed` 与 `onBeforeUnmount` 两处都释放预览器（入口直接卸载时 `@closed` 不会触发）；
- 视频在卸载时销毁播放器并中断保存用的 XHR，关闭后不会继续后台下载。

**失败处理**：

| 场景 | 表现 |
| --- | --- |
| 依赖未安装 | 动态加载失败，`console.error` + 提示「预览组件加载失败，请确认已安装对应的预览依赖」；不挂载残缺弹窗 |
| PDF 整篇解析失败 | `@js-preview/pdf` 的解析失败只通过 `onError` 回调抛出，复位遮罩并提示「PDF 文件解析失败」 |
| PDF 分页加载失败 | 监听 `on-error`：复位遮罩、隐藏页码器并提示「PDF 文件解析失败」 |
| Word / Excel 解析失败 | `preview()` rejection 统一捕获：提示「Word / Excel 文件解析失败」并复位遮罩 |
| 视频保存下载失败 | XHR 的 `error` / `abort` / `timeout` 全部 reject 并提示，不会无限等待 |
| SSR | `typeof window === 'undefined'` 时直接返回，无任何提示 |

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么文档站没有在线演示？ | 依赖 `@js-preview/*`、`pdf-vue3`、`xgplayer` 等可选 peer，文档站不内置，按本节接入说明在业务项目中使用 |
| 必须安装全部依赖吗？ | 不必，用到哪种类型装哪种；未安装时只有该类型提示加载失败 |
| 图片预览要额外依赖吗？ | 不需要，图片与 iframe 预览无第三方依赖 |
| 传 `fileName` 不带扩展名会怎样？ | 自动回退 `fileUrl` 的扩展名补齐，正常预览并按补全后的名字保存 |
| 相对地址能预览吗？ | 能，按当前页面地址解析为 http(s) 后通过协议校验 |
| `blob:` / `data:` 地址支持吗？ | 支持；`javascript:`、`file:` 等被白名单拒绝 |
| `limit` 对 Word / Excel 生效吗？ | 不生效，仅 PDF 使用 |
| 同时打开多个附件会叠加弹窗吗？ | 不会，需要弹窗的预览同一时刻只保留一个，再次发起会先卸载前一个 |
| 关闭弹窗后解析器还在占用内存吗？ | 不会，关闭与卸载两条路径都会 `destroy()` 预览器（视频还会中断下载） |
| 跨域 iframe 预览页能带登录态吗？ | 能，跨域地址保留了 `allow-same-origin`，被嵌页可使用自身 Cookie / 存储；同源地址为安全起见移除了该能力 |
| 支持 `xls` / `csv` 吗？ | 暂不支持（只识别 `xlsx`），会提示下载后查看 |
| Windows 上 `file:` 协议的本地文件能预览吗？ | 不能，协议白名单不含 `file:` |

## 相关组件

- [BaseDialog](./BaseDialog.md)：需要自定义预览弹窗（标题、底部按钮、内容滚动）时的基础弹窗；
- [useDialog](../hooks/useDialog.md)：命令式弹窗方案，适合把「预览 + 操作」封装为一个内容组件；
- [BaseEmpty](./BaseEmpty.md)：预览地址为空时 `PreviewShell` 展示的空态；
- [BaseTable](./BaseTable.md)：附件列表中用列插槽放「查看附件」按钮。

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessageBox } from 'element-plus'
// 文档站未安装 PDF / Office / 视频重依赖，这里直接复用无依赖的图片 / iframe 预览外壳做安全占位
import ImagePreview from '../../src/components/BasePreview/components/image.vue'
import IframePreview from '../../src/components/BasePreview/components/iframe.vue'
import { getFileExtension, isImage, resolveFileName } from '../../src/components/BasePreview/utils'

interface DemoAttachFile {
	attachUrl: string
	attachName: string
}

/** 图片地址用 data: 内联，避免依赖外部资源 */
const demoImageUrl =
	'data:image/svg+xml;charset=utf-8,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#ecf5ff"/><text x="320" y="180" font-family="sans-serif" font-size="24" text-anchor="middle" fill="#409eff">图片预览演示（考勤统计.png）</text></svg>'
	)

/** iframe 示例页同样内联，不依赖外部服务 */
const demoIframeUrl =
	'data:text/html;charset=utf-8,' +
	encodeURIComponent(
		'<html><body style="font-family: sans-serif; padding: 24px"><h2>iframe 内嵌预览</h2><p>该页面由 data: 地址提供，未依赖任何外部服务；关闭弹窗即可结束预览。</p></body></html>'
	)

/** 按扩展名自动分发演示：图片真实打开，其余类型只演示分发结果 */
const demoAttachFiles: DemoAttachFile[] = [
	{ attachUrl: demoImageUrl, attachName: '考勤统计.png' },
	{ attachUrl: 'https://example.com/files/attendance-report.pdf', attachName: '考勤月报.pdf' },
	{ attachUrl: 'https://example.com/files/readme.txt', attachName: '说明文档.txt' }
]
const attachTip = ref('（点击按钮查看按扩展名分发的结果）')
const imagePreviewTarget = ref<DemoAttachFile | null>(null)

function previewAttachment(file: DemoAttachFile): void {
	const resolvedName = resolveFileName(file.attachName, file.attachUrl)
	const extension = getFileExtension(resolvedName)
	const prefix = `文件名：${resolvedName || '（无法解析）'}；`
	if (isImage(extension)) {
		imagePreviewTarget.value = { attachUrl: file.attachUrl, attachName: resolvedName }
		attachTip.value = `${prefix}扩展名 ${extension} → 图片预览（本页已真实打开预览弹窗）`
		return
	}
	if (extension === 'pdf') {
		attachTip.value = `${prefix}扩展名 pdf → PDF 整篇预览（需 @js-preview/pdf，文档站未安装，仅演示分发结果）`
		return
	}
	attachTip.value = `${prefix}扩展名 ${extension || '无'} → 不支持的扩展名，弹确认框引导下载`
	ElMessageBox.confirm('该文件暂不支持在线预览，是否下载后查看此文件?', '提示', { type: 'warning' })
		.then(() => {
			attachTip.value = `${prefix}已确认下载（示例不实际打开新窗口）`
		})
		.catch(() => {
			attachTip.value = `${prefix}已取消下载`
		})
}

/** PDF limit 分发演示 */
const pdfLimit = ref(true)
const pdfModeTip = ref('切换 limit 后点击「解析 PDF 预览方式」查看分发结果')

function resolvePdfMode(): void {
	pdfModeTip.value = pdfLimit.value
		? 'limit: true → pdf-page.vue（pdf-vue3 分页预览，带页码器；文档站未安装依赖，仅演示分发结果）'
		: 'limit: false → pdf.vue（@js-preview/pdf 整篇滚动预览；文档站未安装依赖，仅演示分发结果）'
}

/** iframe / window 演示 */
const iframeTarget = ref<DemoAttachFile | null>(null)
const frameTip = ref('（点击按钮体验 iframe 内嵌 / 新窗口）')

function openIframePreview(): void {
	iframeTarget.value = { attachUrl: demoIframeUrl, attachName: '内嵌示例页' }
	frameTip.value = 'type: iframe → iframe.vue：弹窗内嵌 data: 示例页（同源地址会收紧 sandbox，跨域地址保留 allow-same-origin）'
}

function openWindowPreview(): void {
	window.open('https://example.com', '_blank', 'noopener,noreferrer')
	frameTip.value = "type: window → window.open(fileUrl, '_blank', 'noopener,noreferrer')，已在浏览器新窗口打开示例地址"
}
</script>
