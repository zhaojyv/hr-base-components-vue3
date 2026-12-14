# BaseText 滚动文字

单行滚动文字容器：内容宽度超出容器时自动开启横向循环滚动，未超出时静态展示。组件通过 `ResizeObserver` 感知容器与文字宽度变化并重新判断，不复制插槽内容。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="width: 320px">
			<BaseText>这是一段很长很长、超出容器宽度后会自动横向循环滚动展示的文字内容，适合公告、考勤说明等单行长文本。</BaseText>
		</div>
		<div style="width: 320px; margin-top: 8px">
			<BaseText>短文本不会滚动</BaseText>
		</div>
		<div class="demo-tip">容器固定宽度 320px：文字超宽时开启 10s 线性循环滚动（可用 duration 调整），未超出时静态展示；容器需要有确定宽度。</div>
	</div>
</ClientOnly>

## 适用场景

- 页面顶部的公告 / 通知单行长文本；
- 卡片内的超长说明文字（宽度受限但不想换行撑高）；
- 表格或列表中的长名称需要保持单行高度；
- 不适合：需要用户完整阅读的多行文本（换成多行展示或 `el-tooltip`）、需要精确控制暂停 / 速度曲线的场景。

## 基础用法

```vue
<template>
	<div style="width: 300px">
		<BaseText>这是一段很长很长、超出容器宽度后会自动横向滚动展示的文字内容</BaseText>
	</div>
</template>
```

容器宽度必须有确定来源（父级固定宽度、`flex: 1` 且允许收缩），否则无法判断是否溢出。

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 1. 调整滚动速度与行高

`duration` 是滚动一轮的秒数（越小越快），`height` 同时是容器高度与行高：

<ClientOnly>
	<div class="demo-block">
		<div style="width: 360px">
			<BaseText :duration="textDuration" :height="textHeight">
				2026 年 12 月考勤周期为 12-01 至 12-31，请各部门在本月最后一个工作日前完成异常处理。
			</BaseText>
		</div>
		<div style="margin-top: 8px; max-width: 360px">
			<div style="font-size: 12px">duration：{{ textDuration }} 秒（越小越快）</div>
			<el-slider v-model="textDuration" :min="2" :max="20" :step="1" />
			<div style="font-size: 12px">height：{{ textHeight }} px（同时是行高）</div>
			<el-slider v-model="textHeight" :min="24" :max="64" :step="2" />
		</div>
		<div class="demo-tip">拖动滑杆：duration={{ textDuration }}s、height={{ textHeight }}px；高度变化不会导致文字错位（height 同时作为 line-height）。</div>
	</div>
</ClientOnly>

```vue
<template>
	<div style="width: 260px">
		<BaseText :duration="20" :height="36">
			2026 年 12 月考勤周期为 12-01 至 12-31，请各部门在本月最后一个工作日前完成异常处理。
		</BaseText>
	</div>
</template>
```

### 2. 放在 flex 布局中自适应宽度

父级是 flex 容器时，中间的包裹层要写 `flex: 1; min-width: 0`，否则 flex 子项默认 `min-width: auto` 会被内容撑开，永远不触发滚动：

<ClientOnly>
	<div class="demo-block">
		<div
			:style="{
				display: 'flex',
				alignItems: 'center',
				gap: '8px',
				maxWidth: flexWidth + 'px',
				padding: '4px 8px',
				border: '1px dashed var(--vp-c-divider)'
			}"
		>
			<strong>公告</strong>
			<div style="flex: 1; min-width: 0">
				<BaseText :height="32">
					2026 年 12 月考勤周期为 12-01 至 12-31，请各部门在本月最后一个工作日前完成异常处理。
				</BaseText>
			</div>
		</div>
		<div style="margin-top: 8px; max-width: 360px">
			<div style="font-size: 12px">父级宽度：{{ flexWidth }} px</div>
			<el-slider v-model="flexWidth" :min="240" :max="720" :step="20" />
		</div>
		<div class="demo-tip">包裹层写 flex: 1; min-width: 0 后随父级收缩；文字超出容器时自动滚动，未超出时保持静态。</div>
	</div>
</ClientOnly>

```vue
<template>
	<div style="display: flex; align-items: center; gap: 8px">
		<strong>公告</strong>
		<div style="flex: 1; min-width: 0">
			<BaseText :height="32">
				2026 年 12 月考勤周期为 12-01 至 12-31，请各部门在本月最后一个工作日前完成异常处理。
			</BaseText>
		</div>
	</div>
</template>
```

### 3. 多条公告轮播

内容变化时文字宽度会变，`ResizeObserver` 会自动重新判断是否需要滚动，不需要手动调用任何方法。定时器请在卸载时清理：

<ClientOnly>
	<div class="demo-block">
		<div style="width: 360px">
			<BaseText :height="40">{{ noticeList[noticeIndex] }}</BaseText>
		</div>
		<div style="margin-top: 8px">
			<el-button size="small" @click="prevNotice">上一条</el-button>
			<el-button size="small" @click="nextNotice">下一条</el-button>
			<el-button size="small" @click="toggleNoticeAuto">{{ noticeAuto ? '暂停轮播' : '继续轮播' }}</el-button>
		</div>
		<div class="demo-tip">
			第 {{ noticeIndex + 1 }} / {{ noticeList.length }} 条，{{ noticeAuto ? '每 4s 自动轮播' : '轮播已暂停' }}；内容变化后自动重新判断是否滚动。
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const notices = [
	'2026 年 12 月考勤周期为 12-01 至 12-31，请各部门在本月最后一个工作日前完成异常处理。',
	'排班发布后将在次日凌晨生效。',
	'打卡数据以考勤机记录为准。'
]

const current = ref(0)
let timer: number | undefined

onMounted(() => {
	timer = window.setInterval(() => {
		current.value = (current.value + 1) % notices.length
	}, 5000)
})

onBeforeUnmount(() => {
	if (timer) window.clearInterval(timer)
})
</script>

<template>
	<div style="width: 320px">
		<BaseText :height="40">{{ notices[current] }}</BaseText>
	</div>
</template>
```

## Props

| 属性名   | 类型     | 默认值 | 说明                                               |
| -------- | -------- | ------ | -------------------------------------------------- |
| duration | `number` | `10`   | 滚动一轮时长（秒）                                 |
| height   | `number` | `45`   | 容器高度（px），同时作为行高，保证单行文字垂直居中 |

## Events

无自定义事件。滚动的开始 / 结束不会派发事件，需要感知状态请自行比较内容宽度与容器宽度。

## Slots

| 插槽名  | 说明               |
| ------- | ------------------ |
| default | 滚动展示的文字内容 |

## 暴露方法

无。组件没有 `defineExpose`，不能程序化暂停 / 重播。

## 行为与状态

**尺寸下发**：`height` / `duration` 通过 CSS 变量 `--base-text-height`、`--base-text-duration` 下发到根节点，`height` 同时作为 `.scroll-text` 的 `line-height`，因此改高度不会出现文字错位。

**溢出判定**：挂载时调用一次 `measure()`，比较文字（`.scroll-text`）与容器（`.text-wrapper`）的宽度：

- 文字更宽 → `needScroll = true`，文字加上 `animation` 类开始滚动；
- 否则保持静态；
- 容器 `clientWidth` 为 0（如 `v-show="false"`、父级宽度未确定）时**直接返回**，保持上一次判定，不会误开启滚动。

**重新测量**：`onMounted` 中创建 `ResizeObserver`，同时观察容器与文字节点，宽度变化（窗口缩放、内容变化、布局切换）后自动重判；`onBeforeUnmount` 时 `disconnect()`。不支持 `ResizeObserver` 的环境只在挂载时判定一次。

**滚动效果**：`@keyframes scroll-left` 从 `translateX(0)` 到 `translateX(-100%)`，`linear infinite`，一轮耗时 `duration` 秒；方向为从右向左。

**内容不复制**：插槽内容只渲染一次，循环时会在末尾出现一段空白间隔，这是预期表现；好处是插槽内的按钮 / 链接不会被重复渲染。

**减少动效**：`@media (prefers-reduced-motion: reduce)` 下 `animation: none`，文字回到起点并保持静态；此时溢出容器的部分会被 `overflow: hidden` **裁切**，不会完整显示。

**状态**：没有加载、禁用、空态；内容为空时容器仍占 `height` 高度。

**生命周期**：`onMounted` 测量并注册观察者，`onBeforeUnmount` 断开观察者；无定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么文字不滚动？ | 容器宽度不确定或为 0：父级没给宽度、包裹层在 flex 中没写 `min-width: 0`、或组件处在隐藏容器里。宽度变为非 0 后会自动重新判定 |
| 为什么滚动到底后有一段空白？ | 插槽内容只渲染一次、不复制，动画位移是「文字自身宽度」，因此循环之间必然有间隔（见「行为与状态」） |
| 系统开启「减少动态效果」后为什么看不到后面的文字？ | 该偏好下动画被停用，文字回到起点，超出容器的部分被 `overflow: hidden` 裁掉；需要完整阅读请改用多行展示或加 `title` / tooltip |
| 如何调整速度？ | 只改 `duration`（秒），数值越小越快；没有「像素/秒」级别的精确控制 |
| 能暂停 / 重播吗？ | 不支持，没有暴露方法；暂停可用宿主 CSS 覆盖 `.scroll-text { animation-play-state: paused }` |
| 改了 `height` 为什么文字被裁一半？ | `height` 同时是行高，组件只支持单行；文字放在 `<p>` 里，插槽内再放块级元素（如 `div`）还会破坏嵌套结构，建议只放文本或行内元素 |
| 内容变化后会自动重新判断吗？ | 会，`ResizeObserver` 同时观察容器与文字宽度；不需要 `:key` 强制重建 |
| 插槽里放按钮会被复制成两个吗？ | 不会，内容只渲染一次、不复制；但滚动状态下按钮会跟着文字移出可视区 |

## 相关组件

- [BaseTip](./BaseTip.md)：静态的加粗提示条，适合短文案；长文案再考虑本组件；
- [BaseCard](./BaseCard.md)：公告滚动条常放在卡片顶部；
- [BaseTitle](./BaseTitle.md)：滚动区域的区块标题。

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

/** 调整滚动速度与行高演示 */
const textDuration = ref(12)
const textHeight = ref(36)

/** 放在 flex 布局中自适应宽度演示 */
const flexWidth = ref(420)

/** 多条公告轮播演示 */
const noticeList = [
	'2026 年 12 月考勤周期为 12-01 至 12-31，请各部门在本月最后一个工作日前完成异常处理。',
	'排班发布后将在次日凌晨生效，请在发布前确认班次信息。',
	'打卡数据以考勤机记录为准，异常数据需在当月内处理。'
]
const noticeIndex = ref(0)
const noticeAuto = ref(true)
let noticeTimer: number | undefined

function stopNoticeTimer(): void {
	if (noticeTimer) {
		window.clearInterval(noticeTimer)
		noticeTimer = undefined
	}
}

function startNoticeTimer(): void {
	stopNoticeTimer()
	noticeTimer = window.setInterval(() => {
		noticeIndex.value = (noticeIndex.value + 1) % noticeList.length
	}, 4000)
}

function prevNotice(): void {
	noticeIndex.value = (noticeIndex.value - 1 + noticeList.length) % noticeList.length
	if (noticeAuto.value) startNoticeTimer()
}

function nextNotice(): void {
	noticeIndex.value = (noticeIndex.value + 1) % noticeList.length
	if (noticeAuto.value) startNoticeTimer()
}

function toggleNoticeAuto(): void {
	noticeAuto.value = !noticeAuto.value
	if (noticeAuto.value) startNoticeTimer()
	else stopNoticeTimer()
}

onMounted(() => startNoticeTimer())
onBeforeUnmount(() => stopNoticeTimer())
</script>
