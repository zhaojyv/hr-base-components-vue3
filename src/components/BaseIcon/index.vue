<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseIcon/index.vue
 * @Description  : SVG 图标组件（Vue3 script setup；依赖宿主注入的 svg sprite，按 #icon-* 引用；仅 http(s) 外链走 mask 着色）
 *
-->
<template>
	<div
		v-if="isExternal"
		:style="styleExternalIcon"
		class="svg-external-icon svg-icon"
	></div>
	<svg
		v-else
		:class="svgClass"
		:style="svgStyle"
		aria-hidden="true"
	>
		<use :xlink:href="iconName" />
	</svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'BaseIcon' })

const props = defineProps({
	/** svg 图标名称（对应 sprite 中的 #icon-{icon}），也支持 http(s) 外链图标 */
	icon: {
		type: String,
		required: true
	},
	/** 图标颜色（sprite 图标经 currentColor 生效，外链图标经 mask 背景色生效） */
	color: {
		type: String,
		default: ''
	},
	/** 追加的 class 名称 */
	class: {
		type: String,
		default: ''
	},
	/** 图标尺寸：数字或纯数字字符串按 px，带单位字符串（如 '1.5em'）原样使用 */
	size: {
		type: [String, Number],
		default: 16
	}
})

/** 是否外链图标：仅 http(s) 地址，mailto/tel 按普通 sprite 名称处理（不再走 mask 着色） */
const isExternal = computed<boolean>(() => /^https?:\/\//i.test(props.icon))

/** sprite 引用地址 */
const iconName = computed<string>(() => `#icon-${props.icon}`)

/** 图标 class */
const svgClass = computed<string>(() => (props.class ? `svg-icon ${props.class}` : 'svg-icon'))

/** 尺寸归一：数字与纯数字字符串按 px，带单位字符串原样 */
const normalizedSize = computed<string>(() => {
	const value = props.size
	if (typeof value === 'number') return `${value}px`
	const text = String(value ?? '').trim()
	if (!text) return ''
	return /^\d+(\.\d+)?$/.test(text) ? `${text}px` : text
})

/** 图标颜色与尺寸 */
const svgStyle = computed(() => ({
	color: props.color || '',
	width: normalizedSize.value,
	height: normalizedSize.value
}))

/** 外链图标用 mask 着色：color 透传给 background-color: currentColor */
const styleExternalIcon = computed(() => ({
	color: props.color || '',
	mask: `url(${props.icon}) no-repeat 50% 50%`,
	'-webkit-mask': `url(${props.icon}) no-repeat 50% 50%`,
	width: normalizedSize.value,
	height: normalizedSize.value
}))
</script>

<style scoped>
.svg-icon {
	width: 1.5em;
	height: 1.5em;
	vertical-align: -0.15em;
	fill: currentColor;
	overflow: hidden;
}

.svg-external-icon {
	background-color: currentColor;
	mask-size: cover !important;
	display: inline-block;
}
</style>
