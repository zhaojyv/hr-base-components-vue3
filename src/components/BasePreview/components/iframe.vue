<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/iframe.vue
 * @Description  : iframe 内嵌预览（用于网页/第三方可直接打开的文件）
 *
-->
<template>
	<PreviewShell
		:url="props.url"
		@closed="handleClosed"
	>
		<!--
			sandbox 说明：跨域预览页需要 allow-same-origin 才能保留自身登录态/存储；
			但「同源地址 + allow-scripts + allow-same-origin」会让被嵌页获得宿主同源权限，因此同源时移除 allow-same-origin
		-->
		<iframe
			:src="props.url"
			:title="props.name || '文件预览'"
			class="previewIframe"
			:sandbox="sandboxTokens"
			frameborder="0"
		></iframe>
	</PreviewShell>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PreviewShell from './PreviewShell.vue'

defineOptions({ name: 'IframePreview' })

/** 是否与宿主同源：同源时不能同时给 allow-scripts 与 allow-same-origin，否则可越权访问父页面 */
const isSameOrigin = computed<boolean>(() => {
	if (typeof window === 'undefined') return false
	try {
		return new URL(props.url, window.location.origin).origin === window.location.origin
	} catch {
		return false
	}
})

/** iframe sandbox 能力：同源去掉 allow-same-origin，跨域保留以兼容预览页自身登录态 */
const sandboxTokens = computed<string>(() => {
	const tokens = ['allow-scripts', 'allow-forms', 'allow-popups', 'allow-downloads']
	if (!isSameOrigin.value) tokens.push('allow-same-origin')
	return tokens.join(' ')
})

const props = defineProps({
	/** 预览地址 */
	url: {
		type: String,
		default: ''
	},
	/** 预览文件名（用于 iframe title 无障碍描述） */
	name: {
		type: String,
		default: ''
	}
})

const emit = defineEmits<{
	/** 弹框关闭完成：由入口卸载容器 */
	closed: []
}>()

/** 关闭后由外壳清空地址（卸载 iframe 连接），这里只上报给入口 */
const handleClosed = (): void => {
	emit('closed')
}
</script>

<style scoped lang="scss">
.previewIframe {
	width: 100%;
	height: 100%;
	border: 0;
	display: block;
}
</style>
