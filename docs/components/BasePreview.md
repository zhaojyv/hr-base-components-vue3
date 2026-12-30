# BasePreview 文件预览

文件预览：支持组件式内嵌预览与命令式弹窗预览。组件式通过 `<BasePreview ref="previewRef" />` 配合 `ref.open(options)` / `ref.close()` 使用，预览内容直接渲染在组件所在的 DOM 位置；命令式 `createPreview(options)` 使用 `BaseDialog` 包裹内嵌预览弹出弹窗。两者共用同一套校验与类型分发，支持图片、PDF（整篇 / 分页）、Word（docx）、Excel（xlsx / xls）、视频（mp4）与 iframe 内嵌；暂不支持的类型引导下载查看。预览渲染类库为可选 peer 且动态加载，Excel 数字格式转写库 `ssf` 与 xls 样式还原库 `@e965/xlsx`（`exceljs` 仅类型引用）均已随组件库打包进 Excel 预览动态 chunk，均不进入主入口静态依赖图。

## 在线预览

> BasePreview 依赖 PDF / Word / Excel / 视频预览库（可选 peer 依赖），文档站不内置这些重依赖；基础接入以说明为主，进阶用法中的图片 / iframe 提供内嵌演示，PDF / Office / 视频仅演示分发结果。

**接入准备**：先按需要的文件类型安装对应依赖（不用的类型不必安装）：

```bash
# 图片、iframe 预览无需额外依赖；按需安装以下任意组合
pnpm add @js-preview/pdf @js-preview/docx @js-preview/excel pdf-vue3 xgplayer
```

> Excel 预览的数字格式转写库 `ssf`、xls 样式还原库 `@e965/xlsx`（`exceljs` 仅类型引用）均已打包进 Excel 预览动态 chunk，宿主无需单独安装；xls 格式先按内置选项转换，再补写填充 / 列宽 / 行高与格式化文本。

**入口**：主入口与独立子路径都导出 `BasePreview`、`createPreview` 及类型（预览重依赖保持动态加载，不会进入主入口静态依赖图）：

```ts
// 主入口
import { BasePreview, createPreview } from 'hr-base-components-vue3'
import type { BasePreviewInstance, PreviewOptions } from 'hr-base-components-vue3'

// 独立子路径（导出内容与主入口一致）
import { BasePreview, createPreview } from 'hr-base-components-vue3/preview'
```

> 未安装某类型依赖时，打开该类型会提示「预览组件加载失败」，其它类型不受影响。

## 适用场景

- 页面中固定区域需要直接嵌入附件预览（组件式，由父容器控制大小）；
- 列表 / 详情中的「附件」「证明材料」「导出结果」点击后弹窗在线预览（命令式 `createPreview`，底层使用 [BaseDialog](./BaseDialog.md)）；
- 附件既有图片、PDF，也有 Word / Excel / 视频，希望用一处调用按扩展名自动分发；
- PDF 需要按页翻看（`limit: true`，底部带页码器）；
- 第三方系统提供的在线预览页（如 OA 文档预览服务）需要 iframe 内嵌或新窗口打开。

## 基础用法

### 命令式（BaseDialog 弹窗）

在脚本中直接调用 `createPreview(options)`，无需在模板中放置组件；内部用 `BaseDialog`（标题「预览」、宽度 90%、底部「关闭」）包裹内嵌 `BasePreview`：

```vue
<script setup lang="ts">
import { createPreview } from 'hr-base-components-vue3'

const file = { fileUrl: 'https://example.com/files/report.pdf', fileName: '考勤报表.pdf' }
</script>

<template>
	<el-button type="primary" link @click="createPreview(file)"> 查看附件 </el-button>
</template>
```

在线预览（图片地址使用内联 `data:`，不依赖外部资源）：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-button
				type="primary"
				@click="openCommandPreview"
			>
				命令式打开图片预览
			</el-button>
		</div>
		<div class="demo-tip">{{ commandPreviewTip }}</div>
	</div>
</ClientOnly>

### 组件式（ref 内嵌 DOM）

模板中放置一个 `BasePreview` 实例，`ref.open(options)` 后预览内容直接渲染在该组件所在的 DOM 位置（不创建弹窗）；`ref.close()` 清空预览内容并触发 `closed`。组件撑满父容器宽高，宿主需要给容器提供高度：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { BasePreview } from 'hr-base-components-vue3'
import type { BasePreviewInstance } from 'hr-base-components-vue3'

const previewRef = ref<BasePreviewInstance | null>(null)

function openPreview(): void {
	previewRef.value?.open({
		fileUrl: 'https://example.com/files/report.pdf',
		fileName: '考勤报表.pdf'
	})
}

function closePreview(): void {
	previewRef.value?.close()
}

function handleClosed(): void {
	// 预览内容被 close() 清理后触发
}
</script>

<template>
	<el-button type="primary" @click="openPreview">查看附件</el-button>
	<el-button @click="closePreview">清除预览</el-button>
	<!-- 宿主容器决定预览尺寸，BasePreview 撑满父容器 -->
	<div style="height: 360px">
		<BasePreview ref="previewRef" @closed="handleClosed" />
	</div>
</template>
```

在线预览（图片地址使用内联 `data:`，不依赖外部资源）：

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<el-button
				type="primary"
				@click="openComponentPreview"
			>
				组件形式打开图片预览
			</el-button>
			<el-button
				:disabled="!componentPreviewOpened"
				@click="closeComponentPreview"
			>
				ref.close() 清除预览
			</el-button>
		</div>
		<div class="previewInlineStage">
			<BasePreview
				ref="componentPreviewRef"
				@closed="handleComponentClosed"
			/>
		</div>
		<div class="demo-tip">{{ componentPreviewTip }}</div>
	</div>
</ClientOnly>

如果需要弹窗展示，除了直接使用 `createPreview`，也可以自行用 [BaseDialog](./BaseDialog.md) 包裹内嵌 `BasePreview`（记得给 `BasePreview` 或其容器设置高度）：

```vue
<BaseDialog v-model="visible" title="预览" width="90%">
	<BasePreview ref="previewRef" style="height: 50vh" />
</BaseDialog>
```

`fileName` 可省略：组件会取 `fileUrl` 路径最后一段（自动剔除 `?` / `#` 后的查询串与哈希）作为文件名；文件名缺扩展名时回退 `fileUrl` 的扩展名补齐。

## 进阶用法

以下示例以命令式展示，`PreviewOptions` 在组件式 `ref.open(options)` 中完全一致。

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
	</div>
</ClientOnly>

> 文档站未内置 PDF / Office / 视频重依赖：本页只用无依赖的图片与 iframe 预览做真实交互，其余类型仅演示按扩展名的分发结果。

```ts
import { createPreview } from 'hr-base-components-vue3'

function openAttachment(row: { attachUrl: string; attachName: string }) {
	createPreview({
		fileUrl: row.attachUrl,
		fileName: row.attachName
	})
}
// .png / .jpg / .svg → 图片预览
// .mp4 → 视频播放器
// .pdf → PDF 整篇预览
// .docx / .xlsx / .xls → Word / Excel 预览（需对应依赖）
// 其它 → 提示「该文件暂不支持在线预览，是否下载后查看此文件?」
```

### 2. PDF 分页预览

`limit` 仅对 PDF 生效：为 `true` 时走 `pdf-vue3` 分页组件（带页码器、翻页与跳页），否则走 `@js-preview/pdf` 整篇滚动预览：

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

`BasePreview` 组件支持以下尺寸 props（均为可选，默认 `100%`，沿用撑满父容器的约定）：

| 参数            | 类型      | 默认值       | 说明                                                    |
| --------------- | --------- | ------------ | ------------------------------------------------------- |
| width           | `string`  | `'100%'`     | 预览容器宽度（任意 CSS 宽度值）                         |
| height          | `string`  | `'100%'`     | 预览容器高度（任意 CSS 高度值）；宿主需保证父容器有高度 |
| fullscreen      | `boolean` | `true`       | 是否显示右上角全屏查看按钮                              |
| fullscreenTitle | `string`  | `'文件预览'` | 全屏弹窗标题                                            |

调用时通过 `ref.open(options)` 传入预览参数；命令式 `createPreview(options)` 入参相同。`PreviewOptions` 如下：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| fileUrl | `string` | 是 | 文件地址；支持 http(s)、blob、data 协议，页面内相对地址可用（见「协议与地址」） |
| fileName | `string` | 否 | 文件名；缺省取 URL 最后一段，用于类型判定与无障碍描述 |
| type | `'iframe' \| 'window'` | 否 | `iframe` 按内嵌页预览；`window` 直接新窗口打开；不传则按扩展名分发 |
| limit | `boolean` | 否 | 仅 PDF 生效：`true` 走分页预览（`pdf-vue3`），默认整篇预览 |

## Events

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| closed | — | 组件式：调用 `ref.close()` 清空已展示的预览后触发；命令式不对外暴露（弹窗关闭由内部 `BaseDialog` 的 `closed` 触发容器卸载） |

## Slots

无。预览内容不接受插槽；PDF 分页预览底部内置页码器。

## 暴露方法与导出

**组件暴露方法**（通过 `ref` 调用）：

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| open | `(options: PreviewOptions) => Promise<boolean>` | 在组件所在 DOM 渲染对应预览或新窗口已打开返回 `true`，校验失败、加载失败或暂不支持的类型返回 `false` |
| close | `() => void` | 清空当前预览并释放子组件资源（解析器 / 播放器销毁）；加载中则取消加载；已有预览时触发 `closed` |

**模块导出**（主入口 `hr-base-components-vue3` 与 `hr-base-components-vue3/preview` 一致）：

| 导出 | 说明 |
| --- | --- |
| `BasePreview`（组件） | 内嵌文件预览组件，ref 调用 `open` / `close`，内容渲染在当前 DOM 位置 |
| `createPreview(options: PreviewOptions): void` | 命令式弹窗预览（`BaseDialog` + 内嵌 `BasePreview`）；无返回值，再次发起预览会先卸载上一个实例 |
| `PreviewOptions`（类型） | 预览参数类型，宿主可 `import type` |
| `BasePreviewInstance`（类型） | 组件暴露方法类型（`ref<BasePreviewInstance \| null>(null)`） |

## 行为与状态

**类型分发**（`type` 未指定时按解析后文件名的扩展名判断，大小写不敏感）：

| 扩展名 | 预览组件 | 依赖 | 说明 |
| --- | --- | --- | --- |
| jpg / jpeg / png / gif / svg / webp / jfif / bmp / dpg | `image.vue` | — | `img` 居中展示，`alt` 取文件名 |
| mp4 | `video.vue` | `xgplayer` | 内置播放器 |
| pdf | `pdf.vue` | `@js-preview/pdf` | 整篇滚动 |
| pdf + `limit: true` | `pdf-page.vue` | `pdf-vue3` | 分页翻看，底部页码器 |
| docx | `word.vue` | `@js-preview/docx` | Word 文档预览 |
| xlsx | `excel.vue` | `@js-preview/excel` | Excel 表格预览（`beforeTransformData` 原地按 numFmt 转写显示文本后渲染） |
| xls | `excel.vue` | `@js-preview/excel` | Excel 表格预览（走内置 xls 转换选项，并补写 BIFF8 填充 / 列宽 / 行高与格式化文本） |
| 其它（含 `csv`、无扩展名） | — | — | 确认后新窗口打开下载 |

**协议与地址**（`isSafeResourceUrl`，白名单 `http:` / `https:` / `blob:` / `data:`）：

- 相对地址（如 `/api/file/1.pdf`）按 `window.location.href` 解析，得到 http(s) 后正常预览；
- `javascript:`、`file:`、`ftp:` 等协议既不预览也不新窗口打开，直接提示「文件地址不支持预览，仅支持 http(s)、blob、data 协议」；
- `fileUrl` 缺失时提示「请传入路径」；
- 无法被 `URL` 解析的地址一律拒绝；
- 新窗口（`type: 'window'`、下载兜底）统一使用 `noopener,noreferrer`。

**文件名解析**（`resolveFileName`，判型与展示共用同一字符串）：

1. 优先 `fileName`（去除首尾空格与结尾的点，避免 `report..pdf`）；
2. 缺省取 `fileUrl` 路径最后一段（先剔除 `?` / `#` 之后的内容）；
3. 该字符串没有扩展名时，回退 `fileUrl` 的扩展名补齐（`fileName: '考勤报表'` + `.pdf` 地址 → `考勤报表.pdf`），避免按空扩展名误判成「不支持预览」；
4. 两者都没有扩展名 → 走「不支持预览」分支（弹确认框）。

**iframe sandbox 同源策略**（`iframe.vue`）：

- 基础能力：`allow-scripts allow-forms allow-popups allow-downloads`；
- **跨域地址**额外追加 `allow-same-origin`，保留被嵌页自身的登录态与存储，否则第三方预览页常常白屏；
- **同源地址**不追加 `allow-same-origin`：`allow-scripts` + `allow-same-origin` 会让被嵌页获得宿主同源权限（可访问父页面 DOM / 存储），因此同源时主动收紧；
- `iframe` 的 `title` 取文件名（缺省「文件预览」），便于无障碍识别。

**内嵌外壳**（所有类型共用 `PreviewShell`）：不包含弹窗；根容器 `width: 100%; height: 100%` 纵向 flex 布局，内容区占满剩余高度并可滚动，`url` 为空时展示 `BaseEmpty` 空态；`PreviewShell` 本身不内置操作按钮（弹窗关闭由外部 `BaseDialog` 负责，内嵌清理由 `ref.close()` 负责）；PDF 分页的页码器通过底部附加栏展示。

**全屏查看与缩放**：`fullscreen` 默认 `true`，预览内容加载完成后右上角显示全屏按钮；全屏弹窗复用已加载的预览组件模块，支持 50%–300% 按钮缩放、重置、关闭及 Ctrl/Cmd + 滚轮以光标为锚点缩放；关闭弹窗后销毁全屏预览实例并复位缩放比例。

**命令式弹窗**（`PreviewDialog`）：使用 `BaseDialog`（标题「预览」、宽度 `90%`、底部仅「关闭」按钮）包裹内嵌 `BasePreview`；`BaseDialog` 默认距顶部 `15vh`、整体最大高度 `70vh`，内容区高度 `calc(70vh - 132px)` 与内嵌预览对齐；弹窗关闭动画结束后卸载挂载容器。

**加载态**：

| 类型                 | 加载态                                                                             |
| -------------------- | ---------------------------------------------------------------------------------- |
| PDF 整篇             | 初始化即遮罩「文件解析中」，由 `onRendered` 复位、`onError` 复位并提示             |
| PDF 分页             | 遮罩直到 `onPdfInit`（回填总页数）或 `onComplete` 兜底                             |
| Word                 | `preview()` 的 Promise settle 后复位（成功与失败都复位）                           |
| Excel                | 遮罩直到解析与 `preview()` settle 完成（xls 另需先拉取样式数据），成功或失败都复位 |
| 视频 / 图片 / iframe | 无遮罩                                                                             |

**卸载与清理**：

- 预览组件按需 `import()` 动态加载，首次打开某类型才加载对应依赖；
- 组件式：`open()` 动态加载并渲染对应预览组件到当前 DOM，重复调用会先卸载当前预览再加载新组件；`close()` 清空内容并卸载子组件，已有预览时触发 `closed`；加载中调用 `close()` 或宿主卸载时按序号丢弃旧加载任务；宿主组件卸载时自动清理当前预览；
- 命令式：挂载 `PreviewDialog` 到独立容器；重复调用会先卸载旧实例并移除挂载容器，再挂载新实例（`previewSeq` 序号保证加载中的旧任务不会挂载）；`BaseDialog` 关闭动画结束触发 `closed` 后入口在 `nextTick` 中校验容器身份再卸载，避免旧实例关闭误销毁新预览；
- PDF / Word / Excel 在 `onBeforeUnmount` 中释放预览器；Excel 同时按序号忽略进行中任务的回调；预览关闭 / 卸载时清理 xls 样式解析缓存；
- 视频在卸载时销毁播放器，关闭后不会继续播放。

**失败处理**：

| 场景 | 表现 |
| --- | --- |
| 依赖未安装 | 动态加载失败，`console.error` + 提示「预览组件加载失败，请确认已安装对应的预览依赖」；不挂载残缺预览 |
| PDF 整篇解析失败 | `@js-preview/pdf` 的解析失败只通过 `onError` 回调抛出，复位遮罩并提示「PDF 文件解析失败」 |
| PDF 分页加载失败 | 监听 `on-error`：复位遮罩、隐藏页码器并提示「PDF 文件解析失败」 |
| Word 解析失败 | `preview()` rejection 统一捕获：提示「Word 文件解析失败」并复位遮罩 |
| Excel 解析失败 | `preview()` rejection 统一捕获：提示「Excel 文件解析失败」并复位遮罩（组件卸载或重新初始化后的旧任务静默丢弃） |
| xls 样式解析 / 增强失败 | 仅降级为无样式预览，不阻塞主流程 |
| SSR | `typeof window === 'undefined'` 时直接返回，无任何提示 |

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 组件式和命令式怎么选？ | 组件式通过 `<BasePreview ref>` 把预览内容直接嵌入当前 DOM，随宿主卸载自动清理，适合页面内固定区域预览或需要 `closed` 事件、主动 `close()` 的场景；命令式 `createPreview` 用 `BaseDialog` 弹窗展示，适合列表点击等脚本调用 |
| 组件式预览不显示 / 没有高度？ | `BasePreview` 默认 `width/height: 100%` 撑满父容器，请在父容器设置高度，如 `<div style="height: 360px"><BasePreview ref="previewRef" /></div>`，或直接传 `height="500px"`；命令式弹窗由内部自动设置内容区高度 |
| 组件式怎么关闭？ | 调用 `ref.close()` 清空预览内容并触发 `closed`；组件式没有弹窗关闭按钮；需要弹窗时用 `createPreview` 或用 `BaseDialog` 包裹 |
| 弹窗预览如何自定义标题 / 底部按钮？ | 自行使用 [BaseDialog](./BaseDialog.md) 包裹 `<BasePreview ref>`，并通过 `ref.open(options)` 加载内容 |
| 组件式能同时打开多个预览吗？ | 同一 `BasePreview` 实例同一时刻只保留一个预览，重复 `open()` 会先卸载前一个；需要并行预览可放置多个实例 |
| 为什么 PDF / Office / 视频没有在线演示？ | 依赖 `@js-preview/*`、`pdf-vue3`、`xgplayer` 等可选 peer，文档站不内置，按本节接入说明在业务项目中使用；图片与 iframe 提供在线预览 |
| 必须安装全部依赖吗？ | 不必，用到哪种类型装哪种；未安装时只有该类型提示加载失败 |
| 图片预览要额外依赖吗？ | 不需要，图片与 iframe 预览无第三方依赖 |
| 传 `fileName` 不带扩展名会怎样？ | 自动回退 `fileUrl` 的扩展名补齐，正常预览 |
| 相对地址能预览吗？ | 能，按当前页面地址解析为 http(s) 后通过协议校验 |
| `blob:` / `data:` 地址支持吗？ | 支持；`javascript:`、`file:` 等被白名单拒绝 |
| `limit` 对 Word / Excel 生效吗？ | 不生效，仅 PDF 使用 |
| 同时打开多个附件会叠加弹窗吗？ | 不会，命令式全局同一时刻只保留一个弹窗预览，组件式同一实例只保留一个；再次发起预览会先卸载前一个 |
| 关闭预览后解析器还在占用内存吗？ | 不会，关闭 / 清空 / 卸载都会卸载子组件并 `destroy()` 预览器（视频播放器同步销毁） |
| 跨域 iframe 预览页能带登录态吗？ | 能，跨域地址保留了 `allow-same-origin`，被嵌页可使用自身 Cookie / 存储；同源地址为安全起见移除了该能力 |
| 支持 `xls` / `csv` 吗？ | 支持 `xls`（走内置 xls 转换选项，再补写 BIFF8 填充 / 列宽 / 行高与数字格式文本）；不支持 `csv`，会提示下载后查看 |
| Windows 上 `file:` 协议的本地文件能预览吗？ | 不能，协议白名单不含 `file:` |

## 相关组件

- [BaseDialog](./BaseDialog.md)：弹窗容器（默认距顶部 15vh、整体最大高度 70vh），命令式预览与自定义预览弹窗均基于它；
- [useDialog](../hooks/useDialog.md)：命令式弹窗方案，适合把「预览 + 操作」封装为一个内容组件；
- [BaseEmpty](./BaseEmpty.md)：预览地址为空时 `PreviewShell` 展示的空态；
- [BaseTable](./BaseTable.md)：附件列表中用列插槽放「查看附件」按钮。

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { createPreview } from '../../src/components/BasePreview/command'
import type { BasePreviewInstance } from '../../src/components/BasePreview/types'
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

/** 命令式演示：直接调用 createPreview（图片地址内联 data:，不依赖外部资源） */
const commandPreviewTip = ref('（点击按钮体验 createPreview 命令式调用）')

function openCommandPreview(): void {
	createPreview({ fileUrl: demoImageUrl, fileName: '考勤统计.png' })
	commandPreviewTip.value = '已调用 createPreview 打开图片预览（BaseDialog 弹窗包裹内嵌 BasePreview）'
}

/** 组件形式演示：通过 ref.open / ref.close 内嵌渲染，不创建弹窗 */
const componentPreviewRef = ref<BasePreviewInstance | null>(null)
const componentPreviewOpened = ref(false)
const componentPreviewTip = ref('（点击按钮体验组件形式 ref.open 内嵌预览）')

async function openComponentPreview(): Promise<void> {
	const opened = await componentPreviewRef.value?.open({ fileUrl: demoImageUrl, fileName: '考勤统计.png' })
	componentPreviewOpened.value = !!opened
	componentPreviewTip.value = opened ? '已通过 ref.open() 内嵌渲染图片预览（未创建弹窗）' : '打开失败'
}

function closeComponentPreview(): void {
	componentPreviewRef.value?.close()
	componentPreviewTip.value = '已调用 ref.close()，预览内容已清除并触发 closed'
}

function handleComponentClosed(): void {
	componentPreviewOpened.value = false
}

/** 按扩展名自动分发演示：图片真实打开，其余类型只演示分发结果 */
const demoAttachFiles: DemoAttachFile[] = [
	{ attachUrl: demoImageUrl, attachName: '考勤统计.png' },
	{ attachUrl: 'https://example.com/files/attendance-report.pdf', attachName: '考勤月报.pdf' },
	{ attachUrl: 'https://example.com/files/readme.txt', attachName: '说明文档.txt' }
]
const attachTip = ref('（点击按钮查看按扩展名分发的结果）')

function previewAttachment(file: DemoAttachFile): void {
	const resolvedName = resolveFileName(file.attachName, file.attachUrl)
	const extension = getFileExtension(resolvedName)
	const prefix = `文件名：${resolvedName || '（无法解析）'}；`
	if (isImage(extension)) {
		createPreview({ fileUrl: file.attachUrl, fileName: resolvedName })
		attachTip.value = `${prefix}扩展名 ${extension} → 图片预览（已通过 createPreview 打开 BaseDialog 弹窗）`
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
const frameTip = ref('（点击按钮体验 iframe 内嵌 / 新窗口）')

function openIframePreview(): void {
	createPreview({ fileUrl: demoIframeUrl, fileName: '内嵌示例页', type: 'iframe' })
	frameTip.value = 'type: iframe → iframe.vue：BaseDialog 弹窗内嵌 data: 示例页（同源地址会收紧 sandbox，跨域地址保留 allow-same-origin）'
}

function openWindowPreview(): void {
	window.open('https://example.com', '_blank', 'noopener,noreferrer')
	frameTip.value = "type: window → window.open(fileUrl, '_blank', 'noopener,noreferrer')，已在浏览器新窗口打开示例地址"
}
</script>

<style scoped>
.previewInlineStage {
	height: 320px;
	margin-top: 12px;
	border: 1px solid var(--el-border-color);
	border-radius: 4px;
	overflow: hidden;
	background-color: var(--el-fill-color-lighter);
}
</style>
