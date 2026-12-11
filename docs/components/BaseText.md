# BaseText 滚动文字

单行滚动文字容器：内容宽度超出容器时自动开启横向循环滚动，未超出时静态展示。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="width: 320px">
			<BaseText>这是一段很长很长、超出容器宽度后会自动横向循环滚动展示的文字内容，适合公告、考勤说明等单行长文本。</BaseText>
		</div>
		<div style="width: 320px; margin-top: 8px">
			<BaseText>短文本不会滚动</BaseText>
		</div>
		<div class="demo-tip">容器固定宽度 320px：文字超宽时开启 10s 线性循环滚动，未超出时静态展示；容器需要有确定宽度。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<template>
	<div style="width: 300px">
		<BaseText>这是一段很长很长、超出容器宽度后会自动横向滚动展示的文字内容</BaseText>
	</div>
</template>
```

## Props / Events

无自定义 props 与事件，内容通过默认插槽传入。

## Slots

| 插槽名  | 说明               |
| ------- | ------------------ |
| default | 滚动展示的文字内容 |

## 行为说明

- 容器固定高度 `45px`、单行不换行，文字垂直居中；
- 挂载时比较文字宽度与容器宽度：超出则开启 10s 线性无限滚动（从右向左），否则保持静态；
- 使用 `ResizeObserver` 监听容器与文字尺寸变化，容器缩放或内容变化后自动重新判断；
- 组件卸载时断开尺寸监听。

## 注意事项

- 容器需要有确定的宽度（父级布局约束或显式宽度），否则无法判断是否溢出；
- 滚动动画固定 `10s linear infinite`，不提供速度 / 暂停配置。
