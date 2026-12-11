<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseIcon/index.vue
 * @Description  : SVG 图标组件（Vue3 script setup；依赖宿主注入的 svg sprite，按 #icon-* 引用）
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
	/** svg 图标名称（对应 sprite 中的 #icon-{icon}），也支持 http/mailto/tel 外链 */
	icon: {
		type: String,
		required: true
	},
	/** 图标颜色 */
	color: {
		type: String,
		default: ''
	},
	/** 追加的 class 名称 */
	class: {
		type: String,
		default: ''
	},
	/** 图标尺寸（px） */
	size: {
		type: [String, Number],
		default: '16'
	}
})

/** 是否外部链接图标 */
const isExternal = computed<boolean>(() => /^(https?:|mailto:|tel:)/.test(props.icon))

/** sprite 引用地址 */
const iconName = computed<string>(() => `#icon-${props.icon}`)

/** 图标 class */
const svgClass = computed<string>(() => (props.class ? `svg-icon ${props.class}` : 'svg-icon'))

/** 图标颜色与尺寸 */
const svgStyle = computed(() => ({
	color: props.color || '',
	width: `${props.size}px`,
	height: `${props.size}px`
}))

/** 外链图标用 mask 着色 */
const styleExternalIcon = computed(() => ({
	mask: `url(${props.icon}) no-repeat 50% 50%`,
	'-webkit-mask': `url(${props.icon}) no-repeat 50% 50%`,
	width: `${props.size}px`,
	height: `${props.size}px`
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
