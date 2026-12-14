# BaseIcon 图标

SVG 图标组件：基于宿主注入的 svg sprite，按 `#icon-{icon}` 引用符号；`icon` 为 http(s) 地址时改用 CSS mask 着色展示外链图标。组件不自带 sprite，宿主必须先注册图标符号。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseIcon
				icon="PDF"
				:size="28"
			/>
			<BaseIcon
				icon="WORD"
				:size="28"
			/>
			<BaseIcon
				icon="EXCEL"
				:size="28"
			/>
			<BaseIcon
				icon="PPT"
				:size="28"
			/>
			<BaseIcon
				icon="IMAGE"
				:size="28"
			/>
			<BaseIcon
				icon="ACC"
				:size="28"
			/>
		</div>
		<div
			class="demo-row"
			style="margin-top: 12px"
		>
			<BaseIcon
				icon="PDF"
				color="#f56c6c"
				:size="20"
			/>
			<BaseIcon
				icon="PDF"
				color="#409eff"
				:size="32"
			/>
			<BaseIcon
				icon="book"
				color="#67c23a"
				:size="20"
			/>
			<span>同一图标支持自定义颜色与尺寸</span>
		</div>
		<div class="demo-tip">以上为库内置图标（src/assets/svg），通过宿主注入的 sprite 渲染；http(s) 外链图标改用 mask 着色。</div>
	</div>
</ClientOnly>

## 适用场景

- 文件类型图标（PDF / WORD / EXCEL 等）与通用图标；完整清单见下方「图标总览」；
- 操作按钮、列表项前的小图标，需要跟随文字颜色与字号；
- 图标来自宿主自己的 svg sprite（与 Element Plus 图标包并存）；
- 临时使用一张 http(s) 外链 svg 并需要单色着色；
- 不适合：需要多色图标（外链分支会被 mask 成单色）、需要图标库内置交互（点击 / 旋转动画请放在外层元素上）。

## 基础用法

```vue
<template>
	<!-- sprite 中 id 为 icon-edit 的符号 -->
	<BaseIcon icon="edit" />
	<!-- 自定义颜色与尺寸（数字按 px） -->
	<BaseIcon icon="delete" color="#f56c6c" :size="20" />
	<!-- 带单位的尺寸字符串原样使用 -->
	<BaseIcon icon="edit" size="1.5em" />
	<!-- 外链图标（仅 http(s)） -->
	<BaseIcon icon="https://example.com/icon.svg" color="#409eff" />
</template>
```

`icon` 只写符号名，**不要**带 `#icon-` 前缀：组件内部会拼成 `#icon-<name>`。

## 进阶用法

### 1. 使用库内置图标

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseIcon icon="PDF" :size="28" />
			<BaseIcon icon="WORD" :size="28" />
			<BaseIcon icon="EXCEL" :size="28" />
			<BaseIcon icon="PPT" :size="28" />
			<BaseIcon icon="IMAGE" :size="28" />
			<BaseIcon icon="ZIP" :size="28" />
			<BaseIcon icon="book" :size="28" />
			<BaseIcon icon="car" :size="28" />
		</div>
		<div class="demo-row" style="margin-top: 12px">
			<el-select v-model="iconGalleryName" style="width: 140px">
				<el-option
					v-for="name in iconGalleryOptions"
					:key="name"
					:label="name"
					:value="name"
				/>
			</el-select>
			<el-slider v-model="iconGallerySize" :min="16" :max="48" style="width: 200px" />
			<BaseIcon :icon="iconGalleryName" :size="iconGallerySize" color="#409eff" />
			<span>当前：{{ iconGalleryName }} / {{ iconGallerySize }}px</span>
		</div>
		<div class="demo-tip">以上均为库内置图标（src/assets/svg），通过文档站的 sprite 渲染；选择图标、拖动滑杆即可实时切换。</div>
	</div>
</ClientOnly>

内置图标位于 `src/assets/svg`，需要在宿主入口引入一次（构建期由 `vite-plugin-svg-icons` 注入 sprite）：

```ts
// main.ts
import 'hr-base-components-vue3/svg-icons'
```

```vue
<template>
	<BaseIcon icon="PDF" :size="24" />
	<BaseIcon icon="WORD" :size="24" />
</template>
```

内置图标包括文件类型图标（`PDF`、`DOC`、`EXCEL`、`PPT`、`IMAGE`、`ZIP` 等）以及 `book`、`car`、`rounded` 等通用图标；完整清单见下方「图标总览」。`symbolId` 为 `icon-[name]`，sprite 注入到 `body` 末尾（`customDomId: __svg__icons__dom__`）。

### 2. 按文件扩展名映射图标

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div
				v-for="file in iconFileList"
				:key="file.id"
				class="demo-row"
				style="min-width: 150px"
			>
				<BaseIcon :icon="iconResolve(file.name)" :size="20" />
				<span>{{ file.name }}</span>
			</div>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="addIconFile('季度报告.pdf')">添加 .pdf</el-button>
			<el-button @click="addIconFile('人员名单.xlsx')">添加 .xlsx</el-button>
			<el-button @click="addIconFile('培训课件.pptx')">添加 .pptx</el-button>
			<el-button @click="addIconFile('现场照片.png')">添加 .png</el-button>
			<el-button @click="addIconFile('未知格式.abc')">添加未知后缀</el-button>
			<el-button @click="iconFileList = []">清空</el-button>
		</div>
		<div class="demo-tip">最近映射：{{ iconFileTip }}</div>
	</div>
</ClientOnly>

文件列表里通常需要「后缀 → 图标名」的映射，内置图标名与常见后缀对应，未命中时回落到 `OTHER`：

```vue
<script setup lang="ts">
/** 内置图标里的常见后缀，其余统一用 OTHER */
const ICON_MAP: Record<string, string> = {
	pdf: 'PDF',
	doc: 'DOC',
	docx: 'DOCX',
	xls: 'XLS',
	xlsx: 'XLSX',
	ppt: 'PPT',
	pptx: 'PPTX',
	png: 'PNG',
	jpg: 'JPG',
	jpeg: 'JPEG',
	zip: 'ZIP'
}

function resolveIcon(fileName: string): string {
	const ext = fileName.split('.').pop()?.toLowerCase() || ''
	return ICON_MAP[ext] || 'OTHER'
}
</script>

<template>
	<div v-for="file in fileList" :key="file.name" class="file-item">
		<BaseIcon :icon="resolveIcon(file.name)" :size="20" />
		<span>{{ file.name }}</span>
	</div>
</template>
```

### 3. 跟随字号缩放（`em` 尺寸）

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<span :style="{ fontSize: `${iconEmFontSize}px` }">
				<BaseIcon icon="book" size="1em" color="#67c23a" />
				{{ iconEmFontSize }}px 字号下的 1em 图标
			</span>
		</div>
		<div class="demo-row" style="margin-top: 12px">
			<span style="font-size: 20px">
				<BaseIcon icon="PDF" size="1em" />
				20px 字号
			</span>
			<span style="font-size: 12px">
				<BaseIcon icon="PDF" size="1em" />
				12px 字号
			</span>
			<el-slider v-model="iconEmFontSize" :min="12" :max="36" style="width: 220px" />
		</div>
		<div class="demo-tip">拖动滑杆改变父级字号，size="1em" 的图标随文字一起缩放；当前 {{ iconEmFontSize }}px。</div>
	</div>
</ClientOnly>

`size` 传带单位的字符串会原样使用，用 `em` 即可让图标跟随父级字号变化：

```vue
<template>
	<span style="font-size: 20px">
		<BaseIcon icon="PDF" size="1em" />
		20px 字号下的 1em 图标
	</span>
	<span style="font-size: 12px">
		<BaseIcon icon="PDF" size="1em" />
		12px 字号下的 1em 图标
	</span>
</template>
```

## 图标总览

库内置 `{{ iconNames.length }}` 个 SVG 图标（`src/assets/svg`），文档站已注册 sprite，可直接通过 `<BaseIcon :icon="名称" />` 使用；点击任意图标可复制用法。

<ClientOnly>
	<div class="demo-block">
		<div
			class="icon-gallery"
			style="display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px"
		>
			<div
				v-for="name in iconNames"
				:key="name"
				:title="`点击复制 ${name} 的用法`"
				class="icon-gallery-item"
				role="button"
				tabindex="0"
				style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 6px; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; cursor: pointer"
				@click="copyIconUsage(name)"
				@keydown.enter.prevent="copyIconUsage(name)"
				@keydown.space.prevent="copyIconUsage(name)"
			>
				<BaseIcon :icon="name" :size="24" />
				<span
					style="font-size: 12px; line-height: 1.2; color: var(--el-text-color-secondary); text-align: center; word-break: break-all"
				>
					{{ name }}
				</span>
			</div>
		</div>
		<div class="demo-tip">共 {{ iconNames.length }} 个图标</div>
	</div>
</ClientOnly>

## Props

| 属性名 | 类型               | 默认值    | 说明                                                                    |
| ------ | ------------------ | --------- | ----------------------------------------------------------------------- |
| icon   | `string`           | —（必填） | sprite 符号名（对应 `#icon-{icon}`）或 http(s) 外链地址                 |
| color  | `string`           | `''`      | 图标颜色：sprite 图标经 `currentColor` 生效，外链图标经 mask 背景色生效 |
| class  | `string`           | `''`      | 追加到 svg 的 class 名称（仅 sprite 分支生效）                          |
| size   | `string \| number` | `16`      | 图标尺寸：数字或纯数字字符串按 px，带单位字符串（如 `'1.5em'`）原样使用 |

## Events

无自定义事件。图标本身不可交互，点击 / 悬停请监听外层元素或包裹 `el-button`。

## Slots

无。图标内容来自 sprite 符号或外链地址，不接受插槽内容。

## 暴露方法

无。组件没有 `defineExpose`。

## 行为与状态

**渲染分支**：`/^https?:\/\//i.test(icon)` 为真走外链，否则走 sprite。

| 分支   | 渲染结果                                                                               |
| ------ | -------------------------------------------------------------------------------------- |
| sprite | `<svg class="svg-icon [class]"><use xlink:href="#icon-{icon}" /></svg>`                |
| 外链   | `<div class="svg-external-icon svg-icon" style="mask: url(icon) ...; width/height" />` |

**尺寸归一**（`size`）：

| 传入值             | 实际宽高                                               |
| ------------------ | ------------------------------------------------------ |
| `16`（number）     | `16px`                                                 |
| `'16'`（纯数字串） | `16px`                                                 |
| `'1.5em'`          | 原样 `1.5em`                                           |
| `''` / `null`      | 不写内联宽高，回落到 CSS `1.5em`（16px 字号下约 24px） |

**颜色语义**：

- sprite 分支：svg 上 `fill: currentColor` + 内联 `color`，`color` 为空时继承父级文字颜色；
- 外链分支：`background-color: currentColor` + `mask: url(...)`，`color` 决定图标颜色，原图的颜色会被完全忽略。

**基础样式**：`.svg-icon` 另有 `vertical-align: -0.15em`（与文字基线对齐）、`overflow: hidden`；外链分支 `mask-size: cover !important`、`display: inline-block`。

**宿主 sprite 要求**：组件不自带 sprite，必须由宿主注册，两种方式任选：

方式一（推荐）：引入库内置 sprite

```ts
// main.ts：构建期由 vite-plugin-svg-icons 注入，symbolId 为 icon-[name]
import 'hr-base-components-vue3/svg-icons'
```

方式二：使用宿主自己的 sprite

```ts
// vite.config.ts：保持 symbolId 为 'icon-[name]'，并在入口引入 register
createSvgIconsPlugin({
	iconDirs: [path.resolve(process.cwd(), 'src/assets/svg')],
	symbolId: 'icon-[name]'
})
```

```ts
// main.ts
import 'virtual:svg-icons-register'
```

也可以使用其他任意方式注入 `id="icon-{图标名}"` 的 `symbol`，只要 id 规则一致即可。

**状态**：组件没有加载、禁用、空态。sprite 未注册时图标不可见，但不会报错。

**生命周期**：无副作用，不注册监听与定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 图标不显示（页面空白）怎么办？ | 依次检查：① 宿主是否注入了 sprite（`hr-base-components-vue3/svg-icons` 或 `virtual:svg-icons-register`）；② `icon` 是否与 symbol id 一致（区分大小写，如 `PDF` 不是 `pdf`）；③ 是否误带了 `#icon-` 前缀 |
| `icon` 需要带 `#icon-` 前缀吗？ | 不需要。组件内部拼接 `#icon-{icon}`，手动带前缀会变成 `#icon-#icon-xxx`，必然不显示 |
| 为什么 `color` 对某些 sprite 图标无效？ | sprite 内部路径若写死了 `fill="#xxx"`，会覆盖 svg 上的 `currentColor`；图标需要不写 `fill` 或写 `fill="currentColor"` 才能被着色 |
| 为什么 `size` 传空字符串后图标变成 24px？ | 空值不写内联宽高，回落到 CSS 的 `1.5em`（按当前字号计算，16px 字号即 24px） |
| 外链图标为什么只有一种颜色？ | 外链分支用 CSS mask，只保留图形轮廓，原图颜色被丢弃；需要多色请直接用 `img` 或组件内置图标 |
| 传 `class` 为什么外链图标没有样式？ | `class` 只拼接在 sprite 分支的 `svg` 上，外链分支的 `div` 不会带上自定义 class |
| 能用在 `el-button` 的 `icon` 属性里吗？ | 不能，`el-button` 的 `icon` 需要 Element Plus 图标组件；把 `<BaseIcon />` 放进按钮默认插槽即可 |
| `mailto:` / `tel:` 地址为什么会失败？ | 只有 `http(s)` 被识别为外链，其他协议会按 sprite 名拼成 `#icon-mailto:...`，通常不可见；需要跳转链接请用 `a` 标签包一层 |
| 和宿主已有的 `vite-plugin-svg-icons` 共存要注意什么？ | 两者生成的 `customDomId` 不要重复（库内置为 `__svg__icons__dom__`），否则 sprite 节点会互相覆盖，导致图标缺失 |

## 相关组件

- [BaseTitle](./BaseTitle.md)：区块标题的 `icon` 插槽常放本组件；
- [BaseTip](./BaseTip.md)：提示条内「图标 + 文案」的横向组合；
- [BaseAction](./BaseAction.md)：操作栏里按钮前的图标。

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

/** 库内置 SVG 图标：扫描 src/assets/svg，新增图标自动同步到总览 */
const iconModules = import.meta.glob('../../src/assets/svg/*.svg')
const iconNames = Object.keys(iconModules)
	.map((path) => path.replace(/^.*\//, '').replace(/\.svg$/, ''))
	.sort((a, b) => a.localeCompare(b))

/** 复制图标用法：优先 Clipboard API，非安全上下文（如局域网 HTTP）回退 execCommand */
async function copyIconUsage(name: string): Promise<void> {
	const text = `<BaseIcon icon="${name}" />`
	try {
		if (navigator.clipboard && window.isSecureContext) {
			await navigator.clipboard.writeText(text)
		} else {
			const textarea = document.createElement('textarea')
			textarea.value = text
			textarea.style.position = 'fixed'
			textarea.style.opacity = '0'
			document.body.appendChild(textarea)
			textarea.select()
			document.execCommand('copy')
			document.body.removeChild(textarea)
		}
		ElMessage.success(`已复制：${text}`)
	} catch {
		ElMessage.error('复制失败，请手动复制')
	}
}

/** 使用库内置图标演示 */
const iconGalleryOptions = [
	'PDF',
	'WORD',
	'DOCX',
	'EXCEL',
	'XLSX',
	'PPT',
	'PPTX',
	'IMAGE',
	'ZIP',
	'book',
	'car',
	'rounded',
	'OTHER'
]
const iconGalleryName = ref('PDF')
const iconGallerySize = ref(28)

/** 按文件扩展名映射图标演示 */
const iconFileMap: Record<string, string> = {
	pdf: 'PDF',
	doc: 'DOC',
	docx: 'DOCX',
	xls: 'XLS',
	xlsx: 'XLSX',
	ppt: 'PPT',
	pptx: 'PPTX',
	png: 'PNG',
	jpg: 'JPG',
	jpeg: 'JPEG',
	zip: 'ZIP'
}

function iconResolve(fileName: string): string {
	const ext = fileName.split('.').pop()?.toLowerCase() || ''
	return iconFileMap[ext] || 'OTHER'
}

let iconFileSeq = 0
const iconFileList = ref<Array<{ id: number; name: string }>>([
	{ id: ++iconFileSeq, name: '考勤汇总.xlsx' },
	{ id: ++iconFileSeq, name: '操作手册.pdf' }
])
const iconFileTip = ref('（未变化）')

function addIconFile(name: string): void {
	iconFileList.value.unshift({ id: ++iconFileSeq, name })
	iconFileTip.value = `${name} → ${iconResolve(name)}`
}

/** 跟随字号缩放演示 */
const iconEmFontSize = ref(20)
</script>
