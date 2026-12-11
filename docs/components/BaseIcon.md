# BaseIcon 图标

SVG 图标组件：基于宿主注入的 svg sprite，按 `#icon-{icon}` 引用符号；`icon` 为 http / mailto / tel 外链时改用 mask 着色展示。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<BaseIcon icon="PDF" :size="28" />
			<BaseIcon icon="WORD" :size="28" />
			<BaseIcon icon="EXCEL" :size="28" />
			<BaseIcon icon="PPT" :size="28" />
			<BaseIcon icon="IMAGE" :size="28" />
			<BaseIcon icon="ACC" :size="28" />
		</div>
		<div class="demo-row" style="margin-top: 12px">
			<BaseIcon icon="PDF" color="#f56c6c" :size="20" />
			<BaseIcon icon="PDF" color="#409eff" :size="32" />
			<BaseIcon icon="book" color="#67c23a" :size="20" />
			<span>同一图标支持自定义颜色与尺寸</span>
		</div>
		<div class="demo-tip">以上为库内置图标（src/assets/svg），通过宿主注入的 sprite 渲染；外链图标改用 mask 着色。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<template>
	<!-- sprite 中 id 为 icon-edit 的符号 -->
	<BaseIcon icon="edit" />
	<!-- 自定义颜色与尺寸 -->
	<BaseIcon icon="delete" color="#f56c6c" :size="20" />
	<!-- 外链图标 -->
	<BaseIcon icon="https://example.com/icon.svg" />
</template>
```

## Props

| 属性名 | 类型               | 默认值    | 说明                                           |
| ------ | ------------------ | --------- | ---------------------------------------------- |
| icon   | `string`           | —（必填） | sprite 符号名（对应 `#icon-{icon}`）或外链地址 |
| color  | `string`           | `''`      | 图标颜色（`fill: currentColor`）               |
| class  | `string`           | `''`      | 追加到 svg 的 class 名称                       |
| size   | `string \| number` | `'16'`    | 图标尺寸（px）                                 |

## 宿主接入要求

组件不自带 sprite，宿主需注册 SVG 雪碧图。两种方式：

**方式一：使用库内置图标（推荐）**

```ts
// 入口文件（main.ts）引入一次，构建期由 vite-plugin-svg-icons 注入 sprite
import 'hr-base-components-vue3/svg-icons'
```

```vue
<BaseIcon icon="ACC" />
```

内置图标位于 `src/assets/svg`（66 个文件类型图标），`symbolId` 为 `icon-[name]`，注入到 `body` 末尾（`customDomId: __svg__icons__dom__`）。

**方式二：使用宿主自己的 sprite**

宿主可用 `vite-plugin-svg-icons` 配置自己的图标目录（保持 `symbolId: 'icon-[name]'`），并在入口导入 `virtual:svg-icons-register`；也可使用任意方式注入 `id="icon-{图标名}"` 的 symbol。BaseIcon 对外链的检测规则为：`/^(https?:|mailto:|tel:)/`。

## 注意事项

- 非外链图标通过 `<use xlink:href="#icon-xxx">` 渲染，sprite 未注册时图标不可见；
- 外链图标使用 CSS mask 着色，`color` 控制显示颜色；
- 与宿主的 `vite-plugin-svg-icons` 共存时，注意两者生成的 `customDomId` 不要重复。
