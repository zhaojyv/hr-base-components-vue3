<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 11:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 11:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseText/index.vue
 * @Description  : 单行滚动文字（Vue3 script setup；内容超宽时自动横向循环滚动）
 *
-->
<template>
	<div class="scroll-container">
		<div
			ref="parentRef"
			class="text-wrapper"
		>
			<p
				ref="childRef"
				class="scroll-text"
				:class="{ animation: needScroll }"
			>
				<slot></slot>
			</p>
		</div>
	</div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineOptions({ name: 'BaseText' })

const parentRef = ref<HTMLElement | null>(null)
const childRef = ref<HTMLElement | null>(null)
/** 文字宽度超出容器时开启滚动动画 */
const needScroll = ref(false)

/** 观察元素尺寸变化：容器或文字宽度变化后重新判断是否需要滚动 */
let observer: ResizeObserver | null = null

function measure(): void {
	if (!parentRef.value || !childRef.value) return
	// 容器隐藏（宽度为 0）时保持上一次判定，避免误开启滚动
	if (!parentRef.value.clientWidth) return
	needScroll.value = childRef.value.getBoundingClientRect().width > parentRef.value.clientWidth
}

onMounted(() => {
	measure()
	if (typeof ResizeObserver === 'undefined') return
	observer = new ResizeObserver(measure)
	if (parentRef.value) observer.observe(parentRef.value)
	if (childRef.value) observer.observe(childRef.value)
})

onBeforeUnmount(() => {
	observer?.disconnect()
	observer = null
})
</script>

<style scoped lang="scss">
.scroll-container {
	overflow: hidden;
	white-space: nowrap;
	position: relative;
	height: 45px;
}

.text-wrapper {
	height: 100%;
	width: 100%;
}
.animation {
	animation: scroll-left 10s linear infinite;
}
@keyframes scroll-left {
	from {
		transform: translateX(0);
	}
	to {
		transform: translateX(-100%);
	}
}

.scroll-text {
	position: absolute;
	top: 0;
	left: 0;
	margin: 0;
	/* 与容器同高，单行文字垂直居中；使用 line-height 避免与滚动 transform 冲突 */
	line-height: 45px;
}
</style>
